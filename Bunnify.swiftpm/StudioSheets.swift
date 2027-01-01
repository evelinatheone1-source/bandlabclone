import SwiftUI

/// Plain functions (not tied to a view), used as slider labels.
private func panText(_ value: Double) -> String {
    if abs(value) < 1 { return "C" }
    let amount: Int = Int(abs(value))
    return value < 0 ? "L \(amount)" : "R \(amount)"
}

private func volumeText(_ value: Double) -> String {
    String(format: "%+.1f dB", value)
}

/// A labelled slider that creates one undo step per drag.
struct ValueSlider: View {
    @ObservedObject var store: StudioStore
    let label: String
    let value: Binding<Double>
    let range: ClosedRange<Double>
    let text: (Double) -> String

    var body: some View {
        VStack(alignment: .leading) {
            HStack {
                Text(label)
                Spacer()
                Text(text(value.wrappedValue)).foregroundStyle(Theme.fg2).monospacedDigit()
            }
            Slider(value: value, in: range) { editing in
                if editing { store.checkpoint() }
            }
        }
    }
}

struct NewTrackSheet: View {
    let store: StudioStore
    let close: () -> Void
    let importFile: () -> Void

    let choices: [(title: String, about: String, symbol: String, color: Color)] = [
        ("Voice/Audio", "Record with AutoPitch + FX", "mic.fill", Theme.brand),
        ("Guitar", "Record your guitar", "guitars.fill", Theme.cyan),
        ("Bass", "Record your bass", "waveform", Theme.blue),
        ("Looper", "An empty audio track", "repeat", Theme.amber),
        ("Virtual Instruments", "An empty audio track", "pianokeys", Theme.green),
        ("Sampler", "An empty audio track", "square.grid.3x3.fill", Theme.accent),
        ("Drum Machine", "An empty audio track", "circle.grid.2x2.fill", Theme.orange),
    ]

    var body: some View {
        NavigationStack {
            List {
                ForEach(choices, id: \.title) { choice in
                    Button {
                        let voice = choice.title == "Voice/Audio"
                        store.addTrack(name: voice ? "" : choice.title, kind: voice ? "voice" : "audio")
                        close()
                    } label: {
                        HStack(spacing: 14) {
                            Image(systemName: choice.symbol)
                                .frame(width: 40, height: 40)
                                .background(choice.color, in: Circle())
                            VStack(alignment: .leading) {
                                Text(choice.title).bold()
                                Text(choice.about).font(.caption).foregroundStyle(Theme.fg2)
                            }
                        }
                        .foregroundStyle(.white)
                    }
                }
                Button("Import audio file", action: importFile)
            }
            .navigationTitle("New Track")
        }
    }
}

struct TrackSheet: View {
    @ObservedObject var store: StudioStore
    let trackID: String
    let close: () -> Void

    var body: some View {
        if let track = store.doc.tracks.first(where: { $0.id == trackID }) {
            Form {
                TextField("Track name", text: Binding(
                    get: { track.name },
                    set: { new in change { $0.name = new } }))
                ValueSlider(store: store, label: "Volume", value: binding(\.volumeDb), range: -60...6) {
                    $0 <= -59.9 ? "-∞ dB" : String(format: "%+.1f dB", $0)
                }
                ValueSlider(store: store, label: "Pan", value: binding(\.pan), range: -100...100, text: panText)
                ValueSlider(store: store, label: "Reverb", value: binding(\.reverb), range: 0...100) {
                    "\(Int($0))%"
                }
                Toggle("Mute", isOn: toggle(\.muted))
                Toggle("Solo", isOn: toggle(\.solo))
                Button("Duplicate track") { store.duplicateTrack(trackID); close() }
                Button("Delete track", role: .destructive) { close(); store.deleteTrack(trackID) }
            }
        }
    }

    private func change(_ update: (inout StudioTrack) -> Void) {
        store.mutate { doc in
            if let i = doc.tracks.firstIndex(where: { $0.id == trackID }) { update(&doc.tracks[i]) }
        }
    }

    private func binding(_ key: WritableKeyPath<StudioTrack, Double>) -> Binding<Double> {
        Binding(get: { store.doc.tracks.first { $0.id == trackID }?[keyPath: key] ?? 0 },
                set: { new in change { $0[keyPath: key] = new } })
    }

    private func toggle(_ key: WritableKeyPath<StudioTrack, Bool>) -> Binding<Bool> {
        Binding(get: { store.doc.tracks.first { $0.id == trackID }?[keyPath: key] ?? false },
                set: { new in store.checkpoint(); change { $0[keyPath: key] = new } })
    }
}

struct AutoPitchSheet: View {
    @ObservedObject var store: StudioStore
    @State var family = "essentials"
    let keys = ["C", "D♭", "D", "E♭", "E", "F", "G♭", "G", "A♭", "A", "B♭", "B"]

    private var settings: AutoPitchSettings { store.selectedTrack?.autopitch ?? AutoPitchSettings() }

    private func styleButton(_ style: VoiceStyle) -> some View {
        let chosen: Bool = settings.enabled && settings.style == style.id
        return Button {
            store.checkpoint()
            change { $0.apply(style) }
        } label: {
            Text(style.label)
                .font(.footnote.bold())
                .lineLimit(1)
                .frame(maxWidth: .infinity, minHeight: 36)
        }
        .buttonStyle(.borderedProminent)
        .tint(chosen ? Theme.brand : Theme.panel2)
    }

    var body: some View {
        Form {
            Toggle("AutoPitch", isOn: binding(\.enabled))
            Toggle("Bypass", isOn: binding(\.bypass))
            Section("Voice style") {
                Picker("Family", selection: $family) {
                    ForEach(VoiceStyle.categories, id: \.id) { Text($0.label).tag($0.id) }
                }
                .pickerStyle(.segmented)
                LazyVGrid(columns: [GridItem(.adaptive(minimum: 100))], spacing: 8) {
                    ForEach(VoiceStyle.all.filter { $0.category == family }) { style in styleButton(style) }
                }
            }
            Section("Key") {
                Picker("Key", selection: Binding(get: { store.doc.keyRoot },
                                                 set: { new in store.edit { $0.keyRoot = new } })) {
                    ForEach(0..<12, id: \.self) { Text(keys[$0]).tag($0) }
                }
                Picker("Scale", selection: Binding(get: { store.doc.pitchScale },
                                                   set: { new in store.edit { $0.scale = new.rawValue } })) {
                    ForEach(PitchScale.allCases, id: \.self) { Text($0.rawValue).tag($0) }
                }
                Button("Detect key from my recording") { Task { await store.detectKey() } }
                    .disabled(store.busy != nil)
                if let notice = store.notice { Text(notice).font(.footnote).foregroundStyle(Theme.amber) }
            }
            Section("Sound") {
                slider("Amount", \.amount, 0...100) { "\(Int($0))" }
                slider("Speed", \.speed, 0...100) { "\(Int($0))" }
                slider("Humanize", \.humanize, 0...100) { "\(Int($0))" }
                slider("Tuning", \.tuningHz, 415...466) { "\(Int($0)) Hz" }
                slider("Input", \.inputGainDb, -24...24) { String(format: "%+.0f dB", $0) }
                slider("Output", \.outputGainDb, -24...24) { String(format: "%+.0f dB", $0) }
                slider("Dry / Wet", \.dryWet, 0...100) { "\(Int($0))%" }
                Toggle("Keep voice character (formants)", isOn: binding(\.formantPreserved))
                Picker("Voice range", selection: binding(\.vocalRange)) {
                    Text("Low").tag("low")
                    Text("Mid").tag("mid")
                    Text("High").tag("high")
                }
            }
            Text("AutoPitch is applied when you press Play, Export or Publish. The original take is never changed.")
                .font(.footnote).foregroundStyle(Theme.fg2)
        }
    }

    private func change(_ update: (inout AutoPitchSettings) -> Void) {
        store.mutate { doc in
            if let i = doc.tracks.firstIndex(where: { $0.id == doc.selectedTrackId }) {
                update(&doc.tracks[i].autopitch)
            }
        }
    }

    private func binding<T>(_ key: WritableKeyPath<AutoPitchSettings, T>) -> Binding<T> {
        Binding(get: { settings[keyPath: key] }, set: { new in change { $0[keyPath: key] = new } })
    }

    private func slider(_ label: String, _ key: WritableKeyPath<AutoPitchSettings, Double>,
                        _ range: ClosedRange<Double>, _ text: @escaping (Double) -> String) -> some View {
        ValueSlider(store: store, label: label, value: binding(key), range: range, text: text)
    }
}

struct ProjectSheet: View {
    @ObservedObject var store: StudioStore

    var body: some View {
        Form {
            mainSection
            cycleSection
        }
    }

    private var nameBinding: Binding<String> {
        Binding(get: { store.doc.name }, set: { new in store.mutate { $0.name = new } })
    }
    private var volumeBinding: Binding<Double> {
        Binding(get: { store.doc.masterVolumeDb }, set: { new in store.mutate { $0.masterVolumeDb = new } })
    }
    private var tempoBinding: Binding<Double> {
        Binding(get: { store.doc.bpm }, set: { new in store.setTempo(new) })
    }
    private var zoomBinding: Binding<Double> {
        Binding(get: { store.doc.pxPerBeat }, set: { new in store.mutate { $0.pxPerBeat = new } })
    }
    private var snapBinding: Binding<Bool> {
        Binding(get: { store.doc.snap }, set: { new in store.mutate { $0.snap = new } })
    }
    private var cycleBinding: Binding<Bool> {
        Binding(get: { store.doc.cycle }, set: { new in store.mutate { $0.cycle = new } })
    }
    private var fromBinding: Binding<Int> {
        Binding(get: { Int(store.doc.cycleStart / 4) }, set: { new in setStart(new) })
    }
    private var toBinding: Binding<Int> {
        Binding(get: { Int(store.doc.cycleEnd / 4) }, set: { new in setEnd(new) })
    }

    private func setStart(_ bar: Int) {
        let start: Double = Double(bar * 4)
        store.mutate { project in
            project.cycleStart = start
            project.cycleEnd = max(project.cycleEnd, start + 4)
        }
    }

    private func setEnd(_ bar: Int) {
        let end: Double = Double(bar * 4)
        store.mutate { project in
            project.cycleEnd = max(end, project.cycleStart + 4)
        }
    }

    private var mainSection: some View {
        Section {
            TextField("Project name", text: nameBinding)
            ValueSlider(store: store, label: "Master volume", value: volumeBinding,
                        range: -60...6, text: volumeText)
            Stepper("Tempo: \(Int(store.doc.bpm)) BPM", value: tempoBinding, in: 40...240)
            Picker("Zoom", selection: zoomBinding) {
                Text("Far").tag(9.6)
                Text("Normal").tag(19.195)
                Text("Close").tag(48.0)
            }
            Toggle("Snap to beats", isOn: snapBinding)
        }
    }

    private var cycleSection: some View {
        Section("Cycle (loop)") {
            Toggle("Repeat a part", isOn: cycleBinding)
            Stepper("From bar \(Int(store.doc.cycleStart / 4) + 1)", value: fromBinding, in: 0...63)
            Stepper("To bar \(Int(store.doc.cycleEnd / 4))", value: toBinding, in: 1...64)
        }
    }
}

struct RegionSheet: View {
    @ObservedObject var store: StudioStore
    let trackID: String
    let regionID: String
    let close: () -> Void

    private var region: StudioRegion? {
        store.doc.tracks.first { $0.id == trackID }?.regions.first { $0.id == regionID }
    }

    var body: some View {
        if let region {
            Form {
                TextField("Clip name", text: Binding(get: { region.name },
                                                     set: { new in change { $0.name = new } }))
                ValueSlider(store: store, label: "Starts at beat",
                            value: Binding(get: { region.start }, set: { new in change { $0.start = new } }),
                            range: 0...256) { String(format: "%.1f", $0 + 1) }
                Button("Cut the end here (at the playhead)") {
                    store.checkpoint()
                    let end: Double = store.doc.playhead
                    change { $0.length = end - $0.start }
                }
                .disabled(store.doc.playhead <= region.start + 0.25
                          || store.doc.playhead >= region.start + region.length)
                Button("Delete clip", role: .destructive) {
                    store.stop()
                    store.edit { doc in
                        if let t = doc.tracks.firstIndex(where: { $0.id == trackID }) {
                            doc.tracks[t].regions.removeAll { $0.id == regionID }
                        }
                    }
                    close()
                }
            }
        }
    }

    private func change(_ update: (inout StudioRegion) -> Void) {
        store.mutate { doc in
            guard let t = doc.tracks.firstIndex(where: { $0.id == trackID }),
                  let r = doc.tracks[t].regions.firstIndex(where: { $0.id == regionID }) else { return }
            update(&doc.tracks[t].regions[r])
        }
    }
}

struct PublishSheet: View {
    @ObservedObject var store: StudioStore
    @State var title = ""

    var body: some View {
        Form {
            Section("Publish to your profile") {
                TextField("Track title", text: $title)
                Button("Publish") { Task { await store.publish(title: title) } }
                    .disabled(store.busy != nil || store.userID == nil)
                if store.userID == nil { Text("Log in to publish.").font(.footnote) }
            }
            Section("Save as a file") {
                Button("Create audio file (WAV)") { Task { await store.export() } }
                    .disabled(store.busy != nil)
                if let url = store.exportedFile {
                    ShareLink("Share or save the file", item: url)
                }
            }
            if let busy = store.busy { HStack { ProgressView(); Text(busy) } }
            if let notice = store.notice { Text(notice).foregroundStyle(Theme.amber) }
        }
        .onAppear { title = store.doc.name }
    }
}

struct MasteringSheet: View {
    @ObservedObject var store: StudioStore

    private var amount: Binding<Double> {
        Binding(get: { store.doc.masteringAmount }, set: { new in store.mutate { $0.masteringAmount = new } })
    }
    private var volume: Binding<Double> {
        Binding(get: { store.doc.masterVolumeDb }, set: { new in store.mutate { $0.masterVolumeDb = new } })
    }

    var body: some View {
        NavigationStack {
            Form {
                Section("Preset") {
                    ForEach(MasteringPreset.all) { preset in row(preset) }
                }
                Section {
                    ValueSlider(store: store, label: "Intensity", value: amount, range: 0...100) { "\(Int($0))%" }
                    ValueSlider(store: store, label: "Master volume", value: volume, range: -60...6, text: volumeText)
                } footer: {
                    Text("Press play after closing to hear it. It is also applied when you export or publish.")
                }
            }
            .navigationTitle("Mastering")
        }
    }

    private func row(_ preset: MasteringPreset) -> some View {
        Button {
            store.edit { $0.mastering = preset.id }
        } label: {
            HStack {
                Text(preset.name).foregroundStyle(.white)
                Spacer()
                if store.doc.mastering == preset.id {
                    Image(systemName: "checkmark").foregroundStyle(Theme.brand)
                }
            }
        }
    }
}
