import SwiftUI

// MARK: Recording view

/// The big waveform of one track with the playhead pinned in the middle (the mic button).
struct RecordingView: View {
    @ObservedObject var store: StudioStore
    let close: () -> Void
    @State var scrubStart: Double? = nil
    @State var trimStart: StudioRegion? = nil

    private let pointsPerSecond: CGFloat = 60

    var body: some View {
        let track = store.selectedTrack
        let px = pointsPerSecond / CGFloat(store.beatsPerSecond)
        VStack(spacing: 0) {
            HStack {
                Text(timeText)
                    .font(.system(size: 13, weight: .medium).monospacedDigit())
                Spacer()
                Text(trackTitle)
                    .font(.system(size: 14, weight: .semibold))
                    .lineLimit(1)
                Spacer()
                Button(action: close) {
                    Image(systemName: "chevron.down").frame(width: 44, height: 32)
                }
                .disabled(store.isRecording)
                .accessibilityLabel("Close recording view")
            }
            .foregroundStyle(.white)
            .padding(.leading, 12)

            GeometryReader { geo in
                let middle = geo.size.width / 2
                let offset = CGFloat(store.doc.playhead) * px - middle
                ZStack(alignment: .topLeading) {
                    ruler(px: px, offset: offset)
                    ForEach(track?.regions ?? []) { region in
                        wave(region, px: px, offset: offset, height: geo.size.height - 44)
                    }
                    if store.isRecording {
                        live(px: px, offset: offset)
                            .frame(height: geo.size.height - 44)
                            .offset(y: 32)
                    }
                    Rectangle()
                        .fill(.white)
                        .frame(width: 1.5)
                        .offset(x: middle)
                        .allowsHitTesting(false)
                }
                .frame(width: geo.size.width, height: geo.size.height, alignment: .topLeading)
                .contentShape(Rectangle())
                .clipped()
                .gesture(
                    DragGesture(minimumDistance: 4)
                        .onChanged { value in
                            if scrubStart == nil { scrubStart = store.doc.playhead }
                            store.seek(to: (scrubStart ?? 0) - Double(value.translation.width / px))
                        }
                        .onEnded { _ in scrubStart = nil }
                )
            }
        }
        .background(Theme.ink)
    }

    private var trackTitle: String {
        guard let track = store.selectedTrack else { return "Voice/Audio" }
        return track.name.isEmpty ? "Voice/Audio" : track.name
    }

    private var timeText: String {
        let seconds = store.doc.playhead / store.beatsPerSecond
        return String(format: "%02d:%02d.%d", Int(seconds) / 60, Int(seconds) % 60, Int(seconds * 10) % 10)
    }

    private func ruler(px: CGFloat, offset: CGFloat) -> some View {
        Canvas { context, size in
            var beat = max(0, Int(offset / px))
            while CGFloat(beat) * px - offset < size.width {
                let x = CGFloat(beat) * px - offset
                let isBar = beat % 4 == 0
                context.fill(Path(CGRect(x: x, y: isBar ? 0 : 18, width: 1, height: isBar ? size.height : 5)),
                             with: .color(isBar ? Color.white.opacity(0.12) : Theme.fg3))
                if isBar {
                    context.draw(Text("\(beat / 4 + 1)").font(.system(size: 10)).foregroundColor(Theme.fg2),
                                 at: CGPoint(x: x + 4, y: 2), anchor: .topLeading)
                }
                beat += 1
            }
        }
    }

    @ViewBuilder
    private func wave(_ region: StudioRegion, px: CGFloat, offset: CGFloat, height: CGFloat) -> some View {
        let start = CGFloat(region.start) * px - offset
        let width = max(12, CGFloat(region.length) * px)
        let peaks = region.bufferId.flatMap { store.peaks[$0] } ?? []
        let tint = Color(hex: store.selectedTrack?.color ?? StudioTrack.colors[1])
        Canvas { context, size in
            guard !peaks.isEmpty else { return }
            var x = max(0, -start)
            let limit = min(size.width, x + 500)
            while x < limit {
                let index = min(peaks.count - 1, max(0, Int(x / size.width * CGFloat(peaks.count))))
                let h = max(1, CGFloat(peaks[index]) * (size.height - 24))
                context.fill(Path(CGRect(x: x, y: (size.height - h) / 2, width: 2, height: h)), with: .color(.white))
                x += 3
            }
        }
        .frame(width: width, height: height)
        .background(tint.opacity(0.35), in: RoundedRectangle(cornerRadius: 6))
        .overlay(alignment: .leading) { handle(region, isStart: true, px: px) }
        .overlay(alignment: .trailing) { handle(region, isStart: false, px: px) }
        .offset(x: start, y: 32)
    }

    /// Drag an edge of the take to trim it.
    @ViewBuilder
    private func handle(_ region: StudioRegion, isStart: Bool, px: CGFloat) -> some View {
        if !store.isRecording, let trackID = store.selectedTrack?.id {
            RoundedRectangle(cornerRadius: 3)
                .fill(.white)
                .frame(width: 6, height: 44)
                .frame(width: 28, height: 70)
                .contentShape(Rectangle())
                .highPriorityGesture(
                    DragGesture(coordinateSpace: .global)
                        .onChanged { value in
                            if trimStart == nil {
                                store.stop()
                                store.checkpoint()
                                trimStart = region
                            }
                            guard let first = trimStart else { return }
                            let beats = Double(value.translation.width / px)
                            store.changeRegion(trackID, region.id, undoable: false) { item in
                                if isStart {
                                    var settings = first.clip ?? ClipSettings()
                                    // Cutting can be undone by dragging back, up to the start of the recording.
                                    let earliest = -settings.skip * store.beatsPerSecond * 1 / settings.speed
                                    let move = min(first.length - 0.25, max(earliest, beats))
                                    item.start = max(0, first.start + move)
                                    let moved = item.start - first.start
                                    item.length = first.length - moved
                                    settings.skip = max(0, settings.skip + moved / store.beatsPerSecond * settings.speed)
                                    item.clip = settings
                                } else {
                                    item.length = max(0.25, min(first.length, first.length + beats))
                                }
                            }
                        }
                        .onEnded { _ in trimStart = nil }
                )
        }
    }

    private func live(px: CGFloat, offset: CGFloat) -> some View {
        let levels = store.levels
        let start = CGFloat(store.recordStartBeat) * px - offset
        let length = CGFloat(store.doc.playhead - store.recordStartBeat) * px
        return Canvas { context, size in
            guard !levels.isEmpty, length > 0 else { return }
            context.fill(Path(CGRect(x: start, y: 0, width: length, height: size.height)),
                         with: .color(Theme.brand.opacity(0.35)))
            var x = max(0, start)
            while x < min(size.width, start + length) {
                let index = min(levels.count - 1, max(0, Int((x - start) / length * CGFloat(levels.count))))
                let h = max(1, CGFloat(levels[index]) * (size.height - 24))
                context.fill(Path(CGRect(x: x, y: (size.height - h) / 2, width: 2, height: h)), with: .color(.white))
                x += 3
            }
        }
        .allowsHitTesting(false)
    }
}

// MARK: Clip actions

/// The bar above the footer for the selected clip.
struct ClipActionBar: View {
    @ObservedObject var store: StudioStore
    let trackID: String
    let regionID: String
    let details: () -> Void
    let close: () -> Void
    @State var more = false
    @State var tool: String? = nil

    private var settings: ClipSettings { store.region(trackID, regionID)?.clip ?? ClipSettings() }

    var body: some View {
        VStack(spacing: 8) {
            if let tool { slider(tool) }
            if more { tools }
            HStack(spacing: 0) {
                button("trash", "Delete") { store.deleteRegion(trackID, regionID); close() }
                button("doc.on.doc", "Copy") { store.copyRegion(trackID, regionID) }
                button("doc.on.clipboard", "Paste") { store.paste() }
                    .disabled(store.clipboard == nil)
                    .opacity(store.clipboard == nil ? 0.35 : 1)
                button("scissors", "Trim") { store.trimRegion(trackID, regionID) }
                button("repeat", "Loop") { store.loopRegion(trackID, regionID) }
                button("ellipsis", "More") { more.toggle(); tool = nil }
                button("xmark", "Close", action: close)
            }
            .background(Theme.panel2, in: Capsule())
        }
        .padding(.horizontal, 8)
        .padding(.bottom, 6)
    }

    private func button(_ icon: String, _ label: String, action: @escaping () -> Void) -> some View {
        Button(action: action) {
            Image(systemName: icon)
                .font(.system(size: 17))
                .foregroundStyle(.white)
                .frame(maxWidth: .infinity, minHeight: 44)
                .contentShape(Rectangle())
        }
        .accessibilityLabel(label)
    }

    private var tools: some View {
        LazyVGrid(columns: Array(repeating: GridItem(.flexible()), count: 4), spacing: 10) {
            item("arrow.left.and.right", "Shift") { tool = "shift" }
            item("speaker.wave.2", "Gain") { tool = "gain" }
            item("waveform.badge.plus", "Normalize", on: settings.normalize) {
                store.changeClip(trackID, regionID) { $0.normalize.toggle() }
            }
            item("arrow.up.and.down", "Transpose") { tool = "transpose" }
            item("timer", "Timestretch") { tool = "timestretch" }
            item("chart.line.uptrend.xyaxis", "Fade") { tool = "fade" }
            item("sparkles", "Denoise", on: settings.denoise) {
                store.changeClip(trackID, regionID) { $0.denoise.toggle() }
            }
            item("arrow.uturn.left", "Reverse", on: settings.reverse) {
                store.changeClip(trackID, regionID) { $0.reverse.toggle() }
            }
            item("pencil", "Rename", action: details)
        }
        .padding(12)
        .background(Theme.panel, in: RoundedRectangle(cornerRadius: 16))
    }

    private func item(_ icon: String, _ label: String, on: Bool = false,
                      action: @escaping () -> Void) -> some View {
        Button(action: action) {
            VStack(spacing: 4) {
                Image(systemName: icon).frame(height: 22)
                Text(label).font(.system(size: 11)).lineLimit(1)
            }
            .foregroundStyle(on ? Theme.green : .white)
            .frame(maxWidth: .infinity, minHeight: 44)
        }
    }

    private func slider(_ tool: String) -> some View {
        VStack(spacing: 4) {
            HStack {
                Text(tool.capitalized).font(.system(size: 14, weight: .semibold))
                Spacer()
                Button("Done") { self.tool = nil }
            }
            switch tool {
            case "gain":
                control(value: settings.gainDb, range: -24...24, step: 1, text: "%+.0f dB") { value in
                    store.changeClip(trackID, regionID, undoable: false) { $0.gainDb = value }
                }
            case "transpose":
                control(value: settings.transpose, range: -12...12, step: 1, text: "%+.0f semitones") { value in
                    store.changeClip(trackID, regionID, undoable: false) { $0.transpose = value }
                }
            case "timestretch":
                control(value: settings.speed, range: 0.5...2, step: 0.05, text: "%.2f× speed") { value in
                    store.changeClip(trackID, regionID, undoable: false) { $0.speed = value }
                }
            case "fade":
                Text("Fade in").font(.caption).foregroundStyle(Theme.fg2)
                control(value: settings.fadeIn, range: 0...5, step: 0.1, text: "%.1f s") { value in
                    store.changeClip(trackID, regionID, undoable: false) { $0.fadeIn = value }
                }
                Text("Fade out").font(.caption).foregroundStyle(Theme.fg2)
                control(value: settings.fadeOut, range: 0...5, step: 0.1, text: "%.1f s") { value in
                    store.changeClip(trackID, regionID, undoable: false) { $0.fadeOut = value }
                }
            default:
                Text("Move the clip").font(.caption).foregroundStyle(Theme.fg2)
                HStack(spacing: 10) {
                    ForEach([-100, -10, 10, 100], id: \.self) { ms in
                        Button("\(ms > 0 ? "+" : "")\(ms) ms") {
                            store.changeRegion(trackID, regionID) {
                                $0.start = max(0, $0.start + Double(ms) / 1000 * store.beatsPerSecond)
                            }
                        }
                        .buttonStyle(.bordered)
                        .font(.caption)
                    }
                }
            }
        }
        .padding(12)
        .background(Theme.panel, in: RoundedRectangle(cornerRadius: 16))
    }

    private func control(value: Double, range: ClosedRange<Double>, step: Double, text: String,
                         set: @escaping (Double) -> Void) -> some View {
        HStack {
            Slider(value: Binding(get: { value }, set: set), in: range, step: step) { editing in
                if editing { store.checkpoint() }
            }
            Text(String(format: text, value))
                .font(.caption.monospacedDigit())
                .frame(width: 92, alignment: .trailing)
        }
    }
}
