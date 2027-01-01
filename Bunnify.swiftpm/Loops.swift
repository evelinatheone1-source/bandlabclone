import Foundation

struct LoopKind: Identifiable {
    let id: String
    let name: String
    let about: String
    let symbol: String
}

/// Bunnify's own loops, made on the device from simple synthesis (no samples).
enum LoopSynth {
    static let bars = 4
    static let kinds: [LoopKind] = [
        LoopKind(id: "pop", name: "Bunny Pop Drums", about: "Kick, clap and hats", symbol: "circle.grid.2x2.fill"),
        LoopKind(id: "lofi", name: "Lo-fi Drums", about: "Laid back beat", symbol: "moon.stars.fill"),
        LoopKind(id: "trap", name: "Trap Drums", about: "Deep kick, fast hats", symbol: "bolt.fill"),
        LoopKind(id: "bass", name: "Round Bass", about: "Follows your key", symbol: "waveform"),
        LoopKind(id: "chords", name: "Soft Chords", about: "Follows your key", symbol: "pianokeys"),
        LoopKind(id: "bells", name: "Candy Bells", about: "Arpeggio in your key", symbol: "bell.fill"),
    ]

    static func render(_ id: String, bpm: Double, root: Int, minor: Bool, sampleRate: Double) -> [Float] {
        let beat: Double = sampleRate * 60 / bpm
        var out = [Float](repeating: 0, count: Int((beat * Double(bars * 4)).rounded()))
        var seed: UInt64 = 12345

        func noise() -> Double {
            seed = seed &* 6364136223846793005 &+ 1442695040888963407
            return Double(seed >> 33) / 1_073_741_824.0 - 1.0
        }
        func add(_ at: Double, _ seconds: Double, _ wave: (Double) -> Double) {
            let start = Int(at * beat)
            let count = Int(seconds * sampleRate)
            for i in 0..<count where start + i < out.count {
                let t = Double(i) / sampleRate
                let release: Double = min(1, Double(count - i) / (sampleRate * 0.01))
                out[start + i] += Float(wave(t) * release)
            }
        }
        func kick(_ at: Double, _ level: Double) {
            add(at, 0.35) { t in
                let phase: Double = 2 * Double.pi * (48 * t + 3 * (1 - exp(-30 * t)))
                return sin(phase) * exp(-t * 9) * level
            }
        }
        func snare(_ at: Double, _ level: Double) {
            add(at, 0.22) { t in
                let body: Double = sin(2 * Double.pi * 185 * t) * exp(-t * 22) * 0.5
                return (noise() * exp(-t * 20) * 0.7 + body) * level
            }
        }
        func hat(_ at: Double, _ level: Double) {
            var previous = 0.0
            add(at, 0.06) { t in
                let value = noise()
                let high = (value - previous) * 0.5
                previous = value
                return high * exp(-t * 70) * level
            }
        }
        func frequency(_ midi: Int) -> Double { 440 * pow(2, Double(midi - 69) / 12) }

        // One chord per bar.
        let steps: [Int] = minor ? [0, 8, 3, 10] : [0, 7, 9, 5]
        let thirds: [Int] = minor ? [3, 4, 4, 4] : [4, 4, 3, 4]

        for bar in 0..<bars {
            let first = Double(bar * 4)
            let base = root + steps[bar % 4]
            let third = thirds[bar % 4]
            switch id {
            case "pop":
                for b in 0..<4 { kick(first + Double(b), 0.9) }
                snare(first + 1, 0.6)
                snare(first + 3, 0.6)
                for e in 0..<8 { hat(first + Double(e) * 0.5, e % 2 == 0 ? 0.2 : 0.4) }
            case "lofi":
                kick(first, 0.9)
                kick(first + 1.75, 0.6)
                kick(first + 2.5, 0.7)
                snare(first + 1, 0.45)
                snare(first + 3, 0.45)
                for e in 0..<8 { hat(first + Double(e) * 0.5 + (e % 2 == 1 ? 0.08 : 0), 0.18) }
            case "trap":
                kick(first, 1)
                kick(first + 0.75, 0.7)
                kick(first + 2.5, 0.9)
                snare(first + 2, 0.7)
                for s in 0..<16 { hat(first + Double(s) * 0.25, s % 4 == 0 ? 0.4 : 0.22) }
                if bar % 2 == 1 { for s in 0..<6 { hat(first + 3.5 + Double(s) / 12, 0.3) } }
            case "bass":
                let pitch = frequency(36 + base)
                for (offset, length) in [(0.0, 1.4), (1.5, 0.5), (2.0, 1.0), (3.0, 0.9)] {
                    add(first + offset, length * 60 / bpm) { t in
                        let w: Double = 2 * Double.pi * pitch * t
                        let tone: Double = sin(w) + 0.35 * sin(2 * w) + 0.12 * sin(3 * w)
                        return tone * min(1, t * 200) * exp(-t * 1.5) * 0.55
                    }
                }
            case "chords":
                for note in [0, third, 7, 12] {
                    let pitch = frequency(60 + base + note)
                    add(first, 240 / bpm) { t in
                        let w: Double = 2 * Double.pi * pitch * t
                        let tone: Double = sin(w) + 0.2 * sin(2 * w + 0.5) + 0.08 * sin(3 * w)
                        return tone * min(1, t * 12) * exp(-t * 0.5) * 0.18
                    }
                }
            default:
                let notes = [0, third, 7, 12, 7, third, 7, 12]
                for (e, note) in notes.enumerated() {
                    let pitch = frequency(72 + base + note)
                    add(first + Double(e) * 0.5, 0.6) { t in
                        let w: Double = 2 * Double.pi * pitch * t
                        let tone: Double = sin(w) + 0.4 * sin(2.76 * w) * exp(-t * 8)
                        return tone * min(1, t * 400) * exp(-t * 6) * 0.35
                    }
                }
            }
        }
        var peak: Float = 0
        for value in out { peak = max(peak, abs(value)) }
        if peak > 0 {
            let scale: Float = 0.8 / peak
            for i in out.indices { out[i] *= scale }
        }
        return out
    }
}
