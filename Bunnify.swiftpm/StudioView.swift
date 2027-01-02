import SwiftUI
import Combine
import AVFoundation
import UniformTypeIdentifiers

private enum StudioSheet: Identifiable {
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

    private let rowHeight: CGFloat = 72

    init(userID: String?) {
        _store = StateObject(wrappedValue: StudioStore(userID: userID))
    }

    var body: some View {
        VStack(spacing: 0) {
            header
            GeometryReader { geo in
                timelineArea(width: geo.size.width)
            }
            footer
        }
        .background(Theme.ink.ignoresSafeArea())
        .overlay(alignment: .bottom) { toast }
        .task { await store.load() }
        .onDisappear { store.stop(); store.stopMonitoring(); store.persist() }
        .onChange(of: scenePhase) { _, phase in
            if phase == .background { store.stop(); store.stopMonitoring(); store.persist() }
        }
        .onReceive(NotificationCenter.default.publisher(for: AVAudioSession.interruptionNotification)
            .receive(on: DispatchQueue.main)) { _ in store.stop() }
        .onReceive(NotificationCenter.default.publisher(for: AVAudioSession.routeChangeNotification)
            .receive(on: DispatchQueue.main)) { _ in store.routeChanged() }
        .phoneSheet(item: $sheet, fraction: { fraction($0) },
                    onDismiss: { mode = mode == .master ? .audio : mode; store.refreshPlayback() }) { item in
            sheetView(item)
        }
        .fileImporter(isPresented: $importing, allowedContentTypes: [.audio]) { result in
            if case .success(let url) = result { store.importAudio(url) }
        }
    }

    // MARK: Header

    private var header: some View {
        HStack {
            Button { store.stop(); dismiss() } label: { icon("chevron.left") }
            Spacer()
            Picker("Mode", selection: $mode) {
                ForEach(StudioMode.allCases, id: \.self) { Text($0.rawValue) }
            }
            .pickerStyle(.segmented)
            .frame(width: 200)
            .onChange(of: mode) { _, new in if new == .master { sheet = .mastering } }
            Spacer()
            Button { Task { await store.save() } } label: { icon("icloud.and.arrow.up") }
        }
        .padding(.horizontal, 8)
    }

    private func icon(_ name: String, color: Color = .white) -> some View {
        Image(systemName: name)
            .font(.system(size: 19))
            .foregroundStyle(color)
            .frame(width: 44, height: 44)
            .contentShape(Rectangle())
    }

    // MARK: Timeline

    private func timelineArea(width: CGFloat) -> some View {
        let headerWidth = width * 0.42
        let laneWidth = width - headerWidth
        let px = CGFloat(19.95 * store.doc.pxPerBeat / 19.195)
        let playX = CGFloat(store.doc.playhead) * px
        // The view follows the playhead once it gets near the right edge.
        let offset = max(0, playX - laneWidth * 0.75)

        return VStack(spacing: 0) {
            HStack(spacing: 0) {
                Button { showBars.toggle() } label: {
                    Text(timeText).font(.caption.monospacedDigit()).foregroundStyle(.white)
                }
                .frame(width: headerWidth * 0.6)
                Button { store.mutate { $0.snap.toggle() } } label: {
                    Image(systemName: "dot.squareshape.split.2x2")
                        .foregroundStyle(store.doc.snap ? Color.white : Theme.fg3)
                }
                .frame(width: headerWidth * 0.4)
                ruler(px: px, offset: offset)
                    .frame(width: laneWidth)
            }
            .frame(height: 28)

            ScrollView {
                VStack(spacing: 1) {
                    ForEach(store.doc.tracks) { track in
                        trackRow(track, headerWidth: headerWidth, laneWidth: laneWidth, px: px, offset: offset)
                    }
                    HStack {
                        Button { sheet = .newTrack } label: {
                            Image(systemName: "plus")
                                .frame(width: headerWidth - 8, height: 46)
                                .background(Theme.panel2, in: RoundedRectangle(cornerRadius: 9))
                        }
                        .foregroundStyle(.white)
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
                .padding(.top, 18)
                .offset(x: headerWidth + playX - offset)
                .allowsHitTesting(false)
        }
    }

    private func trackRow(_ track: StudioTrack, headerWidth: CGFloat, laneWidth: CGFloat,
                          px: CGFloat, offset: CGFloat) -> some View {
        let selected: Bool = track.id == store.doc.selectedTrackId
        let fill: Color = selected ? Theme.brand.opacity(0.2) : Theme.panel
        return HStack(spacing: 0) {
            trackHeader(track).frame(width: headerWidth)
            lane(track, width: laneWidth, px: px, offset: offset)
                .frame(width: laneWidth)
        }
        .frame(height: rowHeight)
        .background(fill)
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
            var beat = Int(offset / px)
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
        .gesture(DragGesture(minimumDistance: 0).onEnded { value in
            store.seek(to: Double((value.location.x + offset) / px))
        })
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

    private func trackHeader(_ track: StudioTrack) -> some View {
        let selected = track.id == store.doc.selectedTrackId
        return HStack(spacing: 8) {
            Image(systemName: track.kind == "voice" ? "mic.fill" : "waveform")
                .foregroundStyle(selected ? Theme.brand : Theme.fg2)
                .frame(width: 30)
            VStack(alignment: .leading, spacing: 6) {
                Text(title(track))
                    .font(.system(size: 14, weight: .medium))
                    .foregroundStyle(selected ? Theme.brand : .white)
                    .lineLimit(1)
                Button {
                    store.mutate { $0.selectedTrackId = track.id }
                    sheet = .fx
                } label: {
                    Text(track.muted ? "Muted" : (track.solo ? "Solo" : "FX"))
                        .font(.system(size: 11, weight: .bold))
                        .foregroundStyle(.white)
                        .padding(.horizontal, 10)
                        .padding(.vertical, 3)
                        .background(Color.white.opacity(0.15), in: Capsule())
                }
            }
            Spacer(minLength: 0)
        }
        .padding(.leading, 8)
        .contentShape(Rectangle())
        .onTapGesture { if !store.isRecording { store.mutate { $0.selectedTrackId = track.id } } }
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
            .frame(width: right - left, height: rowHeight - 16)
            .background(tint.opacity(peaks.isEmpty ? 0.2 : 0.4))
            .overlay(alignment: .top) { tint.frame(height: 2) }
            .overlay(alignment: .topLeading) {
                Text(peaks.isEmpty ? "Audio is not on this phone" : region.name)
                    .font(.system(size: 10)).padding(4).lineLimit(1)
            }
            .clipShape(RoundedRectangle(cornerRadius: 6))
            .contentShape(Rectangle())
            .offset(x: left, y: 8)
            .onTapGesture { sheet = .region(track.id, region.id) }
            .gesture(moveGesture(track.id, region, px: px), including: mode == .edit ? .all : .subviews)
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
        VStack(spacing: 10) {
            HStack {
                Button { sheet = .autoPitch } label: {
                    Label("AutoPitch", systemImage: "tuningfork")
                        .font(.caption.bold())
                        .foregroundStyle(store.selectedTrack?.autopitch.isActive == true ? Theme.brand : .white)
                        .padding(.horizontal, 14)
                        .frame(height: 36)
                        .background(Theme.panel2, in: Capsule())
                }
                .disabled(store.selectedTrack == nil)
                Spacer()
                Button { sheet = .loops } label: { icon("repeat") }
                Button { Task { await store.toggleMonitoring() } } label: {
                    icon("headphones", color: store.monitoring ? Theme.brand : .white)
                }
                Button { showAutomation.toggle() } label: {
                    icon("point.topleft.down.curvedto.point.bottomright.up",
                         color: showAutomation ? Theme.amber : .white)
                }
                moreMenu
                Button { sheet = .share } label: { icon("square.and.arrow.up") }
            }
            .padding(.horizontal, 10)

            transport
        }
        .padding(.vertical, 8)
        .disabled(store.busy == "Opening project…")
    }

    private var moreMenu: some View {
        Menu {
            Button { sheet = .lyrics } label: { Label("Lyrics / Notes", systemImage: "text.alignleft") }
            Button { sheet = .mastering } label: { Label("Mastering", systemImage: "dial.medium") }
            Button { sheet = .history } label: { Label("Version History", systemImage: "clock.arrow.circlepath") }
            Button { sheet = .project } label: { Label("Project settings", systemImage: "gearshape") }
            Button { importing = true } label: { Label("Import audio", systemImage: "square.and.arrow.down") }
        } label: {
            icon("ellipsis.circle")
        }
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
        case .fx, .newTrack: return 0.92
        case .share, .region: return 0.55
        default: return 0.75
        }
    }

    @ViewBuilder
    private func sheetView(_ item: StudioSheet) -> some View {
        switch item {
        case .newTrack:
            NewTrackSheet(store: store, close: { sheet = nil }, importFile: {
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
            TrackSheet(store: store, trackID: id, close: { sheet = nil })
        case .region(let trackID, let regionID):
            RegionSheet(store: store, trackID: trackID, regionID: regionID, close: { sheet = nil })
                
        }
    }
}
