import Foundation

struct FxParamDef {
    let key: String, label: String, unit: String
    let min: Double, max: Double, step: Double, initial: Double
    let info: String

    func snap(_ value: Double) -> Double {
        let clamped = Swift.min(max, Swift.max(min, value))
        let stepped = min + ((clamped - min) / step).rounded() * step
        return Swift.min(max, Swift.max(min, stepped))
    }

    func text(_ value: Double) -> String {
        String(format: step == step.rounded() ? "%.0f" : "%.1f", value) + " " + unit
    }
}

struct FxEffectDef: Identifiable {
    let id: String, name: String, type: String, about: String
    let categories: [String]
    let params: [FxParamDef]
}

struct FxChainItem: Codable, Identifiable, Equatable, Hashable {
    var id: String
    var effectId: String
    var enabled: Bool
    var params: [String: Double]

    var definition: FxEffectDef? { FxCatalog.effects.first { $0.id == effectId } }

    static func make(_ effectId: String) -> FxChainItem {
        var params: [String: Double] = [:]
        for param in FxCatalog.effects.first(where: { $0.id == effectId })?.params ?? [] {
            params[param.key] = param.initial
        }
        return FxChainItem(id: "\(effectId)-\(UUID().uuidString)", effectId: effectId, enabled: true, params: params)
    }
}

struct FxPreset: Codable, Identifiable, Equatable, Hashable {
    var id: String
    var name: String
    var author: String
    var cover: String
    var blend: Double
    var favorite: Bool
    var mine: Bool
    var isNew: Bool
    var tabs: [String]
    var chain: [FxChainItem]

    static func blank(name: String = "Untitled preset") -> FxPreset {
        FxPreset(id: "fx-\(UUID().uuidString)", name: name, author: "@you", cover: "/presets/new-preset.jpg",
                 blend: 100, favorite: false, mine: true, isNew: false, tabs: [], chain: [])
    }

    // MARK: Text prompts

    private mutating func ensure(_ effectId: String) -> Int {
        if let index = chain.firstIndex(where: { $0.effectId == effectId }) {
            chain[index].enabled = true
            return index
        }
        chain.append(FxChainItem.make(effectId))
        return chain.count - 1
    }

    private mutating func bump(_ effectId: String, _ deltas: [String: Double]) {
        let index = ensure(effectId)
        guard let definition = chain[index].definition else { return }
        for (key, delta) in deltas {
            guard let param = definition.params.first(where: { $0.key == key }) else { continue }
            chain[index].params[key] = param.snap((chain[index].params[key] ?? param.initial) + delta)
        }
    }

    /// Changes the chain from a description such as "warmer, less reverb".
    mutating func refine(_ prompt: String) {
        let text = prompt.trimmingCharacters(in: .whitespacesAndNewlines)
        if text.isEmpty { return }
        func has(_ pattern: String) -> Bool {
            text.range(of: pattern, options: [.regularExpression, .caseInsensitive]) != nil
        }
        var matched = false
        if has(#"\b(less|no|reduce|without|remove|cut)\s+(reverb|wet|space)\b"#) {
            matched = true
            if chain.contains(where: { $0.effectId == "vocal-verb" }) { bump("vocal-verb", ["mix": -15]) }
            if chain.contains(where: { $0.effectId == "shimmer" }) { bump("shimmer", ["mix": -10]) }
        }
        if has(#"\b(reverb|hall|space|spacious|wet|room|cathedral|ambient)\b"#) {
            matched = true
            bump("vocal-verb", ["mix": 18, "size": 15, "decay": 0.6])
        }
        if has(#"\b(shimmer|ethereal|dreamy|angelic|heavenly)\b"#) {
            matched = true
            bump("shimmer", ["shimmer": 20, "mix": 12])
        }
        if has(#"\b(bright|brighter|air|airy|sparkle|sparkly|crisp|shiny|open)\b"#) {
            matched = true
            bump("eq3-m", ["high": 3, "low": -1])
            bump("exciter", ["amount": 15])
        }
        if has(#"\b(warm|warmer|warmth|body|fuller|full|thick|round|rounder|analog|tape)\b"#) {
            matched = true
            bump("tape-sat", ["warmth": 12, "drive": 8])
            bump("eq3-m", ["low": 2, "high": -1.5])
        }
        if has(#"\b(noise|noisy|hiss|hum|gate|clean\s?up|silence|background)\b"#) {
            matched = true
            bump("noise-gate", ["threshold": -6, "release": -60])
        }
        if has(#"\b(de-?ess\w*|sibilant|sibilance|harsh|harshness|ess|tame)\b"#) {
            matched = true
            bump("de-esser", ["amount": 12, "threshold": -5])
        }
        if has(#"\b(limit|limiter|peaks|clipping)\b"#) {
            matched = true
            bump("clean-limiter", ["drive": 15, "ceiling": -0.5])
        }
        if has(#"\b(loud|louder|punch|punchy|compress\w*|even|level|tight|tighten|glue|consistent)\b"#) {
            matched = true
            bump("studio-comp", ["threshold": -5, "ratio": 1.2, "makeup": 2])
        }
        if has(#"\b(subtle|softer|soft|gentle|less|lighter|light|mild)\b"#) {
            matched = true
            blend = max(0, blend - 20)
        }
        if has(#"\b(more|max|maxed|crank\w*|heavier|stronger|aggressive|pushed|extreme|intense)\b"#) {
            matched = true
            blend = min(100, blend + 20)
        }
        if !matched {
            bump("vocal-verb", ["mix": 6])
            blend = min(100, blend + 5)
        }
    }

    static func generate(_ prompt: String) -> FxPreset {
        let text = prompt.trimmingCharacters(in: .whitespacesAndNewlines)
        let genres: [(String, String)] = [
            (#"\br\s*&\s*b\b|\brnb\b"#, "R&B"), (#"\bhip\s*-?hop\b|\brap\b"#, "Hip-Hop"), (#"\bpop\b"#, "Pop"),
            (#"\brock\b"#, "Rock"), (#"\bphonk\b"#, "Phonk"), (#"\blo-?fi\b"#, "Lo-Fi"), (#"\bjazz\b"#, "Jazz"),
            (#"\bcountry\b"#, "Country"), (#"\bpodcast\b|\bvoice\s*-?over\b|\bspeech\b|\baudiobook\b"#, "Spoken Word"),
            (#"\bwhisper\w*"#, "Whisper"), (#"\bphone\b"#, "Phone"), (#"\bmovie\b|\btrailer\b|\bcinematic\b"#, "Cinematic"),
        ]
        var name = "Custom Preset"
        if let genre = genres.first(where: { text.range(of: $0.0, options: [.regularExpression, .caseInsensitive]) != nil }) {
            name = "\(genre.1) Vocal"
        } else if !text.isEmpty {
            let words = text.split(separator: " ").prefix(3).map { $0.prefix(1).uppercased() + $0.dropFirst() }
            name = String(words.joined(separator: " ").prefix(42))
        }
        var preset = FxPreset.blank(name: name)
        preset.blend = 85
        preset.chain = [FxChainItem.make("noise-gate"), FxChainItem.make("eq3-m"), FxChainItem.make("vocal-verb")]
        preset.refine(text)
        return preset
    }

    // MARK: Sharing

    var shareCode: String {
        guard let data = try? JSONEncoder().encode(self) else { return "" }
        return "bunnify-fx:" + data.base64EncodedString()
    }

    static func fromShareCode(_ code: String) -> FxPreset? {
        let text = code.trimmingCharacters(in: .whitespacesAndNewlines)
        guard text.hasPrefix("bunnify-fx:"), let data = Data(base64Encoded: String(text.dropFirst(11))),
              var preset = try? JSONDecoder().decode(FxPreset.self, from: data) else { return nil }
        preset.id = "fx-\(UUID().uuidString)"
        preset.mine = true
        return preset
    }
}

struct FxLibrary: Codable, Equatable {
    var activePresetId: String
    var presets: [FxPreset]
}
