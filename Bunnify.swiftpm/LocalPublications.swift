import Foundation

/// Tracks published without an account. They are kept on this phone and shown on Home.
struct LocalPublication: Codable, Identifiable {
    var id = UUID().uuidString
    var title: String
    var caption: String
    var genre: String
    var audioFile: String
    var coverFile: String
    var duration: Double
    var date = Date()
    var liked = false
    var comments: [String] = []
}

enum LocalPublications {
    static let changed = Notification.Name("bunnify.publications")

    static var folder: URL {
        let url = FileManager.default.urls(for: .documentDirectory, in: .userDomainMask)[0]
            .appendingPathComponent("Published", isDirectory: true)
        try? FileManager.default.createDirectory(at: url, withIntermediateDirectories: true)
        return url
    }

    private static var index: URL { folder.appendingPathComponent("index.json") }

    static func url(_ file: String) -> URL { folder.appendingPathComponent(file) }

    static func all() -> [LocalPublication] {
        guard let data = try? Data(contentsOf: index) else { return [] }
        return (try? JSONDecoder().decode([LocalPublication].self, from: data)) ?? []
    }

    private static func write(_ list: [LocalPublication]) {
        guard let data = try? JSONEncoder().encode(list) else { return }
        try? data.write(to: index, options: .atomic)
        NotificationCenter.default.post(name: changed, object: nil)
    }

    static func add(_ draft: PublicationDraft, audio: URL, duration: Double) throws {
        var item = LocalPublication(title: draft.title, caption: draft.description, genre: draft.genre,
                                    audioFile: "", coverFile: "", duration: duration)
        item.audioFile = item.id + ".wav"
        item.coverFile = item.id + ".jpg"
        try FileManager.default.copyItem(at: audio, to: url(item.audioFile))
        try draft.coverJPEG.write(to: url(item.coverFile))
        write([item] + all())
    }

    static func update(_ id: String, _ change: (inout LocalPublication) -> Void) {
        var list = all()
        guard let i = list.firstIndex(where: { $0.id == id }) else { return }
        change(&list[i])
        write(list)
    }

    static func delete(_ id: String) {
        var list = all()
        guard let i = list.firstIndex(where: { $0.id == id }) else { return }
        try? FileManager.default.removeItem(at: url(list[i].audioFile))
        try? FileManager.default.removeItem(at: url(list[i].coverFile))
        list.remove(at: i)
        write(list)
    }
}
