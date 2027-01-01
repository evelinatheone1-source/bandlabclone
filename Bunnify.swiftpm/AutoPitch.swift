import Foundation
import Accelerate

enum PitchScale: String, Codable, CaseIterable {
    case chromatic = "Chromatic"
    case major = "Major"
    case minor = "Minor"
    case harmonicMinor = "Harmonic Minor"
    case pentatonic = "Pentatonic"

    var intervals: [Int] {
        switch self {
        case .chromatic: return Array(0...11)
        case .major: return [0, 2, 4, 5, 7, 9, 11]
        case .minor: return [0, 2, 3, 5, 7, 8, 10]
        case .harmonicMinor: return [0, 2, 3, 5, 7, 8, 11]
        case .pentatonic: return [0, 2, 4, 7, 9]
        }
    }

    func pitchClasses(root: Int) -> [Int] {
        intervals.map { ($0 + root) % 12 }.sorted()
    }
}

struct AutoPitchSettings: Codable, Equatable, Hashable {
    var enabled = false
    var bypass = false
    var amount: Double = 100
    var speed: Double = 60
    var humanize: Double = 15
    var formantPreserved = true
    var tuningHz: Double = 440
    var inputGainDb: Double = 0
    var outputGainDb: Double = 0
    var dryWet: Double = 100
    var preset = "classic"
    var vocalRange = "mid"
    /// Which of the 24 voice styles was picked.
    var style: String? = nil

    var isActive: Bool { enabled && !bypass }

    var frequencyRange: ClosedRange<Double> {
        switch vocalRange {
        case "low": return 65...420
        case "high": return 140...1200
        default: return 85...800
        }
    }

    init() {}

    init(from decoder: Decoder) throws {
        let c = try decoder.container(keyedBy: CodingKeys.self)
        func value<T: Decodable>(_ key: CodingKeys, _ fallback: T) -> T {
            ((try? c.decodeIfPresent(T.self, forKey: key)) ?? nil) ?? fallback
        }
        enabled = value(.enabled, false)
        bypass = value(.bypass, false)
        amount = value(.amount, 100)
        speed = value(.speed, 60)
        humanize = value(.humanize, 15)
        formantPreserved = value(.formantPreserved, true)
        tuningHz = value(.tuningHz, 440)
        inputGainDb = value(.inputGainDb, 0)
        outputGainDb = value(.outputGainDb, 0)
        dryWet = value(.dryWet, 100)
        preset = value(.preset, "classic")
        vocalRange = value(.vocalRange, "mid")
        style = try? c.decodeIfPresent(String.self, forKey: .style)
    }

    struct Preset {
        let id: String, label: String
        let amount: Double, speed: Double, humanize: Double
        let formant: Bool
    }

    static let presets = [
        Preset(id: "classic", label: "Classic", amount: 100, speed: 60, humanize: 15, formant: true),
        Preset(id: "duet", label: "Duet", amount: 100, speed: 45, humanize: 30, formant: true),
        Preset(id: "big-harmony", label: "Big Harmony", amount: 95, speed: 50, humanize: 35, formant: true),
        Preset(id: "natural", label: "Natural", amount: 65, speed: 35, humanize: 50, formant: true),
        Preset(id: "third", label: "Third", amount: 100, speed: 55, humanize: 20, formant: true),
        Preset(id: "chip", label: "Chip", amount: 100, speed: 95, humanize: 0, formant: false),
    ]

    mutating func apply(_ s: VoiceStyle) {
        style = s.id
        preset = s.base
        amount = s.amount
        speed = s.speed
        humanize = s.humanize
        formantPreserved = s.formant
        dryWet = s.dryWet
        enabled = true
        bypass = false
    }

    mutating func apply(_ p: Preset) {
        preset = p.id
        amount = p.amount
        speed = p.speed
        humanize = p.humanize
        formantPreserved = p.formant
        dryWet = 100
        enabled = true
        bypass = false
    }
}

/// Offline pitch correction: YIN pitch detection + TD-PSOLA resynthesis (keeps formants).
enum AutoPitch {
    static let hop = 512

    /// One frequency per `hop` samples; 0 means no clear pitch.
    static func detect(_ samples: [Float], sampleRate: Double, range: ClosedRange<Double>) -> [Float] {
        // Work at half the sample rate: faster and accurate enough for voice.
        let half = samples.count / 2
        if half == 0 { return [] }
        let window = 768
        let rate = sampleRate / 2
        let tauMin = max(2, Int(rate / range.upperBound))
        let tauMax = Int(rate / range.lowerBound) + 1
        var x = [Float](repeating: 0, count: half + window + tauMax + 2)
        for i in 0..<half { x[i + window / 2] = (samples[2 * i] + samples[2 * i + 1]) / 2 }

        let frames = samples.count / hop + 1
        var result = [Float](repeating: 0, count: frames)
        var diff = [Float](repeating: 1, count: tauMax + 1)

        x.withUnsafeBufferPointer { buffer in
            guard let base = buffer.baseAddress else { return }
            for frame in 0..<frames {
                let start = frame * hop / 2
                if start + window + tauMax >= buffer.count { break }
                var rms: Float = 0
                vDSP_rmsqv(base + start, 1, &rms, vDSP_Length(window))
                if rms < 0.008 { continue }

                var sum: Float = 0
                for tau in 1...tauMax {
                    var d: Float = 0
                    vDSP_distancesq(base + start, 1, base + start + tau, 1, &d, vDSP_Length(window))
                    sum += d
                    diff[tau] = sum > 0 ? d * Float(tau) / sum : 1
                }
                var tau = tauMin
                while tau < tauMax && diff[tau] >= 0.15 { tau += 1 }
                if tau >= tauMax { continue }
                while tau + 1 < tauMax && diff[tau + 1] < diff[tau] { tau += 1 }

                let a = diff[tau - 1], b = diff[tau], c = diff[tau + 1]
                let denominator = a - 2 * b + c
                let shift = denominator == 0 ? 0 : 0.5 * (a - c) / denominator
                result[frame] = Float(rate) / (Float(tau) + shift)
            }
        }
        return result
    }

    static func nearestScaleNote(_ midi: Double, _ classes: [Int]) -> Double {
        if classes.isEmpty { return midi.rounded() }
        let octave = (midi / 12).rounded(.down) * 12
        var best = octave + Double(classes[0])
        for base in [octave - 12, octave, octave + 12] {
            for note in classes {
                let candidate = base + Double(note)
                if abs(candidate - midi) < abs(best - midi) { best = candidate }
            }
        }
        return best
    }

    static func correctionCents(midi: Double, target: Double, amount: Double, humanize: Double) -> Double {
        let error = (target - midi) * 100
        let deadband = 2 + humanize * 8
        let outside = max(0, abs(error) - deadband)
        let sign: Double = error < 0 ? -1 : 1
        return min(1200, max(-1200, sign * outside * amount * (1 - humanize * 0.12)))
    }

    struct Voice {
        var transpose: Double = 0
        var gain: Float = 1
        var delayMs: Double = 0
        var settings: AutoPitchSettings
    }

    /// Duet, Big Harmony, Third and Chip are built from several corrected voices.
    static func voices(_ settings: AutoPitchSettings, keyRoot: Int, scale: PitchScale) -> [Voice] {
        let classes = scale.pitchClasses(root: keyRoot)
        let minor = classes.contains((keyRoot + 3) % 12) && !classes.contains((keyRoot + 4) % 12)
        let third: Double = minor ? 3 : 4
        func voice(_ transpose: Double, _ gain: Float, _ delay: Double,
                   humanize: Double = 0, speed: Double? = nil) -> Voice {
            var s = settings
            s.humanize = min(100, s.humanize + humanize)
            s.speed = speed ?? s.speed
            return Voice(transpose: transpose, gain: gain, delayMs: delay, settings: s)
        }
        switch settings.preset {
        case "duet":
            return [voice(0, 0.8, 0), voice(0, 0.62, 19, humanize: 35, speed: max(15, settings.speed - 25))]
        case "big-harmony":
            return [voice(0, 0.68, 0), voice(third, 0.3, 14, humanize: 8, speed: max(35, settings.speed)),
                    voice(7, 0.28, 27, humanize: 12, speed: max(40, settings.speed - 5)),
                    voice(12, 0.18, 9, humanize: 20, speed: max(35, settings.speed - 10))]
        case "third":
            return [voice(0, 0.84, 0), voice(third, 0.56, 12, humanize: 10, speed: max(30, settings.speed - 12))]
        case "chip":
            var s = settings
            s.formantPreserved = false
            return [Voice(transpose: 12, settings: s)]
        default:
            return [Voice(settings: settings)]
        }
    }

    static func render(_ input: [Float], sampleRate: Double, settings: AutoPitchSettings,
                       keyRoot: Int, scale: PitchScale) -> [Float] {
        let list = voices(settings, keyRoot: keyRoot, scale: scale)
        var mix = [Float](repeating: 0, count: input.count)
        let pitches = detect(input, sampleRate: sampleRate, range: settings.frequencyRange)
        for voice in list {
            let part = process(input, sampleRate: sampleRate, settings: voice.settings,
                               keyRoot: keyRoot, scale: scale, transpose: voice.transpose, detected: pitches)
            let delay = Int(voice.delayMs / 1000 * sampleRate)
            if delay >= input.count { continue }
            for i in delay..<input.count { mix[i] += part[i - delay] * voice.gain }
        }
        for i in mix.indices { mix[i] = max(-1, min(1, mix[i])) }
        return mix
    }

    /// Correction ratio for every frame: median filter, note-change confirmation and hysteresis,
    /// so the tuner does not jump between notes on every wobble of the voice.
    static func ratios(_ pitches: [Float], sampleRate: Double, settings: AutoPitchSettings,
                       classes: [Int], transpose: Double) -> [Double] {
        let tau = 0.25 * pow(0.08, settings.speed / 100)
        let alpha = 1 - exp(-(Double(hop) / sampleRate) / tau)
        var ratios = [Double](repeating: 1, count: pitches.count)
        var smoothed = 0.0
        var wanted = 0.0
        var history: [Double] = []
        var stable: Double? = nil
        var pending: Double? = nil
        var pendingCount = 0
        var note: Double? = nil
        var target: Double? = nil
        var silent = 0

        for (i, f) in pitches.enumerated() {
            var accepted: Double? = nil
            if f > 0 {
                var midi = 69 + 12 * log2(Double(f) / settings.tuningHz)
                history.append(midi)
                if history.count > 3 { history.removeFirst() }
                if history.count == 3 { midi = history.sorted()[1] }
                if let current = stable, abs(midi - current) > 0.8 {
                    if let waiting = pending, abs(midi - waiting) <= 0.6 {
                        pendingCount += 1
                    } else {
                        pending = midi
                        pendingCount = 1
                    }
                    if pendingCount >= 3 {
                        stable = midi
                        pending = nil
                        pendingCount = 0
                        note = nil
                        target = nil
                        accepted = midi
                    }
                } else {
                    if stable == nil { stable = midi }
                    accepted = midi
                }
            } else {
                pending = nil
                pendingCount = 0
            }

            if let value = accepted, let center = stable {
                silent = 0
                let limited = min(center + 1.5, max(center - 1.5, value))
                let next: Double = note.map { $0 + (limited - $0) * 0.4 } ?? limited
                note = next
                let candidate = nearestScaleNote(next, classes)
                if let old = target {
                    if candidate != old && abs(next - candidate) + 0.06 < abs(next - old) { target = candidate }
                } else {
                    target = candidate
                }
                let goal: Double = (target ?? candidate) + transpose
                let cents = correctionCents(midi: next, target: goal,
                                            amount: settings.amount / 100, humanize: settings.humanize / 100)
                let limit: Double = transpose != 0 ? 1200 : 165
                wanted = min(limit, max(-limit, cents))
            } else {
                silent += 1
                if silent > 8 {
                    stable = nil
                    note = nil
                    target = nil
                    history = []
                    wanted = 0
                }
            }
            // A new phrase starts from the uncorrected pitch and glides to the note.
            smoothed += (wanted - smoothed) * alpha
            ratios[i] = pow(2, smoothed / 1200)
        }
        return ratios
    }

    static func process(_ input: [Float], sampleRate: Double, settings: AutoPitchSettings,
                        keyRoot: Int, scale: PitchScale, transpose: Double = 0,
                        detected: [Float]? = nil) -> [Float] {
        let count = input.count
        if count == 0 { return input }
        let inputGain = Float(pow(10, settings.inputGainDb / 20))
        let dry = input.map { $0 * inputGain }
        let pitches = detected ?? detect(dry, sampleRate: sampleRate, range: settings.frequencyRange)
        let ratios = AutoPitch.ratios(pitches, sampleRate: sampleRate, settings: settings,
                            classes: scale.pitchClasses(root: keyRoot), transpose: transpose)

        func frame(_ position: Int) -> Int { min(pitches.count - 1, position / hop) }

        // Pitch marks: one per period, locked to waveform peaks.
        var marks: [(position: Int, period: Double)] = []
        var position = 0
        while position < count {
            let f = Double(pitches[frame(position)])
            let period = f > 0 ? sampleRate / f : sampleRate * 0.005
            marks.append((position, period))
            var next = position + Int(period.rounded())
            if f > 0 {
                let from = max(position + 1, next - Int(period * 0.2))
                let to = min(count - 1, next + Int(period * 0.2))
                if from < to {
                    var peak = from
                    for i in from...to where dry[i] > dry[peak] { peak = i }
                    next = peak
                }
            }
            position = max(position + 1, next)
        }

        // Overlap-add the grains with the new spacing.
        var output = [Float](repeating: 0, count: count)
        var weight = [Float](repeating: 0, count: count)
        var time = 0.0
        var mark = 0
        while time < Double(count) {
            let at = Int(time)
            while mark + 1 < marks.count && abs(marks[mark + 1].position - at) <= abs(marks[mark].position - at) {
                mark += 1
            }
            let (center, period) = marks[mark]
            let ratio = ratios[frame(at)]
            let size = max(2, Int(period.rounded()))
            for k in -size..<size {
                let destination = at + k
                if destination < 0 || destination >= count { continue }
                let source = settings.formantPreserved ? Double(center + k) : Double(center) + Double(k) * ratio
                let i = Int(source.rounded(.down))
                if i < 0 || i + 1 >= count { continue }
                let fraction = Float(source - Double(i))
                let sample = dry[i] * (1 - fraction) + dry[i + 1] * fraction
                let w = Float(0.5 + 0.5 * cos(Double.pi * Double(k) / Double(size)))
                output[destination] += sample * w
                weight[destination] += w
            }
            time += max(1, period / ratio)
        }

        let wet = Float(settings.dryWet / 100)
        let outputGain = Float(pow(10, settings.outputGainDb / 20))
        for i in 0..<count {
            let corrected = weight[i] > 0.001 ? output[i] / weight[i] : dry[i]
            output[i] = max(-1, min(1, (corrected * wet + dry[i] * (1 - wet)) * outputGain))
        }
        return output
    }

    /// Krumhansl-Kessler key detection.
    static func detectKey(_ samples: [Float], sampleRate: Double) -> (root: Int, scale: PitchScale)? {
        var histogram = [Double](repeating: 0, count: 12)
        for f in detect(samples, sampleRate: sampleRate, range: 65...1200) where f > 0 {
            let midi = Int((69 + 12 * log2(Double(f) / 440)).rounded())
            histogram[((midi % 12) + 12) % 12] += 1
        }
        if histogram.reduce(0, +) <= 0 { return nil }
        let major = [6.35, 2.23, 3.48, 2.33, 4.38, 4.09, 2.52, 5.19, 2.39, 3.66, 2.29, 2.88]
        let minor = [6.33, 2.68, 3.52, 5.38, 2.6, 3.53, 2.54, 4.75, 3.98, 2.69, 3.34, 3.17]

        func correlation(_ a: [Double], _ b: [Double]) -> Double {
            let meanA = a.reduce(0, +) / 12, meanB = b.reduce(0, +) / 12
            var n = 0.0, da = 0.0, db = 0.0
            for i in 0..<12 {
                n += (a[i] - meanA) * (b[i] - meanB)
                da += (a[i] - meanA) * (a[i] - meanA)
                db += (b[i] - meanB) * (b[i] - meanB)
            }
            return da == 0 || db == 0 ? 0 : n / (da * db).squareRoot()
        }

        var best: (Int, PitchScale, Double) = (0, .major, -2)
        for root in 0..<12 {
            let rotated = (0..<12).map { histogram[(root + $0) % 12] }
            for (scale, profile) in [(PitchScale.major, major), (PitchScale.minor, minor)] {
                let score = correlation(rotated, profile)
                if score > best.2 { best = (root, scale, score) }
            }
        }
        return best.2 > 0.1 ? (best.0, best.1) : nil
    }
}
