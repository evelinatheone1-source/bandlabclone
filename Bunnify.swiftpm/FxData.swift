import Foundation

// Generated from components/studio/mobile/fx-presets.ts and autopitch-presets.ts.

enum FxCatalog {
    static let categories = ["Recommended", "One Knobs", "Polish", "Amps", "Reverb", "Equalizer", "Compressor", "Gate"]
    private static let effect0 = FxEffectDef(
        id: "vocal-verb", name: "Vocal Verb", type: "Reverb", about: "Clean reverb for an uncolored ambiance.",
        categories: ["Recommended", "Reverb"],
        params: [
            FxParamDef(key: "size", label: "Size", unit: "%", min: 0.0, max: 100.0, step: 1.0, initial: 45.0, info: "The size of the room behind the reverb."),
            FxParamDef(key: "decay", label: "Decay", unit: "s", min: 0.2, max: 8.0, step: 0.1, initial: 1.8, info: "How long the reverb tail keeps ringing."),
            FxParamDef(key: "predelay", label: "Pre-Delay", unit: "ms", min: 0.0, max: 200.0, step: 1.0, initial: 24.0, info: "Delay before the reverb starts, which keeps the dry vocal clear."),
            FxParamDef(key: "mix", label: "Mix", unit: "%", min: 0.0, max: 100.0, step: 1.0, initial: 28.0, info: "How much reverb is blended into the dry signal."),
        ])
    private static let effect1 = FxEffectDef(
        id: "shimmer", name: "Shimmer", type: "Reverb", about: "Ethereal reverb with modulation and smooth decay.",
        categories: ["Recommended", "Reverb", "Polish"],
        params: [
            FxParamDef(key: "decay", label: "Decay", unit: "s", min: 0.5, max: 12.0, step: 0.1, initial: 3.6, info: "Length of the shimmering tail."),
            FxParamDef(key: "shimmer", label: "Shimmer", unit: "%", min: 0.0, max: 100.0, step: 1.0, initial: 35.0, info: "How much upper-octave shimmer rides on the tail."),
            FxParamDef(key: "modulation", label: "Modulation", unit: "%", min: 0.0, max: 100.0, step: 1.0, initial: 40.0, info: "Slow movement inside the reverb tail."),
            FxParamDef(key: "mix", label: "Mix", unit: "%", min: 0.0, max: 100.0, step: 1.0, initial: 25.0, info: "Balance between the dry voice and the shimmer."),
        ])
    private static let effect2 = FxEffectDef(
        id: "visual-eq", name: "Visual EQ", type: "Equalizer", about: "EQ with real-time spectrum visualizer.",
        categories: ["Recommended", "Equalizer"],
        params: [
            FxParamDef(key: "low", label: "Low", unit: "dB", min: -12.0, max: 12.0, step: 0.1, initial: -1.5, info: "Boost or cut the low shelf."),
            FxParamDef(key: "mid", label: "Mid", unit: "dB", min: -12.0, max: 12.0, step: 0.1, initial: 0.0, info: "Boost or cut the mid bell."),
            FxParamDef(key: "high", label: "High", unit: "dB", min: -12.0, max: 12.0, step: 0.1, initial: 2.0, info: "Boost or cut the high shelf."),
            FxParamDef(key: "air", label: "Air", unit: "%", min: 0.0, max: 100.0, step: 1.0, initial: 30.0, info: "Sparkle added above 10 kHz."),
        ])
    private static let effect3 = FxEffectDef(
        id: "multi-band-comp", name: "Multi-Band Comp", type: "Compressor", about: "Precise control over specific frequency ranges.",
        categories: ["Recommended", "Compressor"],
        params: [
            FxParamDef(key: "low", label: "Low Band", unit: "%", min: 0.0, max: 100.0, step: 1.0, initial: 35.0, info: "How much the lows are compressed."),
            FxParamDef(key: "mid", label: "Mid Band", unit: "%", min: 0.0, max: 100.0, step: 1.0, initial: 50.0, info: "How much the mids are compressed."),
            FxParamDef(key: "high", label: "High Band", unit: "%", min: 0.0, max: 100.0, step: 1.0, initial: 40.0, info: "How much the highs are compressed."),
            FxParamDef(key: "threshold", label: "Threshold", unit: "dB", min: -60.0, max: 0.0, step: 0.5, initial: -18.0, info: "The level where compression starts."),
        ])
    private static let effect4 = FxEffectDef(
        id: "clean-limiter", name: "Clean Limiter", type: "Compressor", about: "Transparent limiter for studio-grade sound.",
        categories: ["Recommended", "Compressor"],
        params: [
            FxParamDef(key: "ceiling", label: "Ceiling", unit: "dB", min: -6.0, max: 0.0, step: 0.1, initial: -0.3, info: "The loudest level that can leave the limiter."),
            FxParamDef(key: "release", label: "Release", unit: "ms", min: 1.0, max: 500.0, step: 1.0, initial: 60.0, info: "How quickly the limiter recovers after a peak."),
            FxParamDef(key: "drive", label: "Drive", unit: "%", min: 0.0, max: 100.0, step: 1.0, initial: 20.0, info: "How hard the signal is pushed into the limiter."),
        ])
    private static let effect5 = FxEffectDef(
        id: "eq3-m", name: "EQ3-M", type: "Equalizer", about: "Equalizer with adjustable lows, mid and highs.",
        categories: ["Recommended", "Equalizer"],
        params: [
            FxParamDef(key: "low", label: "Low", unit: "dB", min: -12.0, max: 12.0, step: 0.1, initial: -2.0, info: "Boost or cut the lows."),
            FxParamDef(key: "mid", label: "Mid", unit: "dB", min: -12.0, max: 12.0, step: 0.1, initial: 0.0, info: "Boost or cut the mids."),
            FxParamDef(key: "high", label: "High", unit: "dB", min: -12.0, max: 12.0, step: 0.1, initial: 1.5, info: "Boost or cut the highs."),
        ])
    private static let effect6 = FxEffectDef(
        id: "noise-gate", name: "Noise Gate", type: "Gate", about: "Removes quiet noise between phrases.",
        categories: ["Recommended", "Polish", "Gate"],
        params: [
            FxParamDef(key: "attack", label: "Attack", unit: "ms", min: 0.0, max: 50.0, step: 1.0, initial: 4.0, info: "How fast the gate opens when your voice passes the threshold."),
            FxParamDef(key: "release", label: "Release", unit: "ms", min: 50.0, max: 1000.0, step: 1.0, initial: 441.0, info: "How smoothly the gate closes after the sound fades."),
            FxParamDef(key: "threshold", label: "Threshold", unit: "dB", min: -80.0, max: 0.0, step: 0.1, initial: -46.3, info: "The level below which quiet sound is reduced."),
        ])
    private static let effect7 = FxEffectDef(
        id: "tape-sat", name: "Tape Saturation", type: "Polish", about: "Warm tape glue with a soft top end.",
        categories: ["Polish"],
        params: [
            FxParamDef(key: "drive", label: "Drive", unit: "%", min: 0.0, max: 100.0, step: 1.0, initial: 32.0, info: "How hard the tape is pushed."),
            FxParamDef(key: "warmth", label: "Warmth", unit: "%", min: 0.0, max: 100.0, step: 1.0, initial: 58.0, info: "Low-mid colour added by the tape."),
            FxParamDef(key: "tone", label: "Tone", unit: "%", min: 0.0, max: 100.0, step: 1.0, initial: 50.0, info: "Balance between dark and bright tape tone."),
            FxParamDef(key: "mix", label: "Mix", unit: "%", min: 0.0, max: 100.0, step: 1.0, initial: 100.0, info: "Blend between the clean and saturated signal."),
        ])
    private static let effect8 = FxEffectDef(
        id: "de-esser", name: "De-Esser", type: "Polish", about: "Tames harsh sibilance without dulling the air.",
        categories: ["Polish"],
        params: [
            FxParamDef(key: "frequency", label: "Frequency", unit: "kHz", min: 4.0, max: 12.0, step: 0.1, initial: 7.2, info: "Where the sibilance sits that gets tamed."),
            FxParamDef(key: "threshold", label: "Threshold", unit: "dB", min: -60.0, max: 0.0, step: 0.5, initial: -26.0, info: "The level where de-essing starts."),
            FxParamDef(key: "amount", label: "Amount", unit: "%", min: 0.0, max: 100.0, step: 1.0, initial: 45.0, info: "How much the harsh “s” sounds are reduced."),
        ])
    private static let effect9 = FxEffectDef(
        id: "studio-comp", name: "Studio Comp", type: "Compressor", about: "Smooth levelling that keeps the vocal even.",
        categories: ["Compressor"],
        params: [
            FxParamDef(key: "threshold", label: "Threshold", unit: "dB", min: -60.0, max: 0.0, step: 0.5, initial: -22.0, info: "The level where compression starts."),
            FxParamDef(key: "ratio", label: "Ratio", unit: ":1", min: 1.0, max: 20.0, step: 0.1, initial: 3.5, info: "How strongly peaks above the threshold are reduced."),
            FxParamDef(key: "attack", label: "Attack", unit: "ms", min: 0.0, max: 100.0, step: 1.0, initial: 8.0, info: "How fast the compressor reacts."),
            FxParamDef(key: "release", label: "Release", unit: "ms", min: 5.0, max: 500.0, step: 1.0, initial: 90.0, info: "How quickly the compressor lets go."),
            FxParamDef(key: "makeup", label: "Makeup", unit: "dB", min: 0.0, max: 12.0, step: 0.1, initial: 2.0, info: "Output gain added back after compression."),
        ])
    private static let effect10 = FxEffectDef(
        id: "vocal-boost", name: "Vocal Boost", type: "One Knob", about: "One knob of studio sheen for any vocal.",
        categories: ["One Knobs"],
        params: [
            FxParamDef(key: "amount", label: "Amount", unit: "%", min: 0.0, max: 100.0, step: 1.0, initial: 50.0, info: "How much lift and sheen is added."),
        ])
    private static let effect11 = FxEffectDef(
        id: "magic-switch", name: "Magic Switch", type: "One Knob", about: "Instant polish with a single dial.",
        categories: ["One Knobs"],
        params: [
            FxParamDef(key: "amount", label: "Amount", unit: "%", min: 0.0, max: 100.0, step: 1.0, initial: 40.0, info: "How much of the polish is applied."),
        ])
    private static let effect12 = FxEffectDef(
        id: "exciter", name: "Exciter", type: "Polish", about: "Adds sparkle and definition to dull takes.",
        categories: ["Polish"],
        params: [
            FxParamDef(key: "amount", label: "Amount", unit: "%", min: 0.0, max: 100.0, step: 1.0, initial: 35.0, info: "How much high-frequency sparkle is added."),
            FxParamDef(key: "tone", label: "Tone", unit: "%", min: 0.0, max: 100.0, step: 1.0, initial: 60.0, info: "How bright the added sparkle is."),
        ])
    private static let effect13 = FxEffectDef(
        id: "british-amp", name: "British Stack", type: "Amp", about: "Classic British crunch with a tight low end.",
        categories: ["Amps"],
        params: [
            FxParamDef(key: "gain", label: "Gain", unit: "%", min: 0.0, max: 100.0, step: 1.0, initial: 62.0, info: "How hard the amp is driven."),
            FxParamDef(key: "bass", label: "Bass", unit: "%", min: 0.0, max: 100.0, step: 1.0, initial: 45.0, info: "Low end of the cabinet."),
            FxParamDef(key: "mid", label: "Mid", unit: "%", min: 0.0, max: 100.0, step: 1.0, initial: 60.0, info: "Midrange growl of the amp."),
            FxParamDef(key: "treble", label: "Treble", unit: "%", min: 0.0, max: 100.0, step: 1.0, initial: 55.0, info: "High end bite of the cabinet."),
            FxParamDef(key: "drive", label: "Drive", unit: "%", min: 0.0, max: 100.0, step: 1.0, initial: 40.0, info: "Extra distortion in front of the amp."),
        ])
    private static let effect14 = FxEffectDef(
        id: "clean-tube", name: "Clean Tube", type: "Amp", about: "Clean tube warmth with a touch of breakup.",
        categories: ["Amps"],
        params: [
            FxParamDef(key: "gain", label: "Gain", unit: "%", min: 0.0, max: 100.0, step: 1.0, initial: 38.0, info: "Input gain of the tube stage."),
            FxParamDef(key: "tone", label: "Tone", unit: "%", min: 0.0, max: 100.0, step: 1.0, initial: 50.0, info: "Balance between dark and bright."),
            FxParamDef(key: "drive", label: "Drive", unit: "%", min: 0.0, max: 100.0, step: 1.0, initial: 18.0, info: "How much tube breakup is added."),
        ])
    static let effects: [FxEffectDef] = [effect0, effect1, effect2, effect3, effect4, effect5, effect6, effect7, effect8, effect9, effect10, effect11, effect12, effect13, effect14]

    private static let preset0 = FxPreset(
        id: "looks-can-kill", name: "Looks can kill", author: "@you", cover: "/presets/looks-can-kill.jpg",
        blend: 100.0, favorite: false, mine: true, isNew: false,
        tabs: ["recommended", "trending"],
        chain: [
            FxChainItem(id: "looks-can-kill-noise-gate", effectId: "noise-gate", enabled: true, params: ["attack": 3.0, "release": 200.0, "threshold": -42.0]),
            FxChainItem(id: "looks-can-kill-eq3-m", effectId: "eq3-m", enabled: true, params: ["low": -1.5, "mid": 0.8, "high": 2.2]),
            FxChainItem(id: "looks-can-kill-studio-comp", effectId: "studio-comp", enabled: true, params: ["threshold": -24.0, "ratio": 3.2, "attack": 6.0, "release": 110.0, "makeup": 2.4]),
            FxChainItem(id: "looks-can-kill-vocal-verb", effectId: "vocal-verb", enabled: true, params: ["size": 38.0, "decay": 1.2, "predelay": 18.0, "mix": 18.0]),
            FxChainItem(id: "looks-can-kill-tape-sat", effectId: "tape-sat", enabled: true, params: ["drive": 24.0, "warmth": 46.0, "tone": 58.0, "mix": 55.0]),
            FxChainItem(id: "looks-can-kill-exciter", effectId: "exciter", enabled: true, params: ["amount": 26.0, "tone": 64.0]),
        ])
    private static let preset1 = FxPreset(
        id: "my-soul", name: "my soul", author: "@you", cover: "/presets/my-soul.jpg",
        blend: 100.0, favorite: false, mine: true, isNew: true,
        tabs: ["recommended"],
        chain: [
            FxChainItem(id: "my-soul-tape-sat", effectId: "tape-sat", enabled: true, params: ["drive": 44.0, "warmth": 66.0, "tone": 42.0, "mix": 72.0]),
            FxChainItem(id: "my-soul-de-esser", effectId: "de-esser", enabled: true, params: ["frequency": 6.5, "threshold": -30.0, "amount": 48.0]),
            FxChainItem(id: "my-soul-multi-band-comp", effectId: "multi-band-comp", enabled: true, params: ["low": 28.0, "mid": 52.0, "high": 36.0, "threshold": -20.0]),
            FxChainItem(id: "my-soul-shimmer", effectId: "shimmer", enabled: true, params: ["decay": 2.8, "shimmer": 22.0, "modulation": 48.0, "mix": 22.0]),
            FxChainItem(id: "my-soul-vocal-verb", effectId: "vocal-verb", enabled: true, params: ["size": 52.0, "decay": 2.2, "predelay": 30.0, "mix": 24.0]),
        ])
    private static let preset2 = FxPreset(
        id: "ditto-fx", name: "ditto fx", author: "@you", cover: "/presets/ditto-fx.jpg",
        blend: 100.0, favorite: false, mine: true, isNew: true,
        tabs: ["trending"],
        chain: [
            FxChainItem(id: "ditto-fx-vocal-boost", effectId: "vocal-boost", enabled: true, params: ["amount": 62.0]),
            FxChainItem(id: "ditto-fx-eq3-m", effectId: "eq3-m", enabled: true, params: ["low": -2.5, "mid": 1.2, "high": 3.4]),
            FxChainItem(id: "ditto-fx-exciter", effectId: "exciter", enabled: true, params: ["amount": 46.0, "tone": 76.0]),
            FxChainItem(id: "ditto-fx-vocal-verb", effectId: "vocal-verb", enabled: true, params: ["size": 46.0, "decay": 1.4, "predelay": 20.0, "mix": 15.0]),
            FxChainItem(id: "ditto-fx-studio-comp", effectId: "studio-comp", enabled: true, params: ["threshold": -18.0, "ratio": 2.6, "attack": 4.0, "release": 80.0, "makeup": 2.8]),
        ])
    private static let preset3 = FxPreset(
        id: "hypevox", name: "HypeVox\nrq4p unme", author: "@you", cover: "/presets/hypevox.jpg",
        blend: 100.0, favorite: false, mine: true, isNew: false,
        tabs: ["recommended", "trending"],
        chain: [
            FxChainItem(id: "hypevox-noise-gate", effectId: "noise-gate", enabled: true, params: ["attack": 2.0, "release": 160.0, "threshold": -40.0]),
            FxChainItem(id: "hypevox-eq3-m", effectId: "eq3-m", enabled: true, params: ["low": -3.0, "mid": 2.2, "high": 4.2]),
            FxChainItem(id: "hypevox-exciter", effectId: "exciter", enabled: true, params: ["amount": 58.0, "tone": 82.0]),
            FxChainItem(id: "hypevox-multi-band-comp", effectId: "multi-band-comp", enabled: true, params: ["low": 20.0, "mid": 55.0, "high": 60.0, "threshold": -22.0]),
            FxChainItem(id: "hypevox-shimmer", effectId: "shimmer", enabled: true, params: ["decay": 3.2, "shimmer": 34.0, "modulation": 62.0, "mix": 24.0]),
            FxChainItem(id: "hypevox-clean-limiter", effectId: "clean-limiter", enabled: true, params: ["ceiling": -0.6, "release": 45.0, "drive": 34.0]),
        ])
    private static let preset4 = FxPreset(
        id: "yayyyy", name: "yayyyy", author: "@you", cover: "/presets/yayyyy.jpg",
        blend: 100.0, favorite: false, mine: true, isNew: true,
        tabs: [],
        chain: [
            FxChainItem(id: "yayyyy-noise-gate", effectId: "noise-gate", enabled: true, params: ["attack": 4.0, "release": 240.0, "threshold": -45.0]),
            FxChainItem(id: "yayyyy-vocal-verb", effectId: "vocal-verb", enabled: true, params: ["size": 62.0, "decay": 2.6, "predelay": 32.0, "mix": 30.0]),
            FxChainItem(id: "yayyyy-tape-sat", effectId: "tape-sat", enabled: true, params: ["drive": 30.0, "warmth": 55.0, "tone": 48.0, "mix": 60.0]),
            FxChainItem(id: "yayyyy-studio-comp", effectId: "studio-comp", enabled: true, params: ["threshold": -25.0, "ratio": 4.0, "attack": 9.0, "release": 130.0, "makeup": 3.0]),
            FxChainItem(id: "yayyyy-eq3-m", effectId: "eq3-m", enabled: true, params: ["low": 1.2, "mid": 0.0, "high": 1.4]),
        ])
    private static let preset5 = FxPreset(
        id: "muffled", name: "muffled", author: "@you", cover: "/presets/muffled.jpg",
        blend: 100.0, favorite: false, mine: true, isNew: false,
        tabs: ["recommended"],
        chain: [
            FxChainItem(id: "muffled-noise-gate", effectId: "noise-gate", enabled: true, params: ["attack": 3.0, "release": 200.0, "threshold": -44.0]),
            FxChainItem(id: "muffled-eq3-m", effectId: "eq3-m", enabled: true, params: ["low": 4.2, "mid": 2.4, "high": -8.5]),
            FxChainItem(id: "muffled-studio-comp", effectId: "studio-comp", enabled: true, params: ["threshold": -28.0, "ratio": 5.0, "attack": 12.0, "release": 160.0, "makeup": 3.4]),
            FxChainItem(id: "muffled-vocal-verb", effectId: "vocal-verb", enabled: true, params: ["size": 34.0, "decay": 0.8, "predelay": 12.0, "mix": 12.0]),
        ])
    private static let preset6 = FxPreset(
        id: "velvet", name: "velvet", author: "@you", cover: "/presets/velvet.jpg",
        blend: 100.0, favorite: false, mine: true, isNew: true,
        tabs: ["trending"],
        chain: [
            FxChainItem(id: "velvet-vocal-verb", effectId: "vocal-verb", enabled: true, params: ["size": 60.0, "decay": 2.9, "predelay": 38.0, "mix": 28.0]),
            FxChainItem(id: "velvet-shimmer", effectId: "shimmer", enabled: true, params: ["decay": 4.2, "shimmer": 26.0, "modulation": 52.0, "mix": 22.0]),
            FxChainItem(id: "velvet-tape-sat", effectId: "tape-sat", enabled: true, params: ["drive": 22.0, "warmth": 70.0, "tone": 38.0, "mix": 64.0]),
            FxChainItem(id: "velvet-eq3-m", effectId: "eq3-m", enabled: true, params: ["low": 2.4, "mid": 0.6, "high": 0.8]),
            FxChainItem(id: "velvet-de-esser", effectId: "de-esser", enabled: true, params: ["frequency": 6.8, "threshold": -28.0, "amount": 32.0]),
        ])
    private static let preset7 = FxPreset(
        id: "afterhours", name: "afterhours", author: "@you", cover: "/presets/afterhours.jpg",
        blend: 100.0, favorite: false, mine: true, isNew: false,
        tabs: [],
        chain: [
            FxChainItem(id: "afterhours-noise-gate", effectId: "noise-gate", enabled: true, params: ["attack": 3.0, "release": 220.0, "threshold": -42.0]),
            FxChainItem(id: "afterhours-de-esser", effectId: "de-esser", enabled: true, params: ["frequency": 7.4, "threshold": -32.0, "amount": 55.0]),
            FxChainItem(id: "afterhours-studio-comp", effectId: "studio-comp", enabled: true, params: ["threshold": -26.0, "ratio": 3.8, "attack": 8.0, "release": 150.0, "makeup": 2.2]),
            FxChainItem(id: "afterhours-vocal-verb", effectId: "vocal-verb", enabled: true, params: ["size": 45.0, "decay": 2.0, "predelay": 26.0, "mix": 22.0]),
            FxChainItem(id: "afterhours-eq3-m", effectId: "eq3-m", enabled: true, params: ["low": -1.0, "mid": 1.0, "high": 2.0]),
        ])
    private static let preset8 = FxPreset(
        id: "golden", name: "golden", author: "@you", cover: "/presets/golden.jpg",
        blend: 100.0, favorite: false, mine: true, isNew: false,
        tabs: ["recommended"],
        chain: [
            FxChainItem(id: "golden-vocal-boost", effectId: "vocal-boost", enabled: true, params: ["amount": 44.0]),
            FxChainItem(id: "golden-tape-sat", effectId: "tape-sat", enabled: true, params: ["drive": 36.0, "warmth": 58.0, "tone": 62.0, "mix": 68.0]),
            FxChainItem(id: "golden-vocal-verb", effectId: "vocal-verb", enabled: true, params: ["size": 44.0, "decay": 1.6, "predelay": 22.0, "mix": 19.0]),
            FxChainItem(id: "golden-clean-limiter", effectId: "clean-limiter", enabled: true, params: ["ceiling": -0.8, "release": 80.0, "drive": 28.0]),
            FxChainItem(id: "golden-eq3-m", effectId: "eq3-m", enabled: true, params: ["low": 0.8, "mid": 0.4, "high": 2.2]),
        ])
    static let initialLibrary = FxLibrary(activePresetId: "looks-can-kill", presets: [preset0, preset1, preset2, preset3, preset4, preset5, preset6, preset7, preset8])
}

struct VoiceStyle: Identifiable {
    let id: String, label: String, category: String, base: String
    let amount: Double, speed: Double, humanize: Double
    let formant: Bool
    let dryWet: Double

    static let categories: [(id: String, label: String, color: String)] = [("essentials", "Essentials", "#2684EF"), ("hiphop", "Hip Hop", "#F0321C"), ("hyperpop", "Hyperpop", "#FF6A18"), ("scifi", "Sci-Fi", "#17DCE4")]

    private static let style0 = VoiceStyle(id: "classic", label: "Classic", category: "essentials", base: "classic", amount: 100.0, speed: 60.0, humanize: 15.0, formant: true, dryWet: 100.0)
    private static let style1 = VoiceStyle(id: "duet", label: "Duet", category: "essentials", base: "duet", amount: 100.0, speed: 45.0, humanize: 30.0, formant: true, dryWet: 100.0)
    private static let style2 = VoiceStyle(id: "big-harmony", label: "Big Harmony", category: "essentials", base: "big-harmony", amount: 95.0, speed: 50.0, humanize: 35.0, formant: true, dryWet: 100.0)
    private static let style3 = VoiceStyle(id: "natural", label: "Natural", category: "essentials", base: "natural", amount: 65.0, speed: 35.0, humanize: 50.0, formant: true, dryWet: 100.0)
    private static let style4 = VoiceStyle(id: "third", label: "Third", category: "essentials", base: "third", amount: 100.0, speed: 55.0, humanize: 20.0, formant: true, dryWet: 100.0)
    private static let style5 = VoiceStyle(id: "chip", label: "Chip", category: "essentials", base: "chip", amount: 100.0, speed: 95.0, humanize: 0.0, formant: false, dryWet: 100.0)
    private static let style6 = VoiceStyle(id: "modern-rap", label: "Modern Rap", category: "hiphop", base: "classic", amount: 100.0, speed: 88.0, humanize: 4.0, formant: true, dryWet: 100.0)
    private static let style7 = VoiceStyle(id: "stone", label: "Stone", category: "hiphop", base: "classic", amount: 100.0, speed: 70.0, humanize: 10.0, formant: true, dryWet: 100.0)
    private static let style8 = VoiceStyle(id: "yummy", label: "Yummy", category: "hiphop", base: "chip", amount: 100.0, speed: 80.0, humanize: 5.0, formant: true, dryWet: 100.0)
    private static let style9 = VoiceStyle(id: "play-card", label: "Play Card", category: "hiphop", base: "classic", amount: 95.0, speed: 66.0, humanize: 12.0, formant: true, dryWet: 100.0)
    private static let style10 = VoiceStyle(id: "ocean", label: "Ocean", category: "hiphop", base: "big-harmony", amount: 90.0, speed: 40.0, humanize: 35.0, formant: true, dryWet: 100.0)
    private static let style11 = VoiceStyle(id: "telephone", label: "Telephone", category: "hiphop", base: "chip", amount: 100.0, speed: 90.0, humanize: 0.0, formant: false, dryWet: 100.0)
    private static let style12 = VoiceStyle(id: "simulacrum", label: "Simulacrum", category: "hyperpop", base: "chip", amount: 100.0, speed: 92.0, humanize: 0.0, formant: false, dryWet: 100.0)
    private static let style13 = VoiceStyle(id: "ultrashift", label: "Ultrashift", category: "hyperpop", base: "chip", amount: 100.0, speed: 95.0, humanize: 0.0, formant: false, dryWet: 100.0)
    private static let style14 = VoiceStyle(id: "hyper", label: "Hyper", category: "hyperpop", base: "chip", amount: 100.0, speed: 94.0, humanize: 0.0, formant: false, dryWet: 100.0)
    private static let style15 = VoiceStyle(id: "bitz", label: "Bitz", category: "hyperpop", base: "chip", amount: 100.0, speed: 96.0, humanize: 0.0, formant: false, dryWet: 100.0)
    private static let style16 = VoiceStyle(id: "amped", label: "Amped", category: "hyperpop", base: "classic", amount: 100.0, speed: 90.0, humanize: 0.0, formant: false, dryWet: 100.0)
    private static let style17 = VoiceStyle(id: "applex", label: "AppleX", category: "hyperpop", base: "big-harmony", amount: 100.0, speed: 88.0, humanize: 0.0, formant: false, dryWet: 100.0)
    private static let style18 = VoiceStyle(id: "robot", label: "Robot", category: "scifi", base: "chip", amount: 100.0, speed: 98.0, humanize: 0.0, formant: false, dryWet: 100.0)
    private static let style19 = VoiceStyle(id: "futurescape", label: "Futurescape", category: "scifi", base: "big-harmony", amount: 100.0, speed: 90.0, humanize: 0.0, formant: false, dryWet: 100.0)
    private static let style20 = VoiceStyle(id: "krafty", label: "Krafty", category: "scifi", base: "classic", amount: 100.0, speed: 92.0, humanize: 0.0, formant: false, dryWet: 100.0)
    private static let style21 = VoiceStyle(id: "gorgon", label: "Gorgon", category: "scifi", base: "classic", amount: 100.0, speed: 94.0, humanize: 0.0, formant: false, dryWet: 100.0)
    private static let style22 = VoiceStyle(id: "halo", label: "Halo", category: "scifi", base: "big-harmony", amount: 100.0, speed: 88.0, humanize: 0.0, formant: false, dryWet: 100.0)
    private static let style23 = VoiceStyle(id: "drone", label: "Drone", category: "scifi", base: "natural", amount: 100.0, speed: 70.0, humanize: 0.0, formant: false, dryWet: 100.0)
    static let all: [VoiceStyle] = [style0, style1, style2, style3, style4, style5, style6, style7, style8, style9, style10, style11, style12, style13, style14, style15, style16, style17, style18, style19, style20, style21, style22, style23]
}
