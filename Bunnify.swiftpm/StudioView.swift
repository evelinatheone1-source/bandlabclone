import SwiftUI
import Combine
import AVFoundation
import UniformTypeIdentifiers

enum StudioSheet: Identifiable {
    case newTrack, autoPitch, project, share, publish, loops, lyrics, mastering, history, fx
    case track(String)
    case region(String, String)

    var id: String {
        switch self {
        case .newTrack: return "new"
        case .autoPitch: return "autopitch"
        case .project: return "project"
        case .share: return "share"
        case .publish: return "publish"
        case .loops: return "loops"
        case .lyrics: return "lyrics"
        case .mastering: return "mastering"
        case .history: return "history"
        case .fx: return "fx"
        case .track(let id): return "track-" + id
        case .region(_, let id): return "region-" + id
        }
    }
}

private enum StudioMode: String, CaseIterable { case audio = "Audio", edit = "Edit", master = "Master" }

struct StudioView: View {
    @StateObject private var store: StudioStore
    @Environment(\.phoneDismiss) private var dismiss
    @Environment(\.scenePhase) private var scenePhase
    @State private var sheet: StudioSheet? = nil
    @State private var mode: StudioMode = .audio
    @State private var importing = false
    @State private var showBars = false
    @State private var showAutomation = false
    @State private var dragStart: Double? = nil
    @State private var recordingView = false
    @State private var selectedClip: (track: String, region: String)? = nil
    @State private var booted = false
    @State private var bootProgress = 0.1
    @State private var scrubStart: Double? = nil

    private let rowHeight: CGFloat = 72

    init(userID: String?) {
        _store = StateObject(wrappedValue: StudioStore(userID: userID))
    }

    var body: some View {
        VStack(spacing: 0) {
            header
            ZStack {
                GeometryReader { geo in
                    timelineArea(width: geo.size.width)
                }
                if recordingView {
                    RecordingView(store: store, close: { recordingView = false })
                        .transition(.move(edge: .bottom).combined(with: .opacity))
                }
            }
            .animation(.easeOut(duration: 0.3), value: recordingView)
            if let clip = selectedClip, store.region(clip.track, clip.region) != nil, !recordingView {
                ClipActionBar(store: store, trackID: clip.track, regionID: clip.region,
                              details: { sheet = .region(clip.track, clip.region) },
                              close: { selectedClip = nil })
                    .id(clip.region)
            }
            footer
        }
        .background(Theme.ink.ignoresSafeArea())
        .overlay(alignment: .bottom) { toast }
        .overlay {
            if !booted {
                StudioBootScreen(label: bootProgress < 1 ? "Loading studio…" : "Ready", progress: bootProgress)
                    .transition(.opacity)
            }
        }
        .task { await store.load() }
        .task { await boot() }
        .onDisappear { store.stop(); store.stopMonitoring(); store.persist() }
        .onChange(of: scenePhase) { _, phase in
            if phase == .background { store.stop(); store.stopMonitoring(); store.persist() }
        }
        .onReceive(NotificationCenter.default.publisher(for: AVAudioSession.interruptionNotification)
            .receive(on: DispatchQueue.main)) { _ in store.stop() }
        .onReceive(NotificationCenter.default.publisher(for: AVAudioSession.routeChangeNotification)
            .receive(on: DispatchQueue.main)) { _ in store.routeChanged() }
        .phoneSheet(item: $sheet, fraction: { fraction($0) },
                    onDismiss: { mode = .audio; store.refreshPlayback() }) { item in
            sheetView(item)
        }
        .fileImporter(isPresented: $importing, allowedContentTypes: [.audio]) { result in
            if case .success(let url) = result { store.importAudio(url) }
        }
    }

    /// Shows the running bunny while the project opens, then the New Track sheet on an empty project.
    private func boot() async {
        if booted { return }
        for step in [0.35, 0.7, 1.0] {
            try? await Task.sleep(nanoseconds: 550_000_000)
            bootProgress = step
        }
        try? await Task.sleep(nanoseconds: 250_000_000)
        withAnimation(.easeOut(duration: 0.4)) { booted = true }
        if store.doc.tracks.allSatisfy({ $0.regions.isEmpty }) && sheet == nil { sheet = .newTrack }
    }

    // MARK: Header

    private var header: some View {
        VStack(spacing: 6) {
            Circle()
                .fill(Color(hex: "#ff8d28"))
                .frame(width: 7, height: 7)
                .opacity(store.isRecording || store.monitoring ? 1 : 0)
                .offset(x: 21)
            ZStack {
                HStack {
                    Button { store.stop(); dismiss() } label: { icon("chevron.left") }
                        .accessibilityLabel("Close studio")
                    Spacer()
                    Button { sheet = .share } label: { icon("icloud.and.arrow.up") }
                        .accessibilityLabel("Save or publish")
                        .disabled(store.isRecording)
                }
                HStack(spacing: 4) {
                    modeButton(.audio, "waveform")
                    modeButton(.edit, "slider.horizontal.below.rectangle")
                    modeButton(.master, "dial.medium")
                }
                .padding(2)
                .background(Theme.panel2, in: Capsule())
            }
            .padding(.horizontal, 6)
        }
        .padding(.bottom, 8)
    }

    private func modeButton(_ item: StudioMode, _ symbol: String) -> some View {
        Button {
            mode = item
            switch item {
            case .audio: sheet = nil
            case .edit: if let id = store.selectedTrack?.id { sheet = .track(id) }
            case .master: sheet = .mastering
            }
        } label: {
            Image(systemName: symbol)
                .font(.system(size: 15, weight: .semibold))
                .foregroundStyle(mode == item ? Theme.panel2 : Color.white)
                .frame(width: 53, height: 32)
                .background(mode == item ? Color.white : Color.clear, in: Capsule())
        }
        .accessibilityLabel(item.rawValue)
    }

    private func icon(_ name: String, color: Color = .white) -> some View {
        Image(systemName: name)
            .font(.system(size: 19))
            .foregroundStyle(color)
            .frame(width: 44, height: 44)
            .contentShape(Rectangle())
    }

    // MARK: Timeline

    /// The playhead stays in place and the song scrolls under it.
    private func timelineArea(width: CGFloat) -> some View {
        let anchor = (width / 2).rounded()
        let px = CGFloat(19.95 * store.doc.pxPerBeat / 19.195)
        let playX = CGFloat(store.doc.playhead) * px
        let offset = playX - anchor
        // Track headers fill the space left of the song start and shrink to the mic column.
        let rail = max(56, anchor - playX)

        return VStack(spacing: 0) {
            ZStack(alignment: .leading) {
                ruler(px: px, offset: offset)
                HStack(spacing: 0) {
                    Button { showBars.toggle() } label: {
                        Text(timeText)
                            .font(.system(size: 12, weight: .medium).monospacedDigit())
                            .foregroundStyle(.white)
                            .frame(width: 60, height: 24)
                    }
                    Button { showAutomation.toggle() } label: {
                        Image(systemName: "point.topleft.down.curvedto.point.bottomright.up")
                            .font(.system(size: 12))
                            .foregroundStyle(showAutomation ? Theme.amber : Theme.fg2)
                            .frame(width: 28, height: 24)
                    }
                    .accessibilityLabel("Show or hide automation")
                    Button { store.mutate { $0.snap.toggle() } } label: {
                        Image(systemName: "dot.squareshape.split.2x2")
                            .font(.system(size: 12))
                            .foregroundStyle(store.doc.snap ? Color.white : Theme.fg3)
                            .frame(width: 28, height: 24)
                    }
                    .accessibilityLabel("Snap to grid")
                }
                .background(Theme.ink)
            }
            .frame(height: 24)

            ScrollView {
                VStack(spacing: 1) {
                    ForEach(store.doc.tracks) { track in
                        ZStack(alignment: .leading) {
                            (track.id == store.doc.selectedTrackId ? Theme.brand.opacity(0.12) : Theme.panel)
                            lane(track, width: width, px: px, offset: offset)
                            trackHeader(track, width: rail)
                        }
                        .frame(width: width, height: rowHeight)
                    }
                    HStack {
                        Button { sheet = .newTrack } label: {
                            Label(rail > 120 ? "Add Track" : "", systemImage: "plus")
                                .font(.system(size: 14, weight: .semibold))
                                .frame(width: rail - 8, height: 44)
                                .background(Theme.panel2, in: RoundedRectangle(cornerRadius: 9))
                        }
                        .foregroundStyle(.white)
                        .accessibilityLabel("Add track")
                        Spacer()
                    }
                    .padding(4)
                }
            }
        }
        .overlay(alignment: .topLeading) {
            Rectangle()
                .fill(.white)
                .frame(width: 1)
                .padding(.top, 14)
                .offset(x: anchor)
                .allowsHitTesting(false)
        }
        // Drag sideways anywhere to move through the song.
        .simultaneousGesture(
            DragGesture(minimumDistance: 14)
                .onChanged { value in
                    if store.isRecording || dragStart != nil { return }
                    if scrubStart == nil {
                        if abs(value.translation.width) < abs(value.translation.height) { return }
                        scrubStart = store.doc.playhead
                    }
                    store.seek(to: (scrubStart ?? 0) - Double(value.translation.width / px))
                }
                .onEnded { _ in scrubStart = nil }
        )
    }

    private var timeText: String {
        let beats = store.doc.playhead
        if showBars {
            let bar: Int = Int(beats / 4) + 1
            let beat: Int = Int(beats.truncatingRemainder(dividingBy: 4)) + 1
            let ticks: Int = Int(beats.truncatingRemainder(dividingBy: 1) * 100)
            return String(format: "%d.%d.%02d", bar, beat, ticks)
        }
        let seconds = beats / store.beatsPerSecond
        let minutes: Int = Int(seconds) / 60
        let rest: Int = Int(seconds) % 60
        let tenths: Int = Int(seconds * 10) % 10
        return String(format: "%02d:%02d.%d", minutes, rest, tenths)
    }

    private func ruler(px: CGFloat, offset: CGFloat) -> some View {
        let doc = store.doc
        return Canvas { context, size in
            if doc.cycle {
                let rect = CGRect(x: CGFloat(doc.cycleStart) * px - offset, y: 0,
                                  width: CGFloat(doc.cycleEnd - doc.cycleStart) * px, height: size.height)
                context.fill(Path(rect), with: .color(Theme.brand.opacity(0.3)))
            }
            var beat = max(0, Int(offset / px))
            while CGFloat(beat) * px - offset < size.width {
                let x = CGFloat(beat) * px - offset
                let isBar = beat % 4 == 0
                context.fill(Path(CGRect(x: x, y: isBar ? 0 : size.height - 6, width: 1,
                                         height: isBar ? size.height : 6)), with: .color(Theme.fg3))
                if isBar {
                    context.draw(Text("\(beat / 4 + 1)").font(.system(size: 10)).foregroundColor(Theme.fg2),
                                 at: CGPoint(x: x + 4, y: 2), anchor: .topLeading)
                }
                beat += 1
            }
        }
        .contentShape(Rectangle())
        .onTapGesture { location in store.seek(to: Double((location.x + offset) / px)) }
    }

    private func title(_ track: StudioTrack) -> String {
        if !track.name.isEmpty { return track.name }
        if track.kind == "voice" { return "Voice/Audio" }
        let index = store.doc.tracks.firstIndex { $0.id == track.id } ?? 0
        return "Track \(index + 1)"
    }

    private func color(_ track: StudioTrack) -> Color {
        Color(hex: track.color ?? StudioTrack.colors[1])
    }

    private func trackHeader(_ track: StudioTrack, width: CGFloat) -> some View {
        let selected = track.id == store.doc.selectedTrackId
        let expanded = width > 130
        return HStack(spacing: 8) {
            Button { tapTrack(track) } label: {
                Image(systemName: track.kind == "voice" ? "mic.fill" : "waveform")
                    .foregroundStyle(selected ? color(track) : Theme.fg2)
                    .frame(width: 40, height: rowHeight - 12)
                    .background(Theme.panel2, in: RoundedRectangle(cornerRadius: 9))
            }
            .accessibilityLabel("Select \(title(track))")
            if expanded {
                VStack(alignment: .leading, spacing: 6) {
                    Text(title(track))
                        .font(.system(size: 13, weight: .semibold))
                        .foregroundStyle(.white)
                        .lineLimit(1)
                    Button {
                        store.mutate { $0.selectedTrackId = track.id }
                        sheet = .fx
                    } label: {
                        Text(track.muted ? "Muted" : (track.solo ? "Solo" : presetName(track)))
                            .font(.system(size: 11, weight: .bold))
                            .lineLimit(1)
                            .foregroundStyle(.white)
                            .padding(.horizontal, 10)
                            .padding(.vertical, 3)
                            .background(Color.white.opacity(0.15), in: Capsule())
                    }
                }
                Spacer(minLength: 0)
            }
        }
        .padding(.leading, 6)
        .frame(width: width, height: rowHeight, alignment: .leading)
        .background(expanded ? Theme.panel.opacity(0.96) : Color.clear)
        .clipped()
    }

    private func presetName(_ track: StudioTrack) -> String {
        store.fxLibrary.presets.first { $0.id == track.fxPresetId }?.name ?? "+FX"
    }

    private func tapTrack(_ track: StudioTrack) {
        if store.isRecording { return }
        if store.doc.selectedTrackId == track.id { sheet = .track(track.id) }
        else { store.mutate { $0.selectedTrackId = track.id } }
    }

    private func lane(_ track: StudioTrack, width: CGFloat, px: CGFloat, offset: CGFloat) -> some View {
        ZStack(alignment: .topLeading) {
            Color.clear
                .contentShape(Rectangle())
                .onTapGesture { location in store.seek(to: Double((location.x + offset) / px)) }
            ForEach(track.regions) { region in
                regionView(track, region, width: width, px: px, offset: offset)
            }
            if showAutomation {
                AutomationLane(store: store, track: track, px: px, offset: offset)
            }
            if store.isRecording && store.recordTrackID == track.id {
                liveWave(width: width, px: px, offset: offset, color: color(track))
            }
        }
        .frame(width: width, height: rowHeight, alignment: .topLeading)
        .clipped()
    }

    @ViewBuilder
    private func regionView(_ track: StudioTrack, _ region: StudioRegion,
                            width: CGFloat, px: CGFloat, offset: CGFloat) -> some View {
        let start = CGFloat(region.start) * px - offset
        let full = max(34, CGFloat(region.length) * px)
        // Only the part that is on screen is drawn, so long takes stay fast.
        let left = max(start, -4)
        let right = min(start + full, width + 4)
        if right > left {
            let peaks = region.bufferId.flatMap { store.peaks[$0] } ?? []
            let skip = Double((left - start) / full)
            let span = Double((right - left) / full)
            let tint = color(track)
            Canvas { context, size in
                guard !peaks.isEmpty else { return }
                var x: CGFloat = 0
                while x < size.width {
                    let fraction = skip + span * Double(x / size.width)
                    let index = min(peaks.count - 1, max(0, Int(fraction * Double(peaks.count))))
                    let height = max(1, CGFloat(peaks[index]) * (size.height - 8))
                    context.fill(Path(CGRect(x: x, y: (size.height - height) / 2, width: 2, height: height)),
                                 with: .color(.white.opacity(0.75)))
                    x += 3
                }
            }
            .frame(width: right - left, height: rowHeight - 4)
            .background(tint.opacity(peaks.isEmpty ? 0.2 : 0.4))
            .overlay(alignment: .top) { tint.frame(height: 2) }
            .overlay(alignment: .topLeading) {
                Text(peaks.isEmpty ? "Audio is not on this phone" : region.name)
                    .font(.system(size: 10)).padding(4).lineLimit(1)
            }
            .clipShape(RoundedRectangle(cornerRadius: 6))
            .overlay {
                if selectedClip?.region == region.id {
                    RoundedRectangle(cornerRadius: 6).stroke(Color.white, lineWidth: 2)
                }
            }
            .contentShape(Rectangle())
            .offset(x: left, y: 2)
            .onTapGesture {
                store.mutate { $0.selectedTrackId = track.id }
                selectedClip = (track.id, region.id)
            }
            .gesture(moveGesture(track.id, region, px: px), including: selectedClip?.region == region.id ? .all : .subviews)
        }
    }

    private func moveGesture(_ trackID: String, _ region: StudioRegion, px: CGFloat) -> some Gesture {
        DragGesture(coordinateSpace: .global)
            .onChanged { value in
                if dragStart == nil {
                    store.stop()
                    store.checkpoint()
                    dragStart = region.start
                }
                var new = (dragStart ?? 0) + Double(value.translation.width / px)
                if store.doc.snap { new = new.rounded() }
                store.mutate { doc in
                    guard let t = doc.tracks.firstIndex(where: { $0.id == trackID }),
                          let r = doc.tracks[t].regions.firstIndex(where: { $0.id == region.id }) else { return }
                    doc.tracks[t].regions[r].start = max(0, new)
                }
            }
            .onEnded { _ in dragStart = nil }
    }

    private func liveWave(width: CGFloat, px: CGFloat, offset: CGFloat, color: Color) -> some View {
        let levels = store.levels
        let start = CGFloat(store.recordStartBeat) * px - offset
        let length = CGFloat(store.doc.playhead - store.recordStartBeat) * px
        return Canvas { context, size in
            guard !levels.isEmpty, length > 0 else { return }
            context.fill(Path(CGRect(x: start, y: 8, width: length, height: size.height - 16)),
                         with: .color(color.opacity(0.4)))
            var x = max(0, start)
            while x < min(size.width, start + length) {
                let index = min(levels.count - 1, max(0, Int((x - start) / length * CGFloat(levels.count))))
                let height = max(1, CGFloat(levels[index]) * (size.height - 24))
                context.fill(Path(CGRect(x: x, y: (size.height - height) / 2, width: 2, height: height)),
                             with: .color(.white))
                x += 3
            }
        }
        .allowsHitTesting(false)
    }

    // MARK: Footer

    private var footer: some View {
        let pitchOn = store.selectedTrack?.autopitch.isActive == true
        return VStack(spacing: 14) {
            HStack(spacing: 0) {
                HStack(spacing: 2) {
                    Button { openRecording() } label: {
                        Image(systemName: "mic")
                            .frame(width: 44, height: 36)
                            .foregroundStyle(recordingView ? Theme.panel2 : Color.white)
                            .background(recordingView ? Color.white : Color.clear, in: Capsule())
                    }
                    .accessibilityLabel("Microphone input")
                    Button { sheet = .fx } label: {
                        Text("+FX")
                            .font(.system(size: 15, weight: .bold))
                            .italic()
                            .frame(width: 48, height: 36)
                            .foregroundStyle(.white)
                    }
                    .accessibilityLabel("Effects presets")
                    Button { sheet = .autoPitch } label: {
                        HStack(spacing: 5) {
                            Image(systemName: "tuningfork")
                                .overlay(alignment: .topLeading) {
                                    if pitchOn {
                                        Text("On")
                                            .font(.system(size: 8, weight: .bold))
                                            .foregroundStyle(.black)
                                            .padding(.horizontal, 3)
                                            .background(.white, in: Capsule())
                                            .offset(x: -7, y: -9)
                                    }
                                }
                            Text("AutoPitch").font(.system(size: 12.5, weight: .semibold))
                        }
                        .foregroundStyle(.white)
                        .padding(.horizontal, 12)
                        .frame(height: 36)
                    }
                }
                .background(Theme.panel2, in: Capsule())
                .disabled(store.isRecording)
                Spacer()
                Button { sheet = .fx } label: { icon("wand.and.stars") }
                    .accessibilityLabel("Effects")
                Button { Task { await store.toggleMonitoring() } } label: {
                    icon("headphones", color: store.monitoring ? Theme.green : .white)
                }
                .accessibilityLabel("Monitoring headphones")
            }
            .padding(.leading, 9)
            .padding(.trailing, 2)

            transport
        }
        .padding(.top, 8)
        .padding(.bottom, 14)
        .disabled(store.busy == "Opening project…")
    }

    private func openRecording() {
        if store.isRecording { return }
        selectedClip = nil
        if store.selectedTrack == nil { store.addTrack(name: "", kind: "voice") }
        recordingView.toggle()
    }

    private var transport: some View {
            HStack(spacing: 0) {
                Button { if let id = store.selectedTrack?.id { sheet = .track(id) } } label: {
                    icon("slider.horizontal.3")
                }
                Spacer()
                Button { store.undo() } label: {
                    icon("arrow.uturn.backward", color: store.past.isEmpty ? .white.opacity(0.3) : .white)
                }
                Spacer()
                Button { store.seek(to: 0) } label: { icon("backward.end.fill") }
                Spacer()
                Button { store.toggleRecord() } label: {
                    ZStack {
                        if store.isRecording {
                            Circle().stroke(Theme.brand, lineWidth: 2)
                            RoundedRectangle(cornerRadius: 4).fill(Theme.brand).frame(width: 18, height: 18)
                        } else {
                            Circle().fill(Theme.brand)
                        }
                    }
                    .frame(width: 46, height: 46)
                }
                Spacer()
                Button { store.togglePlay() } label: { icon(store.isPlaying ? "pause.fill" : "play.fill") }
                Spacer()
                Button { store.redo() } label: {
                    icon("arrow.uturn.forward", color: store.future.isEmpty ? .white.opacity(0.3) : .white)
                }
                Spacer()
                Button { store.mutate { $0.metronome.toggle() }; store.refreshPlayback() } label: {
                    icon("metronome", color: store.doc.metronome ? Theme.green : .white)
                }
            }
            .padding(.horizontal, 6)
    }

    @ViewBuilder
    private var toast: some View {
        if let busy = store.busy {
            HStack { ProgressView(); Text(busy) }
                .padding(12)
                .background(Theme.panel2, in: Capsule())
                .padding(.bottom, 130)
        } else if let notice = store.notice {
            Text(notice)
                .font(.footnote.weight(.medium))
                .foregroundStyle(.black)
                .padding(.horizontal, 16)
                .padding(.vertical, 10)
                .background(.white, in: Capsule())
                .padding(.bottom, 130)
                .task(id: notice) {
                    do {
                        try await Task.sleep(nanoseconds: 3_000_000_000)
                        store.notice = nil
                    } catch {}
                }
        }
    }

    // MARK: Sheets

    /// How much of the phone a sheet covers (1 is the whole screen).
    private func fraction(_ item: StudioSheet) -> CGFloat {
        switch item {
        case .publish: return 1
        case .fx: return 0.92
        case .newTrack: return 1
        case .share, .region: return 0.55
        default: return 0.75
        }
    }

    @ViewBuilder
    private func sheetView(_ item: StudioSheet) -> some View {
        switch item {
        case .newTrack:
            NewTrackSheet(store: store, close: { sheet = nil }, recordVoice: {
                sheet = nil
                recordingView = true
            }, openSounds: {
                sheet = .loops
            }, importFile: {
                sheet = nil
                // Wait for the sheet to close before opening the file picker.
                DispatchQueue.main.asyncAfter(deadline: .now() + 0.6) { importing = true }
            })
        case .autoPitch:
            AutoPitchSheet(store: store)
        case .project:
            ProjectSheet(store: store)
        case .share:
            ShareSheet(store: store, publish: { sheet = .publish })
        case .publish:
            PublishFlow(store: store)
        case .loops:
            LoopsSheet(store: store, close: { sheet = nil })
        case .lyrics:
            LyricsSheet(store: store)
        case .mastering:
            MasteringSheet(store: store)
        case .fx:
            FxSheet(store: store)
        case .history:
            HistorySheet(store: store, close: { sheet = nil })
        case .track(let id):
            TrackSheet(store: store, trackID: id, close: { sheet = nil }, project: [
                ("Loops and sounds", "repeat", { sheet = .loops }),
                ("Lyrics / Notes", "text.alignleft", { sheet = .lyrics }),
                ("Mastering", "dial.medium", { sheet = .mastering }),
                ("Version History", "clock.arrow.circlepath", { sheet = .history }),
                ("Project settings", "gearshape", { sheet = .project }),
                ("Import audio", "square.and.arrow.down", { sheet = nil; importing = true }),
            ])
        case .region(let trackID, let regionID):
            RegionSheet(store: store, trackID: trackID, regionID: regionID, close: { sheet = nil })
                
        }
    }
}
