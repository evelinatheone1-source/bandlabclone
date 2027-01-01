import Foundation

struct StudioRegion: Codable, Identifiable, Equatable {
    var id: String
    var name: String
    var start: Double   // beats
    var length: Double  // beats
    var bufferId: String?
}

struct StudioTrack: Codable, Identifiable, Equatable {
    var id: String
    var name = ""
    var color: String?
    var kind = "audio"
    var muted = false
    var solo = false
    var volumeDb: Double = 0
    var pan: Double = 0     // -100...100
    var reverb: Double = 0  // 0...100
    var collapsed = false
    var regions: [StudioRegion] = []
    var autopitch = AutoPitchSettings()

    static let colors = ["#f12c18", "#b400ff", "#ffaf13", "#ff8c2a", "#00c8d8", "#00c37d", "#2f93f6"]

    init(id: String = UUID().uuidString, name: String = "", color: String, kind: String) {
        self.id = id
        self.name = name
        self.color = color
        self.kind = kind
    }

    init(from decoder: Decoder) throws {
        let c = try decoder.container(keyedBy: CodingKeys.self)
        func value<T: Decodable>(_ key: CodingKeys, _ fallback: T) -> T {
            ((try? c.decodeIfPresent(T.self, forKey: key)) ?? nil) ?? fallback
        }
        id = try c.decode(String.self, forKey: .id)
        name = value(.name, "")
        color = try? c.decodeIfPresent(String.self, forKey: .color)
        kind = value(.kind, "audio")
        muted = value(.muted, false)
        solo = value(.solo, false)
        volumeDb = value(.volumeDb, 0)
        pan = value(.pan, 0)
        reverb = value(.reverb, 0)
        collapsed = value(.collapsed, false)
        regions = value(.regions, [])
        autopitch = value(.autopitch, AutoPitchSettings())
    }
}

struct StudioDoc: Codable, Equatable {
    var name = "Untitled project"
    var bpm: Double = 120
    var keyRoot = 0
    var scale = "Major"
    var masterVolumeDb: Double = 0
    var pxPerBeat: Double = 19.195
    var snap = true
    var metronome = false
    var metronomeSound = "sineburst"
    var cycle = false
    var cycleStart: Double = 0
    var cycleEnd: Double = 4
    var playhead: Double = 0
    var selectedTrackId = "track-1"
    var projectBars = 64
    var tracks = [StudioTrack(id: "track-1", color: StudioTrack.colors[1], kind: "voice")]

    var pitchScale: PitchScale { PitchScale(rawValue: scale) ?? .major }

    init() {}

    init(from decoder: Decoder) throws {
        let c = try decoder.container(keyedBy: CodingKeys.self)
        func value<T: Decodable>(_ key: CodingKeys, _ fallback: T) -> T {
            ((try? c.decodeIfPresent(T.self, forKey: key)) ?? nil) ?? fallback
        }
        name = value(.name, "Untitled project")
        bpm = value(.bpm, 120)
        keyRoot = value(.keyRoot, 0)
        scale = value(.scale, "Major")
        masterVolumeDb = value(.masterVolumeDb, 0)
        pxPerBeat = value(.pxPerBeat, 19.195)
        snap = value(.snap, true)
        metronome = value(.metronome, false)
        metronomeSound = value(.metronomeSound, "sineburst")
        cycle = value(.cycle, false)
        cycleStart = value(.cycleStart, 0)
        cycleEnd = value(.cycleEnd, 4)
        playhead = value(.playhead, 0)
        selectedTrackId = value(.selectedTrackId, "")
        projectBars = value(.projectBars, 64)
        tracks = try c.decode([StudioTrack].self, forKey: .tracks)
    }
}
