import AVFoundation
import AudioToolbox

/// Bunnify's own mastering presets: a 3-band EQ followed by a compressor.
struct MasteringPreset: Identifiable {
    let id: String
    let name: String
    let low: Float
    let mid: Float
    let high: Float
    let threshold: Float
    let headroom: Float
    let makeup: Float

    static let all: [MasteringPreset] = [
        MasteringPreset(id: "none", name: "Off", low: 0, mid: 0, high: 0, threshold: 0, headroom: 5, makeup: 0),
        MasteringPreset(id: "universal", name: "Universal", low: 2, mid: 0, high: 2, threshold: -18, headroom: 6, makeup: 4),
        MasteringPreset(id: "bass", name: "Bass Boost", low: 7, mid: -1, high: 1, threshold: -18, headroom: 7, makeup: 3),
        MasteringPreset(id: "clarity", name: "Clarity", low: -2, mid: 3, high: 4, threshold: -16, headroom: 6, makeup: 3),
        MasteringPreset(id: "punch", name: "Punch", low: 4, mid: 1, high: 2, threshold: -22, headroom: 4, makeup: 5),
        MasteringPreset(id: "warm", name: "Warm Tape", low: 3, mid: 1, high: -4, threshold: -20, headroom: 8, makeup: 3),
        MasteringPreset(id: "cinematic", name: "Cinematic", low: 4, mid: -2, high: 3, threshold: -20, headroom: 9, makeup: 3),
        MasteringPreset(id: "spatial", name: "Spatial", low: 1, mid: -3, high: 5, threshold: -18, headroom: 8, makeup: 3),
        MasteringPreset(id: "air", name: "Air", low: 0, mid: -1, high: 6, threshold: -16, headroom: 7, makeup: 2),
    ]

    static func makeCompressor() -> AVAudioUnitEffect {
        AVAudioUnitEffect(audioComponentDescription: AudioComponentDescription(
            componentType: kAudioUnitType_Effect,
            componentSubType: kAudioUnitSubType_DynamicsProcessor,
            componentManufacturer: kAudioUnitManufacturer_Apple,
            componentFlags: 0,
            componentFlagsMask: 0))
    }

    static func configure(_ eq: AVAudioUnitEQ, _ compressor: AVAudioUnitEffect, id: String, amount: Double) {
        let preset = all.first { $0.id == id } ?? all[0]
        let strength = Float(max(0, min(100, amount)) / 100)
        let shapes: [(AVAudioUnitEQFilterType, Float, Float)] = [
            (.lowShelf, 110, preset.low), (.parametric, 2500, preset.mid), (.highShelf, 9000, preset.high),
        ]
        for (band, shape) in zip(eq.bands, shapes) {
            band.filterType = shape.0
            band.frequency = shape.1
            band.bandwidth = 1
            band.gain = shape.2 * strength
            band.bypass = false
        }
        let active = preset.id != "none" && strength > 0
        compressor.bypass = !active
        guard active else { return }
        let unit = compressor.audioUnit
        func set(_ parameter: AudioUnitParameterID, _ value: Float) {
            AudioUnitSetParameter(unit, parameter, kAudioUnitScope_Global, 0, value, 0)
        }
        set(kDynamicsProcessorParam_Threshold, preset.threshold * strength)
        set(kDynamicsProcessorParam_HeadRoom, preset.headroom)
        set(kDynamicsProcessorParam_AttackTime, 0.005)
        set(kDynamicsProcessorParam_ReleaseTime, 0.12)
        set(kDynamicsProcessorParam_OverallGain, preset.makeup * strength)
    }
}
