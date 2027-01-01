import AVFoundation

/// One clip ready to be played: audio plus the moment (seconds from play start) it begins.
struct ScheduledClip {
    let trackID: String
    let buffer: AVAudioPCMBuffer
    let delay: Double
}

enum AudioFiles {
    static let sampleRate = 44_100.0

    static var folder: URL {
        let url = FileManager.default.urls(for: .documentDirectory, in: .userDomainMask)[0]
            .appendingPathComponent("Audio", isDirectory: true)
        try? FileManager.default.createDirectory(at: url, withIntermediateDirectories: true)
        return url
    }

    static func url(_ bufferID: String) -> URL { folder.appendingPathComponent(bufferID + ".caf") }

    /// Reads any audio file and converts it to 44.1 kHz float.
    static func load(_ url: URL) throws -> AVAudioPCMBuffer {
        let file = try AVAudioFile(forReading: url)
        let source = file.processingFormat
        guard file.length > 0, file.length < AVAudioFramePosition(source.sampleRate * 600),
              let input = AVAudioPCMBuffer(pcmFormat: source, frameCapacity: AVAudioFrameCount(file.length)),
              let target = AVAudioFormat(standardFormatWithSampleRate: sampleRate,
                                         channels: min(source.channelCount, 2)),
              let converter = AVAudioConverter(from: source, to: target)
        else { throw AppError("This audio is empty, too long or unsupported.") }
        try file.read(into: input)
        let capacity = AVAudioFrameCount(Double(input.frameLength) * sampleRate / source.sampleRate) + 4096
        guard let output = AVAudioPCMBuffer(pcmFormat: target, frameCapacity: capacity) else {
            throw AppError("Not enough memory.")
        }
        var fed = false
        var failure: NSError?
        converter.convert(to: output, error: &failure) { _, status in
            if fed {
                status.pointee = .endOfStream
                return nil
            }
            fed = true
            status.pointee = .haveData
            return input
        }
        if let failure { throw failure }
        return output
    }

    static func save(_ buffer: AVAudioPCMBuffer, to url: URL) throws {
        let file = try AVAudioFile(forWriting: url, settings: buffer.format.settings)
        try file.write(from: buffer)
    }

    static func mono(_ buffer: AVAudioPCMBuffer) -> [Float] {
        guard let data = buffer.floatChannelData else { return [] }
        let count = Int(buffer.frameLength)
        var result = Array(UnsafeBufferPointer(start: data[0], count: count))
        if buffer.format.channelCount > 1 {
            for i in 0..<count { result[i] = (result[i] + data[1][i]) / 2 }
        }
        return result
    }

    static func buffer(_ samples: [Float]) -> AVAudioPCMBuffer? {
        guard !samples.isEmpty,
              let format = AVAudioFormat(standardFormatWithSampleRate: sampleRate, channels: 1),
              let buffer = AVAudioPCMBuffer(pcmFormat: format, frameCapacity: AVAudioFrameCount(samples.count)),
              let data = buffer.floatChannelData
        else { return nil }
        buffer.frameLength = AVAudioFrameCount(samples.count)
        samples.withUnsafeBufferPointer { data[0].update(from: $0.baseAddress!, count: samples.count) }
        return buffer
    }

    static func stereo(_ buffer: AVAudioPCMBuffer) -> ([Float], [Float]) {
        guard let data = buffer.floatChannelData else { return ([], []) }
        let count = Int(buffer.frameLength)
        let left = Array(UnsafeBufferPointer(start: data[0], count: count))
        if buffer.format.channelCount < 2 { return (left, left) }
        return (left, Array(UnsafeBufferPointer(start: data[1], count: count)))
    }

    static func buffer(_ left: [Float], _ right: [Float]) -> AVAudioPCMBuffer? {
        guard !left.isEmpty, left.count == right.count,
              let format = AVAudioFormat(standardFormatWithSampleRate: sampleRate, channels: 2),
              let buffer = AVAudioPCMBuffer(pcmFormat: format, frameCapacity: AVAudioFrameCount(left.count)),
              let data = buffer.floatChannelData
        else { return nil }
        buffer.frameLength = AVAudioFrameCount(left.count)
        left.withUnsafeBufferPointer { data[0].update(from: $0.baseAddress!, count: left.count) }
        right.withUnsafeBufferPointer { data[1].update(from: $0.baseAddress!, count: right.count) }
        return buffer
    }

    static func slice(_ buffer: AVAudioPCMBuffer, from: Double, length: Double) -> AVAudioPCMBuffer? {
        let total = Int(buffer.frameLength)
        let first = max(0, Int(from * buffer.format.sampleRate))
        let count = min(total - first, Int(length * buffer.format.sampleRate))
        guard count > 0, let source = buffer.floatChannelData,
              let out = AVAudioPCMBuffer(pcmFormat: buffer.format, frameCapacity: AVAudioFrameCount(count)),
              let target = out.floatChannelData
        else { return nil }
        out.frameLength = AVAudioFrameCount(count)
        for channel in 0..<Int(buffer.format.channelCount) {
            target[channel].update(from: source[channel] + first, count: count)
        }
        return out
    }

    static func peaks(_ buffer: AVAudioPCMBuffer, buckets: Int = 600) -> [Float] {
        let samples = mono(buffer)
        if samples.isEmpty { return [] }
        var peaks = [Float](repeating: 0, count: buckets)
        for bucket in 0..<buckets {
            let from = bucket * samples.count / buckets
            let to = max(from + 1, (bucket + 1) * samples.count / buckets)
            for i in stride(from: from, to: min(to, samples.count), by: max(1, (to - from) / 64)) {
                peaks[bucket] = max(peaks[bucket], abs(samples[i]))
            }
        }
        let top = peaks.max() ?? 0
        return top > 0 ? peaks.map { $0 / top } : peaks
    }
}

/// The mixer graph: players -> track mixer -> volume -> reverb -> master -> output.
private final class MixGraph {
    let engine = AVAudioEngine()
    let master = AVAudioMixerNode()
    let masterGain = AVAudioUnitEQ(numberOfBands: 3)
    let compressor = MasteringPreset.makeCompressor()
    var players: [String: [AVAudioPlayerNode]] = [:]
    var gains: [String: AVAudioUnitEQ] = [:]
    var reverbs: [String: AVAudioUnitReverb] = [:]
    let format = AVAudioFormat(standardFormatWithSampleRate: AudioFiles.sampleRate, channels: 2)!

    func build(doc: StudioDoc) {
        engine.attach(master)
        engine.attach(masterGain)
        engine.attach(compressor)
        engine.connect(master, to: masterGain, format: format)
        engine.connect(masterGain, to: compressor, format: format)
        engine.connect(compressor, to: engine.mainMixerNode, format: format)
        for track in doc.tracks {
            let mixer = AVAudioMixerNode()
            let gain = AVAudioUnitEQ(numberOfBands: 1)
            let reverb = AVAudioUnitReverb()
            reverb.loadFactoryPreset(.mediumHall)
            engine.attach(mixer)
            engine.attach(gain)
            engine.attach(reverb)
            engine.connect(mixer, to: gain, format: format)
            engine.connect(gain, to: reverb, format: format)
            engine.connect(reverb, to: master, format: format)
            gains[track.id] = gain
            reverbs[track.id] = reverb
            players[track.id] = []
            mixers[track.id] = mixer
        }
        apply(doc: doc)
    }

    private var mixers: [String: AVAudioMixerNode] = [:]

    func addPlayer(_ trackID: String, format: AVAudioFormat) -> AVAudioPlayerNode? {
        guard let mixer = mixers[trackID] else { return nil }
        let player = AVAudioPlayerNode()
        engine.attach(player)
        engine.connect(player, to: mixer, format: format)
        players[trackID]?.append(player)
        return player
    }

    func apply(doc: StudioDoc, beat: Double? = nil) {
        MasteringPreset.configure(masterGain, compressor, id: doc.mastering, amount: doc.masteringAmount)
        masterGain.globalGain = Float(max(-96, min(24, doc.masterVolumeDb <= -60 ? -96 : doc.masterVolumeDb)))
        let anySolo = doc.tracks.contains { $0.solo }
        for track in doc.tracks {
            let volume: Double = beat.flatMap { track.automationValue(at: $0) } ?? track.volumeDb
            let audible = !track.muted && (!anySolo || track.solo) && volume > -60
            gains[track.id]?.globalGain = audible ? Float(min(24, volume)) : -96
            reverbs[track.id]?.wetDryMix = Float(track.reverb * 0.6)
            for player in players[track.id] ?? [] { player.pan = Float(track.pan / 100) }
        }
    }
}

final class StudioAudio {
    private var graph: MixGraph?
    private var recorder: AVAudioRecorder?
    private var monitor: AVAudioEngine?

    static func activateSession() throws {
        let session = AVAudioSession.sharedInstance()
        try session.setCategory(.playAndRecord, mode: .default, options: [.defaultToSpeaker, .allowBluetoothA2DP])
        try session.setActive(true)
    }

    /// Starts playback `lead` seconds from now.
    func play(doc: StudioDoc, clips: [ScheduledClip], startBeat: Double, lead: Double) throws {
        stopPlayback()
        try Self.activateSession()
        let graph = MixGraph()
        graph.build(doc: doc)

        var starts: [(AVAudioPlayerNode, Double)] = []
        for clip in clips {
            guard let player = graph.addPlayer(clip.trackID, format: clip.buffer.format) else { continue }
            player.scheduleBuffer(clip.buffer, at: nil, options: [], completionHandler: nil)
            starts.append((player, clip.delay))
        }

        var click: AVAudioPlayerNode?
        if doc.metronome, let bar = Self.clickBar(bpm: doc.bpm) {
            let player = AVAudioPlayerNode()
            graph.engine.attach(player)
            graph.engine.connect(player, to: graph.engine.mainMixerNode, format: bar.format)
            // Finish the current bar, then loop whole bars.
            let secondsIntoBar = startBeat.truncatingRemainder(dividingBy: 4) * 60 / doc.bpm
            if secondsIntoBar > 0.001,
               let rest = AudioFiles.slice(bar, from: secondsIntoBar, length: 240 / doc.bpm - secondsIntoBar) {
                player.scheduleBuffer(rest, at: nil, options: [], completionHandler: nil)
            }
            player.scheduleBuffer(bar, at: nil, options: .loops, completionHandler: nil)
            click = player
        }

        graph.apply(doc: doc, beat: startBeat)
        graph.engine.prepare()
        try graph.engine.start()

        let now = mach_absolute_time()
        for (player, delay) in starts {
            player.play(at: AVAudioTime(hostTime: now + AVAudioTime.hostTime(forSeconds: lead + delay)))
        }
        click?.play(at: AVAudioTime(hostTime: now + AVAudioTime.hostTime(forSeconds: lead)))
        self.graph = graph
    }

    func updateMix(_ doc: StudioDoc, beat: Double) { graph?.apply(doc: doc, beat: beat) }

    // MARK: Monitoring (hear yourself in headphones)

    static var headphonesConnected: Bool {
        let private_: [AVAudioSession.Port] = [.headphones, .bluetoothA2DP, .bluetoothLE, .usbAudio]
        return AVAudioSession.sharedInstance().currentRoute.outputs.contains { private_.contains($0.portType) }
    }

    func startMonitoring() throws {
        stopMonitoring()
        try Self.activateSession()
        guard Self.headphonesConnected else {
            throw AppError("Connect headphones first, otherwise the sound will howl.")
        }
        let engine = AVAudioEngine()
        let input = engine.inputNode
        let format = input.inputFormat(forBus: 0)
        guard format.sampleRate > 0, format.channelCount > 0 else { throw AppError("No microphone found.") }
        engine.connect(input, to: engine.mainMixerNode, format: format)
        engine.prepare()
        try engine.start()
        monitor = engine
    }

    /// Starts the monitor again if changing the audio session stopped it.
    func resumeMonitoring() {
        if let monitor, !monitor.isRunning { try? monitor.start() }
    }

    func stopMonitoring() {
        monitor?.stop()
        monitor = nil
    }

    func stopPlayback() {
        graph?.players.values.flatMap { $0 }.forEach { $0.stop() }
        graph?.engine.stop()
        graph = nil
    }

    private static func clickBar(bpm: Double) -> AVAudioPCMBuffer? {
        let rate = AudioFiles.sampleRate
        let beat = rate * 60 / bpm
        var samples = [Float](repeating: 0, count: Int((beat * 4).rounded()))
        for n in 0..<4 {
            let start = Int(Double(n) * beat)
            let frequency = n == 0 ? 1760.0 : 1175.0
            for i in 0..<Int(rate * 0.05) where start + i < samples.count {
                let t = Double(i) / rate
                let level: Double = n == 0 ? 0.5 : 0.3
                let wave: Double = sin(2.0 * Double.pi * frequency * t)
                let fade: Double = exp(-t * 90.0)
                samples[start + i] = Float(wave * fade * level)
            }
        }
        return AudioFiles.buffer(samples)
    }

    // MARK: Recording

    func prepareRecording(to url: URL) throws {
        let settings: [String: Any] = [
            AVFormatIDKey: kAudioFormatLinearPCM,
            AVSampleRateKey: AudioFiles.sampleRate,
            AVNumberOfChannelsKey: 1,
            AVLinearPCMBitDepthKey: 16,
            AVLinearPCMIsFloatKey: false,
            AVLinearPCMIsBigEndianKey: false,
        ]
        let recorder = try AVAudioRecorder(url: url, settings: settings)
        recorder.isMeteringEnabled = true
        guard recorder.prepareToRecord() else { throw AppError("Could not start recording.") }
        self.recorder = recorder
    }

    func beginRecording(lead: Double) throws {
        guard let recorder, recorder.record(atTime: recorder.deviceCurrentTime + lead) else {
            throw AppError("Could not start recording.")
        }
    }

    /// Loudness 0...1 of the microphone right now.
    func inputLevel() -> Float {
        guard let recorder else { return 0 }
        recorder.updateMeters()
        return min(1, pow(10, recorder.peakPower(forChannel: 0) / 30))
    }

    func stopRecording() {
        recorder?.stop()
        recorder = nil
    }

    // MARK: Mixdown

    /// Renders the clips to a stereo 16-bit WAV file.
    static func mixdown(doc: StudioDoc, clips: [ScheduledClip], to url: URL) throws -> Double {
        let end = clips.map { $0.delay + Double($0.buffer.frameLength) / AudioFiles.sampleRate }.max() ?? 0
        guard end > 0 else { throw AppError("Record or import something first.") }
        let hasReverb = doc.tracks.contains { $0.reverb > 0 }
        let duration = min(3600, end + (hasReverb ? 1.5 : 0))

        let graph = MixGraph()
        try graph.engine.enableManualRenderingMode(.offline, format: graph.format, maximumFrameCount: 4096)
        graph.build(doc: doc)
        var players: [AVAudioPlayerNode] = []
        for clip in clips {
            guard let player = graph.addPlayer(clip.trackID, format: clip.buffer.format) else { continue }
            let at = AVAudioTime(sampleTime: AVAudioFramePosition(clip.delay * AudioFiles.sampleRate),
                                 atRate: AudioFiles.sampleRate)
            player.scheduleBuffer(clip.buffer, at: at, options: [], completionHandler: nil)
            players.append(player)
        }
        graph.apply(doc: doc, beat: 0)
        try graph.engine.start()
        players.forEach { $0.play() }

        let settings: [String: Any] = [
            AVFormatIDKey: kAudioFormatLinearPCM,
            AVSampleRateKey: AudioFiles.sampleRate,
            AVNumberOfChannelsKey: 2,
            AVLinearPCMBitDepthKey: 16,
            AVLinearPCMIsFloatKey: false,
            AVLinearPCMIsBigEndianKey: false,
        ]
        let file = try AVAudioFile(forWriting: url, settings: settings)
        guard let block = AVAudioPCMBuffer(pcmFormat: graph.engine.manualRenderingFormat,
                                           frameCapacity: 4096) else { throw AppError("Not enough memory.") }
        let total = AVAudioFramePosition(duration * AudioFiles.sampleRate)
        while graph.engine.manualRenderingSampleTime < total {
            let seconds = Double(graph.engine.manualRenderingSampleTime) / AudioFiles.sampleRate
            graph.apply(doc: doc, beat: seconds * doc.bpm / 60)
            let frames = AVAudioFrameCount(min(1024, total - graph.engine.manualRenderingSampleTime))
            let status = try graph.engine.renderOffline(frames, to: block)
            guard status == .success else { throw AppError("Mixdown failed.") }
            try file.write(from: block)
        }
        players.forEach { $0.stop() }
        graph.engine.stop()
        return duration
    }
}
