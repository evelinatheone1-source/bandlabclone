import SwiftUI
import UIKit

/// Finds a bundled picture, whether it sits in the app itself or in the package's resource bundle.
enum AppImages {
    static func find(_ name: String, _ type: String = "jpg") -> URL? {
        if let url = Bundle.main.url(forResource: name, withExtension: type) { return url }
        for inner in Bundle.main.urls(forResourcesWithExtension: "bundle", subdirectory: nil) ?? [] {
            if let url = Bundle(url: inner)?.url(forResource: name, withExtension: type) { return url }
        }
        return nil
    }
}

struct PresetCover: View {
    let path: String

    var body: some View {
        let name = ((path as NSString).lastPathComponent as NSString).deletingPathExtension
        let image = AppImages.find(name).flatMap { UIImage(contentsOfFile: $0.path) }
        return Group {
            if let image {
                Image(uiImage: image).resizable().scaledToFill()
            } else {
                Theme.panel2
            }
        }
        .frame(width: 48, height: 48)
        .clipShape(RoundedRectangle(cornerRadius: 8))
    }
}

/// The +FX preset shelf for the selected track.
struct FxSheet: View {
    @ObservedObject var store: StudioStore
    @State var tab = "recommended"
    @State var prompt = ""
    @State var code = ""

    private let tabs: [(id: String, label: String)] = [
        ("favorites", "Favorites"), ("mine", "Mine"), ("new", "New"),
        ("recommended", "For you"), ("trending", "Trending"),
    ]

    private var shown: [FxPreset] {
        store.fxLibrary.presets.filter { preset in
            switch tab {
            case "favorites": return preset.favorite
            case "mine": return preset.mine
            case "new": return preset.isNew
            default: return preset.tabs.contains(tab)
            }
        }
    }

    var body: some View {
        NavigationStack {
            List {
                Section {
                    Picker("Tab", selection: $tab) {
                        ForEach(tabs, id: \.id) { item in Text(item.label).tag(item.id) }
                    }
                    .pickerStyle(.segmented)
                    Button("No effects on this track") { store.choosePreset(nil) }
                }
                Section {
                    ForEach(shown) { preset in row(preset) }
                }
                Section("Make your own") {
                    TextField("Describe a sound: warm, more reverb...", text: $prompt)
                    Button("Create from description") {
                        store.addPreset(FxPreset.generate(prompt))
                        prompt = ""
                        tab = "mine"
                    }
                    Button("Empty preset") {
                        store.addPreset(FxPreset.blank())
                        tab = "mine"
                    }
                    TextField("Paste a shared preset code", text: $code)
                    Button("Import code") {
                        if let preset = FxPreset.fromShareCode(code) {
                            store.addPreset(preset)
                            code = ""
                            tab = "mine"
                        } else {
                            store.notice = "That is not a preset code."
                        }
                    }
                }
            }
            .navigationTitle("FX Presets")
        }
    }

    private func row(_ preset: FxPreset) -> some View {
        HStack(spacing: 12) {
            PresetCover(path: preset.cover)
            VStack(alignment: .leading) {
                Text(preset.name).bold()
                Text(preset.author).font(.caption).foregroundStyle(Theme.fg2)
            }
            Spacer()
            if store.selectedTrack?.fxPresetId == preset.id {
                Image(systemName: "checkmark.circle.fill").foregroundStyle(Theme.brand)
            }
            Button {
                store.changePreset(preset.id) { $0.favorite.toggle() }
            } label: {
                Image(systemName: preset.favorite ? "star.fill" : "star")
            }
            .buttonStyle(.borderless)
            NavigationLink { FxPresetEditor(store: store, presetID: preset.id) } label: { EmptyView() }
                .frame(width: 20)
        }
        .contentShape(Rectangle())
        .onTapGesture { store.choosePreset(preset.id) }
    }
}

struct FxPresetEditor: View {
    @ObservedObject var store: StudioStore
    let presetID: String
    @State var prompt = ""
    @Environment(\.dismiss) private var dismiss

    private var preset: FxPreset? { store.fxLibrary.presets.first { $0.id == presetID } }

    var body: some View {
        if let preset {
            Form {
                Section {
                    TextField("Name", text: Binding(
                        get: { preset.name },
                        set: { new in store.changePreset(presetID, undoable: false) { $0.name = new } }))
                    slider("Blend", value: preset.blend, range: 0...100, text: { "\(Int($0))%" }) { new in
                        store.changePreset(presetID, undoable: false) { $0.blend = new.rounded() }
                    }
                    Button("Use on this track") { store.choosePreset(presetID) }
                }
                ForEach(preset.chain) { item in
                    if let definition = item.definition { effect(item, definition) }
                }
                Section {
                    Menu("Add effect") {
                        ForEach(FxCatalog.effects) { definition in
                            Button("\(definition.name) (\(definition.type))") {
                                store.changePreset(presetID) { $0.chain.append(FxChainItem.make(definition.id)) }
                            }
                        }
                    }
                    TextField("Refine: brighter, less reverb...", text: $prompt)
                    Button("Apply description") {
                        let text = prompt
                        store.changePreset(presetID) { $0.refine(text) }
                        prompt = ""
                    }
                    ShareLink("Share preset code", item: preset.shareCode)
                    Button("Duplicate") { store.duplicatePreset(presetID) }
                    Button("Delete preset", role: .destructive) {
                        store.deletePreset(presetID)
                        dismiss()
                    }
                }
            }
            .navigationTitle(preset.name)
        }
    }

    private func effect(_ item: FxChainItem, _ definition: FxEffectDef) -> some View {
        Section {
            Toggle(definition.name, isOn: Binding(
                get: { item.enabled },
                set: { new in change(item.id) { $0.enabled = new } }))
            if item.enabled {
                ForEach(definition.params, id: \.key) { param in
                    let value = item.params[param.key] ?? param.initial
                    slider(param.label, value: value, range: param.min...param.max, text: param.text) { new in
                        change(item.id, undoable: false) { $0.params[param.key] = param.snap(new) }
                    }
                }
            }
            Button("Remove", role: .destructive) {
                store.changePreset(presetID) { $0.chain.removeAll { $0.id == item.id } }
            }
        } footer: {
            Text(definition.about)
        }
    }

    private func change(_ itemID: String, undoable: Bool = true, _ update: @escaping (inout FxChainItem) -> Void) {
        store.changePreset(presetID, undoable: undoable) { preset in
            if let i = preset.chain.firstIndex(where: { $0.id == itemID }) { update(&preset.chain[i]) }
        }
    }

    private func slider(_ label: String, value: Double, range: ClosedRange<Double>,
                        text: (Double) -> String, set: @escaping (Double) -> Void) -> some View {
        VStack(alignment: .leading) {
            HStack {
                Text(label)
                Spacer()
                Text(text(value)).foregroundStyle(Theme.fg2).monospacedDigit()
            }
            Slider(value: Binding(get: { value }, set: set), in: range) { editing in
                if editing { store.checkpoint() }
            }
        }
    }
}
