import Foundation

struct Profile: Codable, Identifiable {
    let id: String
    var username: String
    var display_name: String
    var bio: String?
    var location: String?
    var favorite_genre: String?
    var inspired_by: String?
    var avatar_url: String?
    var cover_url: String?
    var notifications_read_at: String?
}

struct ProfileSummary: Codable, Identifiable, Hashable {
    let id: String
    let username: String
    let display_name: String
    let avatar_url: String?
}

struct CountRow: Codable {
    let count: Int
}

struct TrackItem: Codable, Identifiable {
    let id: String
    let owner_id: String
    let title: String
    let genre: String?
    let description: String?
    let audio_path: String
    let cover_url: String?
    let duration_seconds: Double?
    let created_at: String
    let owner: ProfileSummary?
    let track_likes: [CountRow]?
    var likedByMe = false

    var likeCount: Int { track_likes?.first?.count ?? 0 }

    enum CodingKeys: String, CodingKey {
        case id, owner_id, title, genre, description, audio_path, cover_url,
             duration_seconds, created_at, owner, track_likes
    }
}

struct CommentItem: Codable, Identifiable {
    let id: String
    let body: String
    let created_at: String
    let author: ProfileSummary?

    enum CodingKeys: String, CodingKey { case id, body, created_at, author }

    init(from decoder: Decoder) throws {
        let c = try decoder.container(keyedBy: CodingKeys.self)
        id = try c.decodeFlexibleID(forKey: .id)
        body = try c.decode(String.self, forKey: .body)
        created_at = try c.decode(String.self, forKey: .created_at)
        author = try c.decodeIfPresent(ProfileSummary.self, forKey: .author)
    }
}

extension KeyedDecodingContainer {
    /// Row ids may be uuid strings or numbers depending on the table.
    func decodeFlexibleID(forKey key: Key) throws -> String {
        if let text = try? decode(String.self, forKey: key) { return text }
        return String(try decode(Int.self, forKey: key))
    }
}

struct PostItem: Codable, Identifiable {
    let id: String
    let author_id: String
    let body: String
    let created_at: String
    let author: ProfileSummary?
    var track: TrackItem?
    let post_likes: [CountRow]?
    let post_comments: [CommentItem]?
    var likedByMe = false

    var likeCount: Int { post_likes?.first?.count ?? 0 }
    var comments: [CommentItem] { (post_comments ?? []).sorted { $0.created_at < $1.created_at } }

    enum CodingKeys: String, CodingKey {
        case id, author_id, body, created_at, author, track, post_likes, post_comments
    }
}

struct NotificationItem: Identifiable {
    let id = UUID()
    let actor: ProfileSummary
    let createdAt: String
    let unread: Bool
    let text: String
    let context: String?
}

struct ProfileStats {
    var tracks = 0
    var posts = 0
    var followers = 0
    var following = 0
}
