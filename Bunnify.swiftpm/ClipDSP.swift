import Foundation

/// The clip tools: trim, reverse, denoise, normalize, gain, transpose, time stretch and fades.
enum ClipDSP {
    static func process(_ left: [Float], _ right: [Float], settings: ClipSettings,
                        sampleRate: Double) -> (left: [Float], right: [Float]) {
        var channels = [left, right.count == left.count ? right : left]
        let skip = min(left.count, max(0, Int(settings.skip * sampleRate)))
        channels = channels.map { Array($0.dropFirst(skip)) }
        if settings.reverse { channels = channels.map { $0.reversed() } }
        if settings.denoise { channels = denoise(channels, sampleRate: sampleRate) }
        if settings.normalize {
            let peak = channels.flatMap { $0 }.reduce(Float(0)) { max($0, abs($1)) }
            if peak > 0.001 { channels = channels.map { $0.map { $0 * (0.97 / peak) } } }
        }
        if settings.gainDb != 0 {
            let gain = Float(pow(10, settings.gainDb / 20))
            channels = channels.map { $0.map { $0 * gain } }
        }
        // Pitch up by stretching longer and then reading faster.
        let pitch = pow(2, settings.transpose / 12)
        let length = pitch / max(0.25, min(4, settings.speed))
        if abs(length - 1) > 0.001 { channels = stretch(channels, by: length) }
        if abs(pitch - 1) > 0.001 { channels = channels.map { resample($0, step: pitch) } }

        let count = channels[0].count
        let fadeIn = min(count, Int(settings.fadeIn * sampleRate))
        let fadeOut = min(count, Int(settings.fadeOut * sampleRate))
        for c in channels.indices {
            for i in 0..<fadeIn { channels[c][i] *= Float(i) / Float(fadeIn) }
            for i in 0..<fadeOut { channels[c][count - 1 - i] *= Float(i) / Float(fadeOut) }
        }
        return (channels[0], channels[1])
    }

    /// A gentle gate that follows the noise floor of the take.
    static func denoise(_ channels: [[Float]], sampleRate: Double) -> [[Float]] {
        let count = channels[0].count
        let block = max(1, Int(sampleRate * 0.01))
        var levels: [Float] = []
        var start = 0
        while start < count {
            let end = min(count, start + block)
            var sum: Float = 0
            for i in start..<end { sum += channels[0][i] * channels[0][i] }
            levels.append((sum / Float(end - start)).squareRoot())
            start = end
        }
        guard !levels.isEmpty else { return channels }
        let floor = levels.sorted()[levels.count / 10]
        let threshold = max(0.002, floor * 2.5)
        var result = channels
        var gain: Float = 1
        for i in 0..<count {
            let target: Float = levels[i / block] > threshold ? 1 : 0.08
            gain += (target - gain) * (target > gain ? 0.02 : 0.002)
            for c in result.indices { result[c][i] *= gain }
        }
        return result
    }

    /// Changes the length without changing the pitch (overlap-add with waveform matching).
    static func stretch(_ channels: [[Float]], by factor: Double) -> [[Float]] {
        let input = channels[0]
        let frame = 2048, hop = 1024, search = 512
        guard input.count > frame + search else { return channels }
        let outCount = Int(Double(input.count) * factor)
        var output = channels.map { _ in [Float](repeating: 0, count: outCount + frame) }
        var weight = [Float](repeating: 0, count: outCount + frame)
        let window = (0..<frame).map { Float(0.5 - 0.5 * cos(2 * Double.pi * Double($0) / Double(frame))) }
        var previous = -1
        var outPosition = 0
        while outPosition < outCount {
            let ideal = min(input.count - frame, Int(Double(outPosition) / factor))
            var best = ideal
            // Line the new piece up with the natural continuation of the previous one.
            if previous >= 0 && previous + hop + hop <= input.count {
                let natural = previous + hop
                var bestScore = -Float.greatestFiniteMagnitude
                var candidate = max(0, ideal - search)
                while candidate <= min(input.count - frame, ideal + search) {
                    var score: Float = 0
                    var i = 0
                    while i < hop {
                        score += input[candidate + i] * input[natural + i]
                        i += 4
                    }
                    if score > bestScore {
                        bestScore = score
                        best = candidate
                    }
                    candidate += 4
                }
            }
            for i in 0..<frame {
                weight[outPosition + i] += window[i]
                for c in channels.indices { output[c][outPosition + i] += channels[c][best + i] * window[i] }
            }
            previous = best
            outPosition += hop
        }
        return output.map { channel in
            (0..<outCount).map { weight[$0] > 0.001 ? channel[$0] / weight[$0] : 0 }
        }
    }

    static func resample(_ input: [Float], step: Double) -> [Float] {
        guard input.count > 1, step > 0 else { return input }
        let count = Int(Double(input.count) / step)
        return (0..<count).map { i in
            let position = Double(i) * step
            let index = min(input.count - 2, Int(position))
            let fraction = Float(position - Double(index))
            return input[index] + (input[index + 1] - input[index]) * fraction
        }
    }
}
