import SwiftUI
import AVFoundation
import QuartzCore

/// Everything the Studio screen does: editing, undo, playback, recording, saving, publishing.
@MainActor
final class StudioStore: ObservableObject {
    @Published var doc = StudioDoc()
    @Published private(set) var past: [StudioDoc] = []
    @Published private(set) var future: [StudioDoc] = []
    @Published private(set) var isPlaying = false
    @Published private(set) var isRecording = false
    @Published private(set) var levels: [Float] = []
    @Published private(set) var recordStartBeat: Double = 0
    @Published private(set) var recordTrackID: String? = nil
    @Published private(set) var peaks: [String: [Float]] = [:]
    @Published private(set) var exportedFile: URL? = nil
    @Published var busy: String? = nil
    @Published var notice: String? = nil

    let userID: String?
    private let audio = StudioAudio()
    private var buffers: [String: AVAudioPCMBuffer] = [:]
    private var tuned: [String: AVAudioPCMBuffer] = [:]
    private var ticker: Task<Void, Never>?
    private var clockStart: Double = 0
    private var startBeat: Double = 0
    private var latency: Double = 0
    private var recordID = ""
    private var token = 0
    private var loaded = false

    init(userID: String?) {
        self.userID = userID
    }

    var beatsPerSecond: Double { doc.bpm / 60 }
    var selectedTrack: StudioTrack? { doc.tracks.first { $0.id == doc.selectedTrackId } }

    // MARK: Loading and saving

    private var projectFile: URL {
        FileManager.default.urls(for: .documentDirectory, in: .userDomainMask)[0]
            .appendingPathComponent("project-\(userID ?? "guest").json")
    }
    private var dirtyKey: String { "dirty-\(userID ?? "guest")" }

    func load() async {
        if loaded { return }
        busy = "Opening project…"
        let local = (try? Data(contentsOf: projectFile)).flatMap { try? JSONDecoder().decode(StudioDoc.self, from: $0) }
        if let local { doc = local }
        // Unsaved changes on this phone win over the cloud copy.
        if userID != nil, !UserDefaults.standard.bool(forKey: dirtyKey) {
            do {
                if let cloud = try await API.loadProject() { doc = cloud }
            } catch {
                notice = "Could not load the cloud project: \(error.localizedDescription)"
            }
        }
        for region in doc.tracks.flatMap(\.regions) {
            if let id = region.bufferId, let buffer = try? AudioFiles.load(AudioFiles.url(id)) {
                buffers[id] = buffer
                peaks[id] = AudioFiles.peaks(buffer)
            }
        }
        loaded = true
        busy = nil
    }

    func persist() {
        guard loaded, let data = try? JSONEncoder().encode(doc) else { return }
        try? data.write(to: projectFile, options: .atomic)
    }

    private func markChanged() {
        UserDefaults.standard.set(true, forKey: dirtyKey)
        exportedFile = nil
        persist()
        audio.updateMix(doc)
    }

    func save() async {
        persist()
        guard userID != nil else { notice = "Saved on this phone."; return }
        do {
            try await API.saveProject(doc)
            UserDefaults.standard.set(false, forKey: dirtyKey)
            notice = "Project saved."
        } catch {
            notice = error.localizedDescription
        }
    }

    // MARK: Editing and undo

    /// Remembers the current state so it can be undone.
    func checkpoint() {
        past.append(doc)
        if past.count > 100 { past.removeFirst() }
        future = []
    }

    /// Changes the project without adding an undo step (sliders, dragging).
    func mutate(_ change: (inout StudioDoc) -> Void) {
        change(&doc)
        markChanged()
    }

    func edit(_ change: (inout StudioDoc) -> Void) {
        checkpoint()
        mutate(change)
    }

    func undo() {
        guard !isRecording, var previous = past.popLast() else { return }
        stop()
        future.insert(doc, at: 0)
        previous.playhead = doc.playhead
        doc = previous
        markChanged()
    }

    func redo() {
        guard !isRecording, !future.isEmpty else { return }
        stop()
        past.append(doc)
        var next = future.removeFirst()
        next.playhead = doc.playhead
        doc = next
        markChanged()
    }

    private func nextColor() -> String {
        StudioTrack.colors[max(0, doc.tracks.count - 1) % StudioTrack.colors.count]
    }

    func addTrack(name: String, kind: String) {
        let track = StudioTrack(name: name, color: nextColor(), kind: kind)
        edit { $0.tracks.append(track); $0.selectedTrackId = track.id }
    }

    func deleteTrack(_ id: String) {
        stop()
        edit { project in
            project.tracks.removeAll { track in track.id == id }
            if project.selectedTrackId == id { project.selectedTrackId = project.tracks.first?.id ?? "" }
        }
    }

    func duplicateTrack(_ id: String) {
        guard let index = doc.tracks.firstIndex(where: { $0.id == id }) else { return }
        var copy = doc.tracks[index]
        copy.id = UUID().uuidString
        copy.color = nextColor()
        for i in copy.regions.indices { copy.regions[i].id = UUID().uuidString }
        edit { $0.tracks.insert(copy, at: index + 1); $0.selectedTrackId = copy.id }
    }

    func setTempo(_ bpm: Double) {
        let new = min(240, max(40, bpm.rounded()))
        if new == doc.bpm { return }
        stop()
        let factor = new / doc.bpm
        edit {
            $0.bpm = new
            // Keep every clip the same length in seconds.
            for t in $0.tracks.indices {
                for r in $0.tracks[t].regions.indices { $0.tracks[t].regions[r].length *= factor }
            }
        }
    }

    func seek(to beat: Double) {
        if isRecording { return }
        let target = max(0, doc.snap ? beat.rounded() : beat)
        let wasPlaying = isPlaying
        stop()
        doc.playhead = target
        if wasPlaying { Task { await play() } }
    }

    // MARK: Playback

    func togglePlay() {
        if isRecording { stopRecording() }
        else if isPlaying || busy != nil { stop() }
        else { Task { await play() } }
    }

    private func play() async {
        token += 1
        let mine = token
        let snapshot = doc
        let list = await clips(snapshot, from: snapshot.playhead)
        guard mine == token else { return }
        do {
            try audio.play(doc: doc, clips: list, startBeat: snapshot.playhead, lead: 0.1)
            startClock(from: snapshot.playhead, lead: 0.1)
            isPlaying = true
        } catch {
            notice = error.localizedDescription
        }
    }

    /// Restarts playback so that new effect settings are heard.
    func refreshPlayback() {
        guard isPlaying, !isRecording else { return }
        stop()
        Task { await play() }
    }

    func stop() {
        if isRecording { stopRecording(); return }
        token += 1
        ticker?.cancel()
        ticker = nil
        audio.stopPlayback()
        isPlaying = false
        busy = nil
    }

    private func startClock(from beat: Double, lead: Double) {
        startBeat = beat
        clockStart = CACurrentMediaTime() + lead
        ticker?.cancel()
        ticker = Task { [weak self] in
            while !Task.isCancelled {
                try? await Task.sleep(nanoseconds: 33_000_000)
                if Task.isCancelled { return }
                self?.tick()
            }
        }
    }

    private func tick() {
        let elapsed = max(0, CACurrentMediaTime() - clockStart)
        let beat = startBeat + elapsed * beatsPerSecond
        doc.playhead = beat
        if isRecording {
            levels.append(audio.inputLevel())
            if elapsed > 600 { stopRecording() }
        } else if doc.cycle && startBeat < doc.cycleEnd && beat >= doc.cycleEnd {
            stop()
            doc.playhead = doc.cycleStart
            Task { await play() }
        } else if beat >= Double(doc.projectBars * 4) {
            stop()
        }
    }

    private func clips(_ snapshot: StudioDoc, from beat: Double) async -> [ScheduledClip] {
        let bps = snapshot.bpm / 60
        let startSecond = beat / bps
        var result: [ScheduledClip] = []
        for track in snapshot.tracks {
            for region in track.regions {
                guard let id = region.bufferId, let original = buffers[id] else { continue }
                let begin = region.start / bps
                let end = (region.start + region.length) / bps
                if end <= startSecond + 0.01 { continue }
                var source = original
                if track.autopitch.isActive {
                    source = await tunedBuffer(id, original, track.autopitch, snapshot)
                }
                let offset = max(0, startSecond - begin)
                if let slice = AudioFiles.slice(source, from: offset, length: end - begin - offset) {
                    result.append(ScheduledClip(trackID: track.id, buffer: slice, delay: max(0, begin - startSecond)))
                }
            }
        }
        return result
    }

    private func tunedBuffer(_ id: String, _ buffer: AVAudioPCMBuffer, _ settings: AutoPitchSettings,
                             _ snapshot: StudioDoc) async -> AVAudioPCMBuffer {
        let key = "\(id)|\(settings.hashValue)|\(snapshot.keyRoot)|\(snapshot.scale)"
        if let cached = tuned[key] { return cached }
        busy = "Applying AutoPitch…"
        let input = AudioFiles.mono(buffer)
        let root = snapshot.keyRoot
        let scale = snapshot.pitchScale
        let output = await Task.detached(priority: .userInitiated) {
            AutoPitch.process(input, sampleRate: AudioFiles.sampleRate, settings: settings,
                              keyRoot: root, scale: scale)
        }.value
        busy = nil
        guard let result = AudioFiles.buffer(output) else { return buffer }
        if tuned.count > 12 { tuned = [:] }
        tuned[key] = result
        return result
    }

    // MARK: Recording

    func toggleRecord() {
        if isRecording { stopRecording() }
        else if busy == nil { Task { await startRecording() } }
    }

    private func startRecording() async {
        stop()
        guard await AVAudioApplication.requestRecordPermission() else {
            notice = "Allow microphone access in iPhone Settings."
            return
        }
        if selectedTrack == nil { addTrack(name: "", kind: "voice") }
        token += 1
        let mine = token
        let snapshot = doc
        let backing = await clips(snapshot, from: snapshot.playhead)
        guard mine == token else { return }
        recordID = UUID().uuidString
        recordTrackID = snapshot.selectedTrackId
        recordStartBeat = snapshot.playhead
        levels = []
        let lead = 0.3
        do {
            try StudioAudio.activateSession()
            try audio.prepareRecording(to: AudioFiles.url(recordID))
            try audio.play(doc: snapshot, clips: backing, startBeat: snapshot.playhead, lead: lead)
            try audio.beginRecording(lead: lead)
            let session = AVAudioSession.sharedInstance()
            // With something to sing along to, cut off the hardware delay.
            latency = backing.isEmpty && !snapshot.metronome ? 0 : session.inputLatency + session.outputLatency
            startClock(from: snapshot.playhead, lead: lead)
            isRecording = true
            UIApplication.shared.isIdleTimerDisabled = true
        } catch {
            audio.stopRecording()
            audio.stopPlayback()
            notice = error.localizedDescription
        }
    }

    func stopRecording() {
        guard isRecording else { return }
        isRecording = false
        UIApplication.shared.isIdleTimerDisabled = false
        ticker?.cancel()
        ticker = nil
        audio.stopRecording()
        audio.stopPlayback()
        let trackID = recordTrackID
        recordTrackID = nil
        let url = AudioFiles.url(recordID)
        guard let raw = try? AudioFiles.load(url) else { notice = "Nothing was recorded."; return }
        let seconds = Double(raw.frameLength) / AudioFiles.sampleRate - latency
        guard seconds > 0.2,
              let take = AudioFiles.slice(raw, from: latency, length: seconds) else {
            doc.playhead = recordStartBeat
            notice = "That take was too short."
            return
        }
        do { try AudioFiles.save(take, to: url) } catch { notice = error.localizedDescription }
        addRegion(recordID, take, name: "", trackID: trackID, start: recordStartBeat)
    }

    private func addRegion(_ id: String, _ buffer: AVAudioPCMBuffer, name: String,
                           trackID: String?, start: Double) {
        buffers[id] = buffer
        peaks[id] = AudioFiles.peaks(buffer)
        let length = Double(buffer.frameLength) / AudioFiles.sampleRate * beatsPerSecond
        let region = StudioRegion(id: UUID().uuidString, name: name, start: start, length: length, bufferId: id)
        edit { doc in
            if let index = doc.tracks.firstIndex(where: { $0.id == trackID }) {
                doc.tracks[index].regions.append(region)
            }
        }
    }

    // MARK: Import, key detection, export

    func importAudio(_ url: URL) {
        stop()
        let access = url.startAccessingSecurityScopedResource()
        defer { if access { url.stopAccessingSecurityScopedResource() } }
        do {
            let buffer = try AudioFiles.load(url)
            let id = UUID().uuidString
            try AudioFiles.save(buffer, to: AudioFiles.url(id))
            let name = url.deletingPathExtension().lastPathComponent
            let track = StudioTrack(name: name, color: nextColor(), kind: "audio")
            checkpoint()
            mutate { $0.tracks.append(track); $0.selectedTrackId = track.id }
            buffers[id] = buffer
            peaks[id] = AudioFiles.peaks(buffer)
            let length = Double(buffer.frameLength) / AudioFiles.sampleRate * beatsPerSecond
            mutate {
                $0.tracks[$0.tracks.count - 1].regions.append(
                    StudioRegion(id: UUID().uuidString, name: name, start: 0, length: length, bufferId: id))
            }
        } catch {
            notice = error.localizedDescription
        }
    }

    func detectKey() async {
        var samples: [Float] = []
        for region in selectedTrack?.regions ?? [] {
            if let id = region.bufferId, let buffer = buffers[id] {
                samples += AudioFiles.mono(buffer)
            }
        }
        if samples.isEmpty { notice = "Record something on this track first."; return }
        busy = "Detecting key…"
        let voice = samples
        let result = await Task.detached {
            AutoPitch.detectKey(voice, sampleRate: AudioFiles.sampleRate)
        }.value
        busy = nil
        guard let result else { notice = "Could not detect a key."; return }
        edit { $0.keyRoot = result.root; $0.scale = result.scale.rawValue }
    }

    private func renderMix() async throws -> (url: URL, duration: Double) {
        let snapshot = doc
        let list = await clips(snapshot, from: 0)
        busy = "Mixing…"
        defer { busy = nil }
        let safe = snapshot.name.components(separatedBy: CharacterSet(charactersIn: "/\\:")).joined(separator: " ")
        let url = FileManager.default.temporaryDirectory
            .appendingPathComponent((safe.isEmpty ? "mix" : safe) + ".wav")
        try? FileManager.default.removeItem(at: url)
        let duration = try await Task.detached {
            try StudioAudio.mixdown(doc: snapshot, clips: list, to: url)
        }.value
        return (url, duration)
    }

    func export() async {
        stop()
        do { exportedFile = try await renderMix().url }
        catch { notice = error.localizedDescription }
    }

    func publish(title: String) async {
        stop()
        guard userID != nil else { notice = "Log in to publish."; return }
        do {
            let mix = try await renderMix()
            busy = "Publishing…"
            defer { busy = nil }
            let data = try Data(contentsOf: mix.url)
            let name = title.isEmpty ? "Untitled track" : title
            let id = try await API.publishTrack(title: name, genre: "", description: "Mixed in Studio",
                                                audio: data, fileExtension: "wav", duration: mix.duration)
            try await API.createPost(body: "New track out: \(name)", trackID: id)
            notice = "Published."
        } catch {
            notice = error.localizedDescription
        }
    }
}
