import Foundation
import Accelerate

/// The studio's 15 effects, translated from the web app's Web Audio graph (track-fx.ts).
enum FxDSP {
    struct Stereo {
        var left: [Float]
        var right: [Float]
        var count: Int { left.count }
        func map(_ transform: ([Float]) -> [Float]) -> Stereo {
            Stereo(left: transform(left), right: transform(right))
        }
    }

    static let rate: Double = 44_100

    static func activeChain(_ preset: FxPreset) -> [FxChainItem] {
        if preset.blend <= 0.1 { return [] }
        return preset.chain.filter { $0.enabled && $0.definition != nil }
    }

    /// Extra seconds the echoes and reverbs need to ring out.
    static func tail(_ chain: [FxChainItem]) -> Double {
        var seconds = 0.0
        for item in chain {
            switch item.effectId {
            case "vocal-verb": seconds += min(6, (item.params["decay"] ?? 1.8) * 1.6) + 0.2
            case "shimmer": seconds += min(6, item.params["decay"] ?? 3.6) + 0.5
            case "magic-switch": seconds += 1.1
            default: break
            }
        }
        return min(8, seconds)
    }

    static func process(_ input: Stereo, preset: FxPreset) -> Stereo {
        let chain = activeChain(preset)
        if chain.isEmpty || input.count == 0 { return input }
        let silence = [Float](repeating: 0, count: Int(tail(chain) * rate))
        let dry = Stereo(left: input.left + silence, right: input.right + silence)
        var wet = dry
        for item in chain { wet = stage(item, wet) }
        let blend = Float(max(0, min(100, preset.blend)) / 100)
        return Stereo(left: mix(dry.left, 1 - blend, wet.left, blend),
                      right: mix(dry.right, 1 - blend, wet.right, blend))
    }

    // MARK: Building blocks

    static func mix(_ a: [Float], _ gainA: Float, _ b: [Float], _ gainB: Float) -> [Float] {
        var out = a
        for i in out.indices { out[i] = a[i] * gainA + b[i] * gainB }
        return out
    }

    private static func mix(_ a: Stereo, _ gainA: Float, _ b: Stereo, _ gainB: Float) -> Stereo {
        Stereo(left: mix(a.left, gainA, b.left, gainB), right: mix(a.right, gainA, b.right, gainB))
    }

    private static func scale(_ s: Stereo, _ gain: Double) -> Stereo {
        s.map { vDSP.multiply(Float(gain), $0) }
    }

    enum Filter { case lowpass, highpass, peaking, lowShelf, highShelf }

    /// Same formulas as the Web Audio BiquadFilterNode. For low and high pass, Q is in decibels.
    static func biquad(_ x: [Float], _ kind: Filter, _ frequency: Double, q: Double = 1, gain: Double = 0) -> [Float] {
        if x.isEmpty { return x }
        let w: Double = 2 * Double.pi * min(frequency, rate * 0.49) / rate
        let cosw = cos(w), sinw = sin(w)
        let a = pow(10, gain / 40)
        var b0 = 1.0, b1 = 0.0, b2 = 0.0, a0 = 1.0, a1 = 0.0, a2 = 0.0
        switch kind {
        case .lowpass, .highpass:
            let alpha: Double = sinw / (2 * pow(10, q / 20))
            let side: Double = kind == .lowpass ? 1 - cosw : 1 + cosw
            b0 = side / 2
            b1 = kind == .lowpass ? side : -side
            b2 = side / 2
            a0 = 1 + alpha
            a1 = -2 * cosw
            a2 = 1 - alpha
        case .peaking:
            let alpha: Double = sinw / (2 * q)
            b0 = 1 + alpha * a
            b1 = -2 * cosw
            b2 = 1 - alpha * a
            a0 = 1 + alpha / a
            a1 = -2 * cosw
            a2 = 1 - alpha / a
        case .lowShelf, .highShelf:
            let beta: Double = 2 * a.squareRoot() * (sinw / 2 * 2.0.squareRoot())
            let sign: Double = kind == .lowShelf ? 1 : -1
            let plus: Double = a + 1
            let minus: Double = a - 1
            b0 = a * (plus - sign * minus * cosw + beta)
            b1 = sign * 2 * a * (minus - sign * plus * cosw)
            b2 = a * (plus - sign * minus * cosw - beta)
            a0 = plus + sign * minus * cosw + beta
            a1 = -sign * 2 * (minus + sign * plus * cosw)
            a2 = plus + sign * minus * cosw - beta
        }
        var coefficients: [Float] = [Float(b0 / a0), Float(b1 / a0), Float(b2 / a0), Float(a1 / a0), Float(a2 / a0)]
        let input: [Float] = [0, 0] + x
        var output = [Float](repeating: 0, count: input.count)
        vDSP_deq22(input, 1, &coefficients, &output, 1, vDSP_Length(x.count))
        return Array(output.dropFirst(2))
    }

    /// Stereo-linked compressor with the automatic make-up gain Web Audio applies.
    static func compress(_ s: Stereo, threshold: Double, ratio: Double, knee: Double = 30,
                         attack: Double = 0.003, release: Double = 0.25) -> Stereo {
        func curve(_ level: Double) -> Double {
            let over = level - threshold
            if 2 * over < -knee { return level }
            if 2 * abs(over) <= knee && knee > 0 {
                let inside = over + knee / 2
                return level + (1 / ratio - 1) * inside * inside / (2 * knee)
            }
            return threshold + over / ratio
        }
        let makeup: Double = -0.6 * curve(0)
        let up = exp(-1 / (max(0.0005, attack) * rate))
        let down = exp(-1 / (max(0.005, release) * rate))
        var reduction = 0.0
        var out = s
        for i in 0..<s.count {
            let peak = Double(max(abs(s.left[i]), abs(s.right[i])))
            let level: Double = 20 * log10(max(peak, 0.000001))
            let wanted = curve(level) - level
            let keep = wanted < reduction ? up : down
            reduction = wanted + (reduction - wanted) * keep
            let gain = Float(pow(10, (reduction + makeup) / 20))
            out.left[i] = s.left[i] * gain
            out.right[i] = s.right[i] * gain
        }
        return out
    }

    private static func saturate(_ x: [Float], drive: Double) -> [Float] {
        let d = Float(drive)
        let norm = tanhf(d)
        var previous: Float = 0
        var out = x
        for i in x.indices {
            let value = max(-1, min(1, x[i]))
            // Two times oversampling keeps the distortion from aliasing too much.
            let middle = (previous + value) / 2
            out[i] = (tanhf(d * middle) + tanhf(d * value)) / (2 * norm)
            previous = value
        }
        return out
    }

    private static func delayed(_ x: [Float], seconds: Double) -> [Float] {
        let samples = min(x.count, max(0, Int(seconds * rate)))
        return [Float](repeating: 0, count: samples) + x.dropLast(samples)
    }

    // MARK: Reverb

    private static func impulse(seconds: Double, damp: Double, brightness: Double) -> Stereo {
        let length = max(1, Int(rate * seconds))
        let smoothing: Double = 0.3 + brightness * 0.65
        var seed: UInt64 = 987_654_321
        func channel() -> [Float] {
            var data = [Float](repeating: 0, count: length)
            var lowpass = 0.0
            for i in 0..<length {
                seed = seed &* 6364136223846793005 &+ 1442695040888963407
                let noise = Double(seed >> 33) / 1_073_741_824.0 - 1
                lowpass += (noise - lowpass) * smoothing
                data[i] = Float(lowpass * pow(1 - Double(i) / Double(length), damp))
            }
            return data
        }
        let left = channel()
        let right = channel()
        // Loudness normalization, as ConvolverNode does by default.
        var power = 0.0
        for i in 0..<length { power += Double(left[i] * left[i] + right[i] * right[i]) }
        power = max(0.000125, (power / Double(2 * length)).squareRoot())
        let gain = 0.00125 / power
        return scale(Stereo(left: left, right: right), gain)
    }

    /// Fast convolution (FFT overlap-add).
    static func convolve(_ x: [Float], _ h: [Float]) -> [Float] {
        if x.isEmpty || h.isEmpty { return x }
        var block = 4096
        while block < h.count { block *= 2 }
        let size = block * 2
        let log2n = vDSP_Length(size.trailingZeroBitCount)
        guard let setup = vDSP_create_fftsetup(log2n, FFTRadix(kFFTRadix2)) else { return x }
        defer { vDSP_destroy_fftsetup(setup) }

        func transform(_ re: inout [Float], _ im: inout [Float], _ direction: Int32) {
            re.withUnsafeMutableBufferPointer { r in
                im.withUnsafeMutableBufferPointer { i in
                    var split = DSPSplitComplex(realp: r.baseAddress!, imagp: i.baseAddress!)
                    vDSP_fft_zip(setup, &split, 1, log2n, FFTDirection(direction))
                }
            }
        }

        var hr = h + [Float](repeating: 0, count: size - h.count)
        var hi = [Float](repeating: 0, count: size)
        transform(&hr, &hi, Int32(FFT_FORWARD))

        var out = [Float](repeating: 0, count: x.count)
        var start = 0
        while start < x.count {
            let count = min(block, x.count - start)
            var xr = Array(x[start..<(start + count)]) + [Float](repeating: 0, count: size - count)
            var xi = [Float](repeating: 0, count: size)
            transform(&xr, &xi, Int32(FFT_FORWARD))
            var re = vDSP.subtract(vDSP.multiply(xr, hr), vDSP.multiply(xi, hi))
            var im = vDSP.add(vDSP.multiply(xr, hi), vDSP.multiply(xi, hr))
            transform(&re, &im, Int32(FFT_INVERSE))
            let normal = 1 / Float(size)
            for i in 0..<min(size, x.count - start) { out[start + i] += re[i] * normal }
            start += block
        }
        return out
    }

    private static func reverb(_ s: Stereo, _ ir: Stereo) -> Stereo {
        Stereo(left: convolve(s.left, ir.left), right: convolve(s.right, ir.right))
    }

    /// The shimmer's modulated, high-passed feedback echo.
    private static func echo(_ x: [Float], feedback: Float, depth: Double, speed: Double) -> [Float] {
        let w: Double = 2 * Double.pi * 900 / rate
        let alpha: Double = sin(w) / (2 * pow(10, 1.0 / 20))
        let a0 = 1 + alpha
        let b0 = Float((1 + cos(w)) / 2 / a0), b1 = Float(-(1 + cos(w)) / a0), b2 = b0
        let a1 = Float(-2 * cos(w) / a0), a2 = Float((1 - alpha) / a0)
        var line = [Float](repeating: 0, count: 16384)
        var x1: Float = 0, x2: Float = 0, y1: Float = 0, y2: Float = 0
        var out = x
        for i in x.indices {
            let seconds: Double = 0.045 + depth * sin(2 * Double.pi * speed * Double(i) / rate)
            var position = Double(i) - seconds * rate
            if position < 0 { position += 16384 * (1 + (-position / 16384).rounded(.down)) }
            let whole = Int(position)
            let fraction = Float(position - Double(whole))
            let old: Float = i >= Int(seconds * rate) ? line[whole % 16384] * (1 - fraction) + line[(whole + 1) % 16384] * fraction : 0
            var y: Float = b0 * old + b1 * x1 + b2 * x2
            y -= a1 * y1 + a2 * y2
            x2 = x1
            x1 = old
            y2 = y1
            y1 = y
            line[i % 16384] = x[i] + y * feedback
            out[i] = y
        }
        return out
    }

    private static func gate(_ s: Stereo, threshold: Double, attack: Double, release: Double) -> Stereo {
        let limit = Float(pow(10, threshold / 20))
        let up = Float(1 - exp(-1 / (max(0.1, attack) * 0.001 * rate)))
        let down = Float(1 - exp(-1 / (max(1, release) * 0.001 * rate)))
        var gain: Float = 0
        var out = s
        var start = 0
        while start < s.count {
            let end = min(s.count, start + 128)
            var peak: Float = 0
            for i in start..<end { peak = max(peak, abs(s.left[i]), abs(s.right[i])) }
            let target: Float = peak >= limit ? 1 : 0
            let step = target > gain ? up : down
            for i in start..<end {
                gain += (target - gain) * step
                out.left[i] = s.left[i] * gain
                out.right[i] = s.right[i] * gain
            }
            start = end
        }
        return out
    }

    // MARK: Effects

    private static func stage(_ item: FxChainItem, _ input: Stereo) -> Stereo {
        func p(_ key: String, _ low: Double, _ high: Double) -> Double {
            let fallback = item.definition?.params.first { $0.key == key }?.initial ?? 0
            return min(high, max(low, item.params[key] ?? fallback))
        }
        func decibels(_ value: Double) -> Double { pow(10, value / 20) }

        switch item.effectId {
        case "noise-gate":
            return gate(input, threshold: p("threshold", -80, -6), attack: p("attack", 0, 100),
                        release: p("release", 10, 2000))
        case "vocal-verb":
            let amount = Float(p("mix", 0, 100) / 100)
            let seconds = min(6, max(0.2, p("decay", 0.2, 8) * (0.6 + p("size", 0, 100) / 100)))
            let before = p("predelay", 0, 200) / 1000
            let wet = reverb(input.map { delayed($0, seconds: before) },
                             impulse(seconds: seconds, damp: 2.4, brightness: 0.3))
            return mix(input, 1, wet, amount)
        case "shimmer":
            let amount = Float(p("mix", 0, 100) / 100)
            let shimmer = p("shimmer", 0, 100) / 100
            let modulation = p("modulation", 0, 100) / 100
            let tail = reverb(input, impulse(seconds: min(6, p("decay", 0.5, 12)), damp: 1.7, brightness: 0.9))
            let sparkle = input.map {
                echo($0, feedback: Float(0.2 + shimmer * 0.35), depth: 0.0008 + modulation * 0.002,
                     speed: 0.15 + modulation * 0.6)
            }
            let wet = mix(tail, 1, sparkle, Float(shimmer * 0.9))
            return mix(input, 1, wet, amount)
        case "visual-eq":
            return input.map { x in
                var y = biquad(x, .lowShelf, 140, gain: p("low", -12, 12))
                y = biquad(y, .peaking, 1200, gain: p("mid", -12, 12))
                y = biquad(y, .highShelf, 6000, gain: p("high", -12, 12))
                return biquad(y, .highShelf, 11000, gain: p("air", 0, 100) / 100 * 6)
            }
        case "multi-band-comp":
            let threshold = p("threshold", -60, 0)
            func band(_ audio: Stereo, _ key: String) -> Stereo {
                compress(audio, threshold: threshold, ratio: 1 + p(key, 0, 100) / 100 * 7, knee: 8,
                         attack: 0.008, release: 0.12)
            }
            let low = band(input.map { biquad($0, .lowpass, 260, q: 0.7) }, "low")
            let mid = band(input.map { biquad(biquad($0, .highpass, 260, q: 0.7), .lowpass, 3200, q: 0.7) }, "mid")
            let high = band(input.map { biquad($0, .highpass, 3200, q: 0.7) }, "high")
            return mix(mix(low, 1, mid, 1), 1, high, 1)
        case "clean-limiter":
            let ceiling = p("ceiling", -6, 0)
            let threshold = max(-24, ceiling - 0.5)
            let pushed = scale(input, 1 + p("drive", 0, 100) / 100 * 2.5)
            let limited = compress(pushed, threshold: threshold, ratio: 20, knee: 0, attack: 0.001,
                                   release: p("release", 1, 500) / 1000)
            let top = Float(decibels(ceiling))
            return scale(limited, decibels(ceiling - threshold)).map { vDSP.clip($0, to: -top...top) }
        case "eq3-m":
            return input.map { x in
                var y = biquad(x, .lowShelf, 200, gain: p("low", -12, 12))
                y = biquad(y, .peaking, 1000, gain: p("mid", -12, 12))
                return biquad(y, .highShelf, 4000, gain: p("high", -12, 12))
            }
        case "tape-sat":
            let drive = p("drive", 0, 100)
            let amount = Float(p("mix", 0, 100) / 100)
            let wet = input.map { x in
                var y = saturate(vDSP.multiply(Float(1 + drive / 100 * 4), x), drive: 1.4 + drive / 45)
                y = biquad(y, .peaking, 320, q: 0.7, gain: p("warmth", 0, 100) / 100 * 5)
                y = biquad(y, .highShelf, 3200, gain: (p("tone", 0, 100) - 50) / 50 * 4)
                return vDSP.multiply(Float(0.55), y)
            }
            return mix(input, 1 - amount, wet, amount)
        case "de-esser":
            let amount = p("amount", 0, 100) / 100
            let body = input.map { biquad($0, .lowpass, 3200, q: 0.707) }
            let sibilance = input.map {
                biquad(biquad($0, .highpass, 3200, q: 0.707), .peaking, p("frequency", 4, 12) * 1000, q: 1.8, gain: 3)
            }
            let tamed = compress(sibilance, threshold: p("threshold", -60, 0), ratio: 2 + amount * 10, knee: 6,
                                 attack: 0.002, release: 0.09)
            return mix(body, 1, tamed, Float(1 - amount * 0.82))
        case "studio-comp":
            let squeezed = compress(input, threshold: p("threshold", -60, 0), ratio: p("ratio", 1, 20),
                                    attack: p("attack", 0, 100) / 1000, release: p("release", 5, 500) / 1000)
            return scale(squeezed, decibels(p("makeup", 0, 12)))
        case "vocal-boost":
            let amount = p("amount", 0, 100) / 100
            let bright = input.map {
                biquad(biquad($0, .peaking, 2800, gain: amount * 4), .highShelf, 9000, gain: amount * 3.5)
            }
            let squeezed = compress(bright, threshold: -18, ratio: 1 + amount * 3, attack: 0.005, release: 0.12)
            return scale(squeezed, 1 + amount * 0.3)
        case "magic-switch":
            let amount = p("amount", 0, 100) / 100
            let squeezed = compress(input, threshold: -20, ratio: 2 + amount * 2, attack: 0.006, release: 0.14)
            let air = squeezed.map { biquad($0, .highShelf, 8000, gain: amount * 4) }
            let wet = reverb(air, impulse(seconds: 1.1, damp: 2.6, brightness: 0.45))
            return mix(air, 1, wet, Float(amount * 0.35))
        case "exciter":
            let amount = p("amount", 0, 100) / 100
            let tone = p("tone", 0, 100) / 100
            let sparkle = input.map { saturate(biquad($0, .highpass, 1600 + tone * 2200), drive: 1 + amount * 1.6) }
            return mix(input, 1, sparkle, Float(amount * 0.8))
        case "british-amp":
            let gain = p("gain", 0, 100) / 100
            let drive = p("drive", 0, 100) / 100
            func knob(_ key: String) -> Double { (p(key, 0, 100) - 50) / 50 * 8 }
            return input.map { x in
                var y = saturate(vDSP.multiply(Float(1 + gain * 8 + drive * 5), x), drive: 2.5 + gain * 4 + drive * 2)
                y = biquad(y, .lowpass, 4600)
                y = biquad(y, .lowShelf, 140, gain: knob("bass"))
                y = biquad(y, .peaking, 850, q: 0.8, gain: knob("mid"))
                y = biquad(y, .highShelf, 3000, gain: knob("treble"))
                return vDSP.multiply(Float(0.4), y)
            }
        case "clean-tube":
            let gain = p("gain", 0, 100) / 100
            let drive = p("drive", 0, 100) / 100
            let tone = p("tone", 0, 100) / 100
            return input.map { x in
                var y = saturate(vDSP.multiply(Float(1 + gain * 2.5 + drive * 2), x), drive: 1.1 + drive * 2.4)
                y = biquad(y, .highShelf, 2400, gain: (tone - 0.5) * 12)
                return vDSP.multiply(Float(0.7), y)
            }
        default:
            return input
        }
    }
}
