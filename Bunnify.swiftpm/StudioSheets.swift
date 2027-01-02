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
    struct Choice: Identifiable {
        let title: String
        let about: String
        let symbol: String
        let color: Color
        var soon = false
        var id: String { title }
    }

    let store: StudioStore
    let close: () -> Void
    let recordVoice: () -> Void
    let openSounds: () -> Void
    let importFile: () -> Void

    let tracks: [Choice] = [
        Choice(title: "Voice/Audio", about: "Record with AutoPitch + FX", symbol: "mic.fill", color: Theme.brand),
        Choice(title: "Guitar", about: "Jam with Amps + FX", symbol: "guitars.fill", color: Theme.cyan, soon: true),
        Choice(title: "Bass", about: "Find your signature tone", symbol: "guitars", color: Theme.blue, soon: true),
        Choice(title: "Looper", about: "Easily make complete tracks", symbol: "repeat", color: Theme.amber, soon: true),
        Choice(title: "Virtual Instruments", about: "Record kits, keys and more", symbol: "pianokeys", color: Theme.green, soon: true),
        Choice(title: "Sampler", about: "Turn any sound into an instrument", symbol: "square.grid.3x3.fill", color: Theme.accent, soon: true),
        Choice(title: "Drum Machine", about: "Make beats in seconds", symbol: "circle.grid.2x2.fill", color: Theme.orange, soon: true),
    ]
    let discover: [Choice] = [
        Choice(title: "Sounds", about: "Loops in your project's key", symbol: "waveform", color: Color(hex: "#e94bb5")),
        Choice(title: "Beats", about: "Start with a drum loop", symbol: "music.quarternote.3", color: Theme.blue),
        Choice(title: "Import", about: "Add an audio file", symbol: "square.and.arrow.down", color: Theme.green),
    ]

    var body: some View {
        VStack(spacing: 0) {
            ZStack {
                BunnifyWordmark(size: 26)
                HStack {
                    Spacer()
                    Button(action: close) {
                        Image(systemName: "xmark").font(.title3).foregroundStyle(.white).frame(width: 44, height: 44)
                    }
                    .accessibilityLabel("Close")
                }
            }
            .frame(height: 56)
            ScrollView {
                VStack(alignment: .leading, spacing: 2) {
                    Text("New Track").font(.system(size: 24, weight: .bold)).padding(.bottom, 8)
                    ForEach(tracks) { row($0) }
                    Text("Discover").font(.system(size: 19, weight: .semibold)).padding(.top, 12)
                    ForEach(discover) { row($0) }
                }
                .padding(20)
            }
            .background(Theme.panel)
            .clipShape(UnevenRoundedRectangle(topLeadingRadius: 26, topTrailingRadius: 26))
        }
        .background(Theme.ink)
    }

    private func row(_ choice: Choice) -> some View {
        Button {
            switch choice.title {
            case "Voice/Audio":
                if store.selectedTrack?.kind != "voice" || store.selectedTrack?.regions.isEmpty == false {
                    store.addTrack(name: "", kind: "voice")
                }
                recordVoice()
            case "Sounds", "Beats": openSounds()
            case "Import": importFile()
            default: break
            }
        } label: {
            HStack(spacing: 14) {
                Image(systemName: choice.symbol)
                    .font(.system(size: 20))
                    .frame(width: 44, height: 44)
                    .background(choice.color, in: RoundedRectangle(cornerRadius: 12))
                VStack(alignment: .leading, spacing: 2) {
                    Text(choice.title).font(.system(size: 16, weight: .semibold))
                    Text(choice.about).font(.system(size: 13)).foregroundStyle(Theme.fg2)
                }
                Spacer()
                if choice.soon {
                    Text("Soon")
                        .font(.system(size: 11, weight: .bold))
                        .padding(.horizontal, 8)
                        .padding(.vertical, 3)
                        .background(Theme.panel2, in: Capsule())
                }
            }
            .foregroundStyle(.white)
            .padding(.vertical, 5)
            .opacity(choice.soon ? 0.55 : 1)
        }
        .disabled(choice.soon)
    }
}

struct TrackSheet: View {
    @ObservedObject var store: StudioStore
    let trackID: String
    let close: () -> Void
    var project: [(title: String, icon: String, action: () -> Void)] = []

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
                Section("Project") {
                    ForEach(project, id: \.title) { item in
                        Button(action: item.action) { Label(item.title, systemImage: item.icon) }
                    }
                }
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

/// The AutoPitch screen: a strength dial, sound families and voice styles.
struct AutoPitchSheet: View {
    enum Panel { case none, key, options }

    @ObservedObject var store: StudioStore
    @State var family = "essentials"
    @State var panel: Panel = .none
    @State var dragging = false
    let keys = ["C", "D♭", "D", "E♭", "E", "F", "G♭", "G", "A♭", "A", "B♭", "B"]

    private var settings: AutoPitchSettings { store.selectedTrack?.autopitch ?? AutoPitchSettings() }
    private var amount: Double { settings.enabled && !settings.bypass ? settings.amount : 0 }

    var body: some View {
        VStack(spacing: 12) {
            HStack {
                Button { panel = panel == .key ? .none : .key } label: {
                    Text("\(keys[store.doc.keyRoot % 12]) \(store.doc.scale)")
                        .font(.system(size: 13, weight: .semibold))
                        .lineLimit(1)
                        .padding(.horizontal, 14)
                        .frame(height: 34)
                        .background(panel == .key ? Color.white : Theme.panel2, in: Capsule())
                        .foregroundStyle(panel == .key ? Color.black : Color.white)
                }
                Spacer()
                Text("AutoPitch").font(.system(size: 16, weight: .semibold))
                Spacer()
                Button { panel = panel == .options ? .none : .options } label: {
                    Image(systemName: "slider.horizontal.3")
                        .frame(width: 34, height: 34)
                        .background(panel == .options ? Color.white : Theme.panel2, in: Circle())
                        .foregroundStyle(panel == .options ? Color.black : Color.white)
                }
                .accessibilityLabel("AutoPitch options")
            }
            .padding(.horizontal, 16)

            ScrollView {
                VStack(spacing: 18) {
                    switch panel {
                    case .none: dial
                    case .key: keyPanel
                    case .options: optionsPanel
                    }
                    families
                    presets
                    if let notice = store.notice {
                        Text(notice).font(.footnote).foregroundStyle(Theme.amber)
                    }
                    Text("AutoPitch is applied when you press Play, Export or Publish. The original take is never changed.")
                        .font(.caption2)
                        .foregroundStyle(Theme.fg3)
                        .multilineTextAlignment(.center)
                        .padding(.horizontal, 24)
                }
                .padding(.bottom, 20)
            }
        }
    }

    // MARK: Strength dial

    private var dial: some View {
        VStack(spacing: 8) {
            ZStack {
                Circle()
                    .trim(from: 0, to: 0.75)
                    .stroke(Theme.panel2, style: StrokeStyle(lineWidth: 12, lineCap: .round))
                    .rotationEffect(.degrees(135))
                Circle()
                    .trim(from: 0, to: 0.75 * amount / 100)
                    .stroke(Theme.brand, style: StrokeStyle(lineWidth: 12, lineCap: .round))
                    .rotationEffect(.degrees(135))
                Button {
                    store.checkpoint()
                    change {
                        if amount > 0 { $0.enabled = false } else {
                            $0.enabled = true
                            $0.bypass = false
                            if $0.amount <= 0 { $0.amount = 60 }
                        }
                    }
                } label: {
                    Image(systemName: "tuningfork")
                        .font(.system(size: 38))
                        .foregroundStyle(amount > 0 ? Color.black : Theme.fg2)
                        .frame(width: 92, height: 92)
                        .background(amount > 0 ? Color.white : Theme.panel2, in: Circle())
                }
                .accessibilityLabel("AutoPitch on or off")
            }
            .frame(width: 160, height: 160)
            .padding(8)
            .contentShape(Circle())
            .highPriorityGesture(
                DragGesture(minimumDistance: 6)
                    .onChanged { value in
                        if !dragging {
                            dragging = true
                            store.checkpoint()
                        }
                        // The arc starts bottom left and goes clockwise for three quarters of a turn.
                        var angle = atan2(value.location.y - 88, value.location.x - 88) * 180 / .pi - 135
                        if angle < 0 { angle += 360 }
                        if angle > 315 { angle = 0 }
                        let new = (min(270, angle) / 270 * 100).rounded()
                        change {
                            $0.enabled = new > 0
                            $0.bypass = false
                            $0.amount = Double(new)
                        }
                    }
                    .onEnded { _ in dragging = false }
            )
            Text(dragging ? "\(Int(amount))%" : strength)
                .font(.system(size: 17))
                .foregroundStyle(Theme.fg2)
        }
    }

    private var strength: String {
        if amount <= 0 { return "Off" }
        if amount < 25 { return "Lightest" }
        if amount < 50 { return "Light" }
        if amount < 70 { return "Medium" }
        if amount < 90 { return "Heavy" }
        return "Heaviest"
    }

    // MARK: Families and styles

    private var families: some View {
        ScrollView(.horizontal) {
            HStack(spacing: 6) {
                ForEach(VoiceStyle.categories, id: \.id) { item in
                    Button { family = item.id } label: {
                        Text(item.label)
                            .font(.system(size: 13.5, weight: .semibold))
                            .foregroundStyle(family == item.id ? Color.white : Theme.fg2)
                            .padding(.horizontal, 12)
                            .frame(height: 40)
                            .background(family == item.id ? Theme.panel2 : Color.clear,
                                        in: RoundedRectangle(cornerRadius: 7))
                    }
                }
            }
            .padding(.horizontal, 24)
        }
        .scrollIndicators(.hidden)
    }

    private var presets: some View {
        ScrollView(.horizontal) {
            HStack(alignment: .top, spacing: 14) {
                ForEach(VoiceStyle.all.filter { $0.category == family }) { style in
                    let chosen = settings.enabled && settings.style == style.id
                    Button {
                        store.checkpoint()
                        change { $0.apply(style) }
                    } label: {
                        VStack(spacing: 8) {
                            Image(systemName: "waveform")
                                .font(.system(size: 22))
                                .foregroundStyle(chosen ? Color.black : Theme.fg2)
                                .frame(width: 52, height: 52)
                                .background(chosen ? Color.white : Theme.panel2, in: Circle())
                            Text(style.label)
                                .font(.system(size: 12))
                                .foregroundStyle(chosen ? Color.white : Theme.fg2)
                                .multilineTextAlignment(.center)
                                .lineLimit(2)
                        }
                        .frame(width: 66)
                    }
                }
            }
            .padding(.horizontal, 24)
        }
        .scrollIndicators(.hidden)
    }

    // MARK: Key and options

    private var keyPanel: some View {
        VStack(spacing: 10) {
            LazyVGrid(columns: Array(repeating: GridItem(.flexible()), count: 6), spacing: 8) {
                ForEach(0..<12, id: \.self) { i in
                    Button { store.edit { $0.keyRoot = i } } label: {
                        Text(keys[i])
                            .font(.system(size: 15, weight: .semibold))
                            .frame(maxWidth: .infinity, minHeight: 38)
                            .foregroundStyle(store.doc.keyRoot == i ? Color.black : Color.white)
                            .background(store.doc.keyRoot == i ? Color.white : Theme.panel2,
                                        in: RoundedRectangle(cornerRadius: 8))
                    }
                }
            }
            Picker("Scale", selection: Binding(get: { store.doc.pitchScale },
                                               set: { new in store.edit { $0.scale = new.rawValue } })) {
                ForEach(PitchScale.allCases, id: \.self) { Text($0.rawValue).tag($0) }
            }
            Button("Detect key from my recording") { Task { await store.detectKey() } }
                .disabled(store.busy != nil)
        }
        .padding(14)
        .background(Theme.panel2.opacity(0.5), in: RoundedRectangle(cornerRadius: 12))
        .padding(.horizontal, 12)
    }

    private var optionsPanel: some View {
        VStack(spacing: 10) {
            slider("Speed", \.speed, 0...100) { "\(Int($0))" }
            slider("Humanize", \.humanize, 0...100) { "\(Int($0))" }
            slider("Tuning", \.tuningHz, 415...466) { "\(Int($0)) Hz" }
            slider("Input", \.inputGainDb, -24...24) { String(format: "%+.0f dB", $0) }
            slider("Output", \.outputGainDb, -24...24) { String(format: "%+.0f dB", $0) }
            slider("Dry / Wet", \.dryWet, 0...100) { "\(Int($0))%" }
            Toggle("Keep formants", isOn: binding(\.formantPreserved))
            Toggle("Bypass", isOn: binding(\.bypass))
            HStack {
                Text("Voice range")
                Picker("Voice range", selection: binding(\.vocalRange)) {
                    Text("Low").tag("low")
                    Text("Mid").tag("mid")
                    Text("High").tag("high")
                }
                .pickerStyle(.segmented)
            }
        }
        .padding(14)
        .background(Theme.panel2.opacity(0.5), in: RoundedRectangle(cornerRadius: 12))
        .padding(.horizontal, 12)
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

/// "Save or publish" menu of the studio header.
struct ShareSheet: View {
    @ObservedObject var store: StudioStore
    let publish: () -> Void

    var body: some View {
        Form {
            Section {
                Button { Task { await store.save() } } label: { Label("Save", systemImage: "square.and.arrow.down") }
                Button(action: publish) { Label("Publish", systemImage: "globe") }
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
