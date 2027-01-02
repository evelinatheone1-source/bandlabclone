import Foundation

// Autotune self-test: detuned synthetic voice-like tones must come out on pitch.
let rate = 44_100.0
func tone(_ f: Double, _ seconds: Double) -> [Float] {
    (0..<Int(rate * seconds)).map { i in
        let t = Double(i) / rate
        var v = 0.0
        for h in 1...5 { v += sin(2 * Double.pi * f * Double(h) * t) / Double(h) }
        return Float(v * 0.25)
    }
}
func offCents(_ samples: [Float]) -> Double {
    let pitches = AutoPitch.detect(samples, sampleRate: rate, range: 85...800)
    let voiced = pitches.dropFirst(20).dropLast(10).filter { $0 > 0 }.map { Double($0) }.sorted()
    if voiced.isEmpty { return 999 }
    let midi = 69 + 12 * log2(voiced[voiced.count / 2] / 440)
    return (midi - midi.rounded()) * 100
}
var settings = AutoPitchSettings()
settings.enabled = true
settings.humanize = 0
settings.speed = 95
var failed = false
for (name, base, detune) in [("A3", 220.0, 40.0), ("C4", 261.63, -35.0), ("E4", 329.63, 30.0), ("A2", 110.0, 25.0)] {
    let input = tone(base * pow(2, detune / 1200), 2)
    let output = AutoPitch.process(input, sampleRate: rate, settings: settings, keyRoot: 0, scale: .chromatic)
    let before = offCents(input), after = offCents(output)
    print("AUTOTUNE \(name): before \(Int(before.rounded())) cents, after \(Int(after.rounded())) cents")
    if abs(after) > 10 { failed = true }
}

// Chip shifts the corrected voice up an octave.
var chip = settings
chip.preset = "chip"
let high = AutoPitch.render(tone(220, 2), sampleRate: rate, settings: chip, keyRoot: 0, scale: .major)
let found = AutoPitch.detect(high, sampleRate: rate, range: 85...1200).filter { $0 > 0 }.sorted()
let median = found.isEmpty ? 0 : found[found.count / 2]
print("AUTOTUNE chip: 220 Hz became \(Int(median.rounded())) Hz")
if abs(median - 440) > 12 { failed = true }

// Every effect must produce finite, non silent, non exploding audio.
let voice = tone(220, 1)
let source = FxDSP.Stereo(left: voice, right: voice)
for definition in FxCatalog.effects {
    var preset = FxPreset.blank()
    preset.chain = [FxChainItem.make(definition.id)]
    let started = Date()
    let result = FxDSP.process(source, preset: preset)
    let peak = result.left.reduce(Float(0)) { max($0, abs($1)) }
    let bad = result.left.contains { !$0.isFinite } || peak < 0.01 || peak > 4
    print("FX \(definition.id): peak \(peak) \(Date().timeIntervalSince(started))s \(bad ? "BAD" : "ok")")
    if bad { failed = true }
}
for preset in FxCatalog.initialLibrary.presets {
    let result = FxDSP.process(source, preset: preset)
    let peak = result.left.reduce(Float(0)) { max($0, abs($1)) }
    let bad = result.left.contains { !$0.isFinite } || peak < 0.01 || peak > 4
    print("PRESET \(preset.name): peak \(peak) \(bad ? "BAD" : "ok")")
    if bad { failed = true }
}
exit(failed ? 1 : 0)

// Clip tools: transposing an octave keeps the length, stretching keeps the pitch.
let clipTone = (0..<44_100).map { Float(0.5 * sin(2 * Double.pi * 220 * Double($0) / 44_100)) }
func crossings(_ x: [Float]) -> Double {
    var n = 0
    for i in 1..<x.count where x[i - 1] < 0 && x[i] >= 0 { n += 1 }
    return Double(n) * 44_100 / Double(x.count)
}
var octave = ClipSettings()
octave.transpose = 12
let up = ClipDSP.process(clipTone, clipTone, settings: octave, sampleRate: 44_100).left
var slow = ClipSettings()
slow.speed = 0.5
let long = ClipDSP.process(clipTone, clipTone, settings: slow, sampleRate: 44_100).left
print("CLIP transpose: \(Int(crossings(up))) Hz length \(up.count); slow: \(Int(crossings(long))) Hz length \(long.count)")
precondition(abs(crossings(up) - 440) < 25 && abs(up.count - 44_100) < 200, "transpose is wrong")
precondition(abs(crossings(long) - 220) < 15 && abs(long.count - 88_200) < 200, "time stretch is wrong")
