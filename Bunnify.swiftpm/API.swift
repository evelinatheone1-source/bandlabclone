import Foundation

/// All database reads and writes (the Swift version of lib/data.ts and lib/actions.ts).
enum API {
    private static var db: Supabase { .shared }
    private static let summary = "id,username,display_name,avatar_url"
    private static let profileColumns =
        "id,username,display_name,bio,location,favorite_genre,inspired_by,avatar_url,cover_url,notifications_read_at"
    private static let trackSelect =
        "id,owner_id,title,genre,description,audio_path,cover_url,duration_seconds,created_at,owner:profiles!tracks_owner_id_fkey(id,username,display_name,avatar_url),track_likes(count)"
    private static let postSelect =
        "id,author_id,body,created_at,author:profiles!posts_author_id_fkey(id,username,display_name,avatar_url),track:tracks(id,owner_id,title,genre,description,audio_path,cover_url,duration_seconds,created_at,owner:profiles!tracks_owner_id_fkey(id,username,display_name,avatar_url),track_likes(count)),post_likes(count),post_comments(id,body,created_at,author:profiles!post_comments_author_id_fkey(id,username,display_name,avatar_url))"

    static func me() throws -> String {
        guard let id = db.userID else { throw AppError("Please sign in.") }
        return id
    }

    private static func likedIDs(_ table: String, _ column: String) async throws -> Set<String> {
        let mine = try me()
        let rows = try await db.rows(table, [("select", column), ("user_id", "eq.\(mine)")])
        return Set(rows.compactMap { $0[column] as? String })
    }

    private static func tracks(_ query: [(String, String)]) async throws -> [TrackItem] {
        var list: [TrackItem] = try await db.select("tracks", [("select", trackSelect)] + query)
        let liked = try await likedIDs("track_likes", "track_id")
        for index in list.indices { list[index].likedByMe = liked.contains(list[index].id) }
        return list
    }

    private static func posts(_ query: [(String, String)]) async throws -> [PostItem] {
        var list: [PostItem] = try await db.select("posts", [("select", postSelect)] + query)
        let likedPosts = try await likedIDs("post_likes", "post_id")
        let likedTracks = try await likedIDs("track_likes", "track_id")
        for index in list.indices {
            list[index].likedByMe = likedPosts.contains(list[index].id)
            if let id = list[index].track?.id { list[index].track?.likedByMe = likedTracks.contains(id) }
        }
        return list
    }

    // MARK: Reading

    static func profile(id: String) async throws -> Profile? {
        let list: [Profile] = try await db.select("profiles", [("select", profileColumns), ("id", "eq.\(id)")])
        return list.first
    }

    static func profile(username: String) async throws -> Profile? {
        let list: [Profile] = try await db.select("profiles", [("select", profileColumns), ("username", "eq.\(username)")])
        return list.first
    }

    static func latestTracks() async throws -> [TrackItem] {
        try await tracks([("order", "created_at.desc"), ("limit", "8")])
    }

    static func tracks(owner: String) async throws -> [TrackItem] {
        try await tracks([("owner_id", "eq.\(owner)"), ("order", "created_at.desc")])
    }

    static func likedTracks() async throws -> [TrackItem] {
        let mine = try me()
        let rows = try await db.rows("track_likes", [("select", "track_id"), ("user_id", "eq.\(mine)"),
                                                     ("order", "created_at.desc")])
        let ids = rows.compactMap { $0["track_id"] as? String }
        if ids.isEmpty { return [] }
        let list = try await tracks([("id", "in.(\(ids.joined(separator: ",")))")])
        return list.sorted { (ids.firstIndex(of: $0.id) ?? 0) < (ids.firstIndex(of: $1.id) ?? 0) }
    }

    static func feed(search: String) async throws -> [PostItem] {
        var query = [("order", "created_at.desc"), ("limit", "40")]
        let q = String(search.filter { $0.isLetter || $0.isNumber || " _-".contains($0) }.prefix(50))
            .trimmingCharacters(in: .whitespaces)
        if !q.isEmpty {
            let pattern = "*\(q)*"
            let authors = try await db.rows("profiles", [("select", "id"),
                ("or", "(username.ilike.\(pattern),display_name.ilike.\(pattern))"), ("limit", "50")])
            let found = try await db.rows("tracks", [("select", "id"), ("title", "ilike.\(pattern)"), ("limit", "50")])
            var clauses = ["body.ilike.\(pattern)"]
            let authorIDs = authors.compactMap { $0["id"] as? String }
            let trackIDs = found.compactMap { $0["id"] as? String }
            if !authorIDs.isEmpty { clauses.append("author_id.in.(\(authorIDs.joined(separator: ",")))") }
            if !trackIDs.isEmpty { clauses.append("track_id.in.(\(trackIDs.joined(separator: ",")))") }
            query.append(("or", "(\(clauses.joined(separator: ",")))"))
        }
        return try await posts(query)
    }

    static func posts(author: String) async throws -> [PostItem] {
        try await posts([("author_id", "eq.\(author)"), ("order", "created_at.desc"), ("limit", "30")])
    }

    static func suggestedArtists() async throws -> [ProfileSummary] {
        let mine = try me()
        let follows = try await db.rows("follows", [("select", "following_id"), ("follower_id", "eq.\(mine)")])
        var excluded = Set(follows.compactMap { $0["following_id"] as? String })
        excluded.insert(mine)
        let list: [ProfileSummary] = try await db.select("profiles", [("select", summary),
            ("order", "created_at.asc"), ("limit", "\(10 + excluded.count)")])
        return Array(list.filter { !excluded.contains($0.id) }.prefix(5))
    }

    static func following() async throws -> [ProfileSummary] {
        let mine = try me()
        struct Row: Decodable { let following: ProfileSummary }
        let rows: [Row] = try await db.select("follows", [
            ("select", "following:profiles!follows_following_id_fkey(\(summary))"),
            ("follower_id", "eq.\(mine)"), ("order", "created_at.desc")])
        return rows.map(\.following)
    }

    static func isFollowing(_ userID: String) async throws -> Bool {
        let mine = try me()
        return try await db.count("follows", [("select", "follower_id"), ("follower_id", "eq.\(mine)"),
                                       ("following_id", "eq.\(userID)")]) > 0
    }

    static func stats(_ userID: String) async throws -> ProfileStats {
        async let t = db.count("tracks", [("select", "id"), ("owner_id", "eq.\(userID)")])
        async let p = db.count("posts", [("select", "id"), ("author_id", "eq.\(userID)")])
        async let followers = db.count("follows", [("select", "follower_id"), ("following_id", "eq.\(userID)")])
        async let following = db.count("follows", [("select", "follower_id"), ("follower_id", "eq.\(userID)")])
        return try await ProfileStats(tracks: t, posts: p, followers: followers, following: following)
    }

    static func notifications(readAt: String?) async throws -> [NotificationItem] {
        let mine = try me()
        let since = readAt.flatMap(Format.date) ?? .distantPast
        let actorColumns = "(\(summary))"
        var items: [NotificationItem] = []

        func add(_ row: [String: Any], _ text: String, _ context: String?) {
            guard let actorObject = row["actor"] as? [String: Any],
                  let data = try? JSONSerialization.data(withJSONObject: actorObject),
                  let actor = try? JSONDecoder().decode(ProfileSummary.self, from: data),
                  let created = row["created_at"] as? String else { return }
            items.append(NotificationItem(actor: actor, createdAt: created,
                unread: (Format.date(created) ?? .distantPast) > since, text: text,
                context: context.map { String($0.prefix(120)) }))
        }

        let trackLikes = try await db.rows("track_likes", [
            ("select", "created_at,track:tracks!inner(id,title,owner_id),actor:profiles!track_likes_user_id_fkey\(actorColumns)"),
            ("track.owner_id", "eq.\(mine)"), ("user_id", "neq.\(mine)"), ("order", "created_at.desc"), ("limit", "30")])
        for row in trackLikes { add(row, "liked your track", (row["track"] as? [String: Any])?["title"] as? String) }

        let postLikes = try await db.rows("post_likes", [
            ("select", "created_at,post:posts!inner(id,body,author_id),actor:profiles!post_likes_user_id_fkey\(actorColumns)"),
            ("post.author_id", "eq.\(mine)"), ("user_id", "neq.\(mine)"), ("order", "created_at.desc"), ("limit", "30")])
        for row in postLikes { add(row, "liked your post", (row["post"] as? [String: Any])?["body"] as? String) }

        let comments = try await db.rows("post_comments", [
            ("select", "body,created_at,post:posts!inner(id,body,author_id),actor:profiles!post_comments_author_id_fkey\(actorColumns)"),
            ("post.author_id", "eq.\(mine)"), ("author_id", "neq.\(mine)"), ("order", "created_at.desc"), ("limit", "30")])
        for row in comments {
            let body = String(((row["body"] as? String) ?? "").prefix(120))
            add(row, "commented: \"\(body)\"", (row["post"] as? [String: Any])?["body"] as? String)
        }

        let follows = try await db.rows("follows", [
            ("select", "created_at,actor:profiles!follows_follower_id_fkey\(actorColumns)"),
            ("following_id", "eq.\(mine)"), ("order", "created_at.desc"), ("limit", "30")])
        for row in follows { add(row, "started following you", nil) }

        return items.sorted { $0.createdAt > $1.createdAt }
    }

    // MARK: Writing

    static func setPostLike(_ postID: String, liked: Bool) async throws {
        let mine = try me()
        if liked {
            try await db.insert("post_likes", ["post_id": postID, "user_id": try me()])
        } else {
            try await db.delete("post_likes", [("post_id", "eq.\(postID)"), ("user_id", "eq.\(mine)")])
        }
    }

    static func setTrackLike(_ trackID: String, liked: Bool) async throws {
        let mine = try me()
        if liked {
            try await db.insert("track_likes", ["track_id": trackID, "user_id": try me()])
        } else {
            try await db.delete("track_likes", [("track_id", "eq.\(trackID)"), ("user_id", "eq.\(mine)")])
        }
    }

    static func setFollow(_ userID: String, following: Bool) async throws {
        let mine = try me()
        if following {
            try await db.insert("follows", ["follower_id": try me(), "following_id": userID])
        } else {
            try await db.delete("follows", [("follower_id", "eq.\(mine)"), ("following_id", "eq.\(userID)")])
        }
    }

    static func addComment(_ postID: String, body: String) async throws {
        try await db.insert("post_comments", ["post_id": postID, "author_id": try me(), "body": String(body.prefix(500))])
    }

    static func createPost(body: String, trackID: String?) async throws {
        var values: [String: Any] = ["author_id": try me(), "body": String(body.prefix(1000))]
        if let trackID { values["track_id"] = trackID }
        try await db.insert("posts", values)
    }

    static func deletePost(_ id: String) async throws {
        let mine = try me()
        try await db.delete("posts", [("id", "eq.\(id)"), ("author_id", "eq.\(mine)")])
    }

    static func deleteTrack(_ track: TrackItem) async throws {
        let mine = try me()
        try await db.delete("tracks", [("id", "eq.\(track.id)"), ("owner_id", "eq.\(mine)")])
        let paths = [track.audio_path, track.cover_url].compactMap { $0 }.filter { !$0.hasPrefix("http") }
        try? await db.removeFiles(paths)
    }

    /// Uploads an audio file and creates the track row. Returns the new track id.
    @discardableResult
    static func publishTrack(title: String, genre: String, description: String,
                             audio: Data, fileExtension: String, duration: Double,
                             cover: Data? = nil) async throws -> String {
        let user = try me()
        let path = "\(user)/tracks/\(UUID().uuidString.lowercased()).\(fileExtension)"
        let types = ["wav": "audio/wav", "mp3": "audio/mpeg", "m4a": "audio/mp4", "aac": "audio/aac"]
        try await db.upload(path: path, data: audio, contentType: types[fileExtension] ?? "audio/mpeg")
        var values: [String: Any] = [
            "owner_id": user,
            "title": String(title.prefix(100)),
            "audio_path": path,
            "duration_seconds": min(3600, max(0, Int(duration.rounded()))),
        ]
        if let cover {
            let coverPath = "\(user)/tracks/\(UUID().uuidString.lowercased()).jpg"
            try await db.upload(path: coverPath, data: cover, contentType: "image/jpeg")
            values["cover_url"] = coverPath
        }
        if !genre.isEmpty { values["genre"] = String(genre.prefix(40)) }
        if !description.isEmpty { values["description"] = String(description.prefix(500)) }
        let row = try await db.insertReturning("tracks", values)
        guard let id = row["id"] as? String else { throw AppError("Could not save your track.") }
        return id
    }

    static func updateProfile(_ p: Profile) async throws {
        let mine = try me()
        func optional(_ value: String?, _ limit: Int) -> Any {
            let text = String((value ?? "").trimmingCharacters(in: .whitespacesAndNewlines).prefix(limit))
            if text.isEmpty { return NSNull() }
            return text
        }
        try await db.update("profiles", [
            "display_name": String(p.display_name.prefix(60)),
            "username": p.username.lowercased(),
            "bio": optional(p.bio, 300),
            "location": optional(p.location, 80),
            "favorite_genre": optional(p.favorite_genre, 40),
            "inspired_by": optional(p.inspired_by, 40),
            "avatar_url": optional(p.avatar_url, 300),
            "cover_url": optional(p.cover_url, 300),
        ], [("id", "eq.\(mine)")])
    }

    static func markNotificationsRead() async throws {
        let mine = try me()
        try await db.update("profiles", ["notifications_read_at": ISO8601DateFormatter().string(from: Date())],
                            [("id", "eq.\(mine)")])
    }

    // MARK: Studio project (same JSON format as the web app)

    static func loadProject() async throws -> StudioDoc? {
        let mine = try me()
        struct Row: Decodable { let doc: StudioDoc }
        let rows: [Row] = try await db.select("studio_projects", [("select", "doc"), ("owner_id", "eq.\(mine)")])
        return rows.first?.doc
    }

    static func saveProject(_ doc: StudioDoc) async throws {
        let object = try JSONSerialization.jsonObject(with: JSONEncoder().encode(doc))
        try await db.insert("studio_projects",
                            ["owner_id": try me(), "name": String(doc.name.prefix(100)), "doc": object],
                            upsertOn: "owner_id")
    }
}
