import SwiftUI

/// One page of the Home feed.
struct HomeItem: Identifiable {
    var id: String
    var track: TrackItem
    var author: String
    var username: String?
    var authorID: String?
    var avatarPath: String?
    var date: String
    var caption: String
    var likes: Int
    var liked: Bool
    var post: PostItem?
    var local: LocalPublication?

    var commentCount: Int { local?.comments.count ?? post?.comments.count ?? 0 }
}

private let homeGenres = ["Hot Now", "K–Pop", "Hip Hop", "Pop", "Rock", "Electronic"]
private let stageColor = Color(white: 0.157)
private let circleColor = Color(red: 0.235, green: 0.24, blue: 0.25)

/// Home: a full-screen feed of tracks, one per page.
struct HomeFeed: View {
    private enum Panel: Identifiable {
        case search, membership
        case comments(String), profile(String)
        var id: String {
            switch self {
            case .search: return "search"
            case .membership: return "membership"
            case .comments(let id): return "comments-" + id
            case .profile(let name): return "profile-" + name
            }
        }
    }

    @EnvironmentObject var app: AppState
    @EnvironmentObject var player: PlayerController

    @State private var items: [HomeItem] = []
    @State private var genre = "Hot Now"
    @State private var position: String? = nil
    @State private var panel: Panel? = nil
    @State private var following: Set<String> = []
    @State private var query = ""
    @State private var comment = ""
    @State private var error: String? = nil

    private var shown: [HomeItem] {
        if genre == "Hot Now" { return items }
        func plain(_ text: String) -> String {
            text.lowercased().replacingOccurrences(of: "–", with: "-")
        }
        return items.filter { plain($0.track.genre ?? "") == plain(genre) }
    }

    var body: some View {
        ZStack(alignment: .top) {
            stageColor
            if shown.isEmpty {
                welcome
            } else {
                feed
            }
            header
        }
        .task(id: app.userID) { await load() }
        .onReceive(NotificationCenter.default.publisher(for: LocalPublications.changed)
            .receive(on: DispatchQueue.main)) { _ in Task { await load() } }
        .onChange(of: app.studioShown) { _, open in if !open { Task { await load() } } }
        .onChange(of: position) { _, new in
            guard player.isPlaying, let item = shown.first(where: { $0.id == new }),
                  player.current?.id != item.track.id else { return }
            player.play(item.track, in: shown.map(\.track))
        }
        .onChange(of: player.current?.id) { _, id in
            if let item = shown.first(where: { $0.track.id == id }), item.id != position {
                withAnimation { position = item.id }
            }
        }
        .phoneSheet(item: $panel, fraction: { _ in 0.75 }) { sheet($0) }
    }

    // MARK: Header

    private var header: some View {
        VStack(spacing: 10) {
            HStack(spacing: 18) {
                Menu {
                    ForEach(homeGenres, id: \.self) { name in
                        Button(name) { genre = name; position = nil }
                    }
                } label: {
                    HStack(spacing: 8) {
                        Text(genre).font(.system(size: 20))
                        Image(systemName: "chevron.down").font(.system(size: 14, weight: .semibold))
                    }
                }
                Spacer()
                Button { panel = .membership } label: {
                    HStack(spacing: 6) {
                        Text("Get")
                        Image(systemName: "crown")
                    }
                    .font(.system(size: 15, weight: .medium))
                    .foregroundStyle(.black)
                    .padding(.horizontal, 14)
                    .frame(height: 32)
                    .background(Theme.amber, in: Capsule())
                }
                Button { app.tab = .feed } label: {
                    Image(systemName: "square.and.pencil").font(.system(size: 21))
                }
                .accessibilityLabel("New Post")
                Button { panel = .search } label: {
                    Image(systemName: "magnifyingglass").font(.system(size: 21))
                }
                .accessibilityLabel("Search")
            }
            HStack(spacing: 8) {
                Button { player.muted.toggle() } label: {
                    Image(systemName: player.muted ? "speaker.slash" : "speaker.wave.2")
                        .frame(width: 40, height: 40)
                        .background(Color.black.opacity(0.4), in: Circle())
                }
                Spacer()
                if app.userID == nil {
                    Button { app.authShown = true } label: {
                        pill("Log in", back: .white, front: .black)
                    }
                    Button { app.authShown = true } label: {
                        pill("Sign up", back: Theme.green, front: .white)
                    }
                } else {
                    Button { app.tab = .profile } label: {
                        Avatar(name: app.profile?.display_name ?? "?", path: app.profile?.avatar_url, size: 36)
                    }
                }
            }
            if let error { Text(error).font(.caption).foregroundStyle(Theme.amber) }
        }
        .foregroundStyle(.white)
        .padding(.horizontal, 16)
        .padding(.top, 8)
    }

    private func pill(_ text: String, back: Color, front: Color) -> some View {
        Text(text)
            .font(.system(size: 14, weight: .semibold))
            .foregroundStyle(front)
            .padding(.horizontal, 14)
            .frame(height: 36)
            .background(back, in: Capsule())
    }

    // MARK: Pages

    private var feed: some View {
        ScrollView(.vertical) {
            LazyVStack(spacing: 0) {
                ForEach(shown) { item in
                    page(item)
                        .containerRelativeFrame([.horizontal, .vertical])
                        .id(item.id)
                }
            }
            .scrollTargetLayout()
        }
        .scrollTargetBehavior(.paging)
        .scrollPosition(id: $position)
        .scrollIndicators(.hidden)
    }

    private func page(_ item: HomeItem) -> some View {
        let current = player.current?.id == item.track.id
        return ZStack(alignment: .bottom) {
            stageColor
            VStack {
                Spacer().frame(minHeight: 90, maxHeight: 150)
                Button { player.play(item.track, in: shown.map(\.track)) } label: {
                    ZStack {
                        cover(item.track.cover_url)
                        Image(systemName: current && player.isPlaying ? "pause.fill" : "play.fill")
                            .font(.system(size: 22))
                            .foregroundStyle(.white)
                            .frame(width: 56, height: 56)
                            .background(Color.black.opacity(0.45), in: Circle())
                            .overlay(Circle().stroke(Color.white, lineWidth: 1))
                    }
                    .frame(width: 210, height: 210)
                    .clipShape(RoundedRectangle(cornerRadius: 16))
                    .overlay(RoundedRectangle(cornerRadius: 16).stroke(Color.white.opacity(0.14), lineWidth: 1))
                }
                Spacer()
            }
            LinearGradient(colors: [.clear, .black.opacity(0.55)], startPoint: .top, endPoint: .bottom)
                .frame(height: 260)
                .allowsHitTesting(false)
            VStack(alignment: .leading, spacing: 12) {
                HStack(alignment: .bottom, spacing: 12) {
                    VStack(alignment: .leading, spacing: 10) {
                        authorRow(item)
                        if !item.caption.isEmpty {
                            Text(item.caption).font(.system(size: 15)).lineLimit(3)
                        }
                    }
                    Spacer(minLength: 0)
                    actions(item)
                }
                trackCard(item)
                progress(item)
            }
            .foregroundStyle(.white)
            .padding(.horizontal, 16)
            .padding(.bottom, 8)
        }
    }

    @ViewBuilder
    private func cover(_ path: String?) -> some View {
        Color(white: 0.125)
            .overlay {
                if let url = Supabase.shared.mediaURL(path) {
                    if url.isFileURL, let image = UIImage(contentsOfFile: url.path) {
                        Image(uiImage: image).resizable().scaledToFill()
                    } else {
                        AsyncImage(url: url) { $0.resizable().scaledToFill() } placeholder: { BunnifyMark(size: 56) }
                    }
                } else {
                    BunnifyMark(size: 56)
                }
            }
            .clipped()
    }

    private func authorRow(_ item: HomeItem) -> some View {
        HStack(spacing: 12) {
            Button { if let name = item.username { panel = .profile(name) } } label: {
                Avatar(name: item.author, path: item.avatarPath, size: 46)
            }
            VStack(alignment: .leading, spacing: 2) {
                Text(item.author).font(.system(size: 16, weight: .medium)).lineLimit(1)
                Text(item.date).font(.system(size: 13)).foregroundStyle(.white.opacity(0.65))
            }
            if let id = item.authorID, id != app.userID, app.userID != nil {
                Button { Task { await toggleFollow(id) } } label: {
                    Text(following.contains(id) ? "Following" : "Follow")
                        .font(.system(size: 14, weight: .medium))
                        .padding(.horizontal, 16)
                        .frame(height: 32)
                        .background(Color.black.opacity(0.4), in: Capsule())
                }
                .task { if (try? await API.isFollowing(id)) == true { following.insert(id) } }
            }
        }
    }

    private func actions(_ item: HomeItem) -> some View {
        VStack(spacing: 14) {
            VStack(spacing: 5) {
                Button { Task { await toggleLike(item) } } label: {
                    action(item.liked ? "heart.fill" : "heart", color: item.liked ? Theme.brand : .white)
                }
                Text(Format.count(item.likes)).font(.system(size: 13))
            }
            if item.post != nil || item.local != nil {
                VStack(spacing: 5) {
                    Button { panel = .comments(item.id) } label: { action("bubble.left") }
                    Text(Format.count(item.commentCount)).font(.system(size: 13))
                }
            }
            if let url = Supabase.shared.mediaURL(item.track.audio_path) {
                ShareLink(item: url) { action("arrowshape.turn.up.right") }
            }
            Menu {
                if let name = item.username {
                    Button("Open profile") { panel = .profile(name) }
                }
                Button("Copy title") { UIPasteboard.general.string = item.track.title }
                if item.local != nil || (item.authorID != nil && item.authorID == app.userID) {
                    Button("Delete", role: .destructive) { Task { await delete(item) } }
                }
            } label: {
                action("ellipsis")
            }
        }
    }

    private func action(_ name: String, color: Color = .white) -> some View {
        Image(systemName: name)
            .font(.system(size: 21))
            .foregroundStyle(color)
            .frame(width: 48, height: 48)
            .background(circleColor, in: Circle())
    }

    private func trackCard(_ item: HomeItem) -> some View {
        HStack(spacing: 12) {
            cover(item.track.cover_url)
                .frame(width: 48, height: 48)
                .clipShape(RoundedRectangle(cornerRadius: 4))
            VStack(alignment: .leading, spacing: 3) {
                Text(item.track.title).font(.system(size: 15)).lineLimit(1)
                Text([item.author, item.track.genre ?? ""].filter { !$0.isEmpty }.joined(separator: " · "))
                    .font(.system(size: 13))
                    .foregroundStyle(.white.opacity(0.55))
                    .lineLimit(1)
            }
            Spacer()
        }
        .padding(8)
        .background(Color.white.opacity(0.09), in: RoundedRectangle(cornerRadius: 12))
    }

    private func progress(_ item: HomeItem) -> some View {
        let current = player.current?.id == item.track.id
        let total = max(player.duration, 1)
        let fraction = current ? min(1, max(0, player.time / total)) : 0
        return GeometryReader { geo in
            ZStack(alignment: .leading) {
                Capsule().fill(Color.white.opacity(0.12)).frame(height: 3)
                Capsule().fill(Color.white).frame(width: geo.size.width * fraction, height: 3)
                Circle()
                    .fill(Color(white: 0.65))
                    .frame(width: 12, height: 12)
                    .offset(x: (geo.size.width - 12) * fraction)
            }
            .frame(maxHeight: .infinity)
            .contentShape(Rectangle())
            .gesture(DragGesture(minimumDistance: 0).onEnded { value in
                guard current else { return }
                let target = total * min(1, max(0, value.location.x / geo.size.width))
                player.time = target
                player.seek(to: target)
            })
        }
        .frame(height: 14)
    }

    private var welcome: some View {
        VStack(spacing: 18) {
            BunnifyMark(size: 88)
            Text(genre == "Hot Now" ? "No tracks yet" : "No \(genre) tracks yet")
                .font(.title2.bold())
            Text("Record in the Studio and press Publish. Your track will appear here.")
                .multilineTextAlignment(.center)
                .foregroundStyle(.white.opacity(0.65))
            Button { app.studioShown = true } label: {
                pill("Create", back: Theme.brand, front: .white)
            }
        }
        .foregroundStyle(.white)
        .padding(32)
        .frame(maxWidth: .infinity, maxHeight: .infinity)
    }

    // MARK: Sheets

    @ViewBuilder
    private func sheet(_ panel: Panel) -> some View {
        switch panel {
        case .search:
            VStack(spacing: 12) {
                TextField("Search…", text: $query)
                    .autocorrectionDisabled()
                    .padding(12)
                    .background(Theme.panel2, in: RoundedRectangle(cornerRadius: 10))
                List(results) { item in
                    Button {
                        genre = "Hot Now"
                        position = item.id
                        self.panel = nil
                    } label: {
                        VStack(alignment: .leading) {
                            Text(item.track.title).foregroundStyle(.white)
                            Text(item.author).font(.caption).foregroundStyle(Theme.fg2)
                        }
                    }
                    .listRowBackground(Color.clear)
                }
                .listStyle(.plain)
            }
            .padding(.horizontal, 16)
        case .membership:
            VStack(spacing: 14) {
                BunnifyMark(size: 72)
                Text("Bunnify Membership").font(.title2.bold())
                Text("Coming soon. Everything in the app is free for now.")
                    .foregroundStyle(Theme.fg2)
                    .multilineTextAlignment(.center)
            }
            .padding(30)
            .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .top)
        case .comments(let id):
            comments(id)
        case .profile(let name):
            NavigationStack { ProfileView(username: name) }
        }
    }

    private var results: [HomeItem] {
        let text = query.trimmingCharacters(in: .whitespaces).lowercased()
        if text.isEmpty { return items }
        return items.filter {
            $0.track.title.lowercased().contains(text) || $0.author.lowercased().contains(text)
                || $0.caption.lowercased().contains(text)
        }
    }

    private func comments(_ id: String) -> some View {
        let item = items.first { $0.id == id }
        let rows: [(name: String, text: String)] = item?.local?.comments.map { ("You", $0) }
            ?? item?.post?.comments.map { ($0.author?.display_name ?? "Artist", $0.body) } ?? []
        return VStack(alignment: .leading, spacing: 12) {
            Text("Comments").font(.title3.bold())
            ScrollView {
                VStack(alignment: .leading, spacing: 10) {
                    if rows.isEmpty { Text("No comments yet.").foregroundStyle(Theme.fg2) }
                    ForEach(rows.indices, id: \.self) { i in
                        VStack(alignment: .leading, spacing: 2) {
                            Text(rows[i].name).font(.caption.bold())
                            Text(rows[i].text)
                        }
                    }
                }
                .frame(maxWidth: .infinity, alignment: .leading)
            }
            HStack {
                TextField("Add a comment", text: $comment)
                    .padding(10)
                    .background(Theme.panel2, in: RoundedRectangle(cornerRadius: 10))
                Button("Send") { Task { await send(id) } }
                    .disabled(comment.trimmingCharacters(in: .whitespaces).isEmpty)
            }
        }
        .padding(16)
    }

    // MARK: Data

    private func load() async {
        var list: [HomeItem] = LocalPublications.all().map(Self.item)
        error = nil
        if app.userID != nil && Config.isConfigured {
            do {
                var seen = Set<String>()
                for post in try await API.feed(search: "") {
                    guard let track = post.track, !seen.contains(track.id) else { continue }
                    seen.insert(track.id)
                    list.append(HomeItem(
                        id: post.id, track: track, author: post.author?.display_name ?? "Artist",
                        username: post.author?.username, authorID: post.author_id,
                        avatarPath: post.author?.avatar_url, date: Format.timeAgo(post.created_at),
                        caption: post.body, likes: post.likeCount, liked: post.likedByMe, post: post))
                }
                for track in try await API.latestTracks() where !seen.contains(track.id) {
                    list.append(HomeItem(
                        id: track.id, track: track, author: track.owner?.display_name ?? "Artist",
                        username: track.owner?.username, authorID: track.owner_id,
                        avatarPath: track.owner?.avatar_url, date: Format.timeAgo(track.created_at),
                        caption: track.description ?? "", likes: track.likeCount, liked: track.likedByMe))
                }
            } catch is CancellationError {
                return
            } catch {
                self.error = error.localizedDescription
            }
        }
        items = list
    }

    static func item(_ local: LocalPublication) -> HomeItem {
        let date = ISO8601DateFormatter().string(from: local.date)
        let track = TrackItem(
            id: "local-" + local.id, owner_id: "local", title: local.title,
            genre: local.genre.isEmpty ? nil : local.genre, description: local.caption,
            audio_path: LocalPublications.url(local.audioFile).absoluteString,
            cover_url: LocalPublications.url(local.coverFile).absoluteString,
            duration_seconds: local.duration, created_at: date, owner: nil, track_likes: nil,
            likedByMe: local.liked)
        return HomeItem(id: track.id, track: track, author: "You", date: Format.timeAgo(date),
                        caption: local.caption, likes: local.liked ? 1 : 0, liked: local.liked, local: local)
    }

    private func toggleLike(_ item: HomeItem) async {
        guard let i = items.firstIndex(where: { $0.id == item.id }) else { return }
        let new = !item.liked
        items[i].liked = new
        items[i].likes += new ? 1 : -1
        if let local = item.local {
            LocalPublications.update(local.id) { $0.liked = new }
            return
        }
        do {
            if let post = item.post { try await API.setPostLike(post.id, liked: new) }
            else { try await API.setTrackLike(item.track.id, liked: new) }
        } catch {
            self.error = error.localizedDescription
            await load()
        }
    }

    private func toggleFollow(_ id: String) async {
        let new = !following.contains(id)
        if new { following.insert(id) } else { following.remove(id) }
        do {
            try await API.setFollow(id, following: new)
        } catch {
            if new { following.remove(id) } else { following.insert(id) }
            self.error = error.localizedDescription
        }
    }

    private func send(_ id: String) async {
        guard let item = items.first(where: { $0.id == id }) else { return }
        let text = comment.trimmingCharacters(in: .whitespaces)
        comment = ""
        if let local = item.local {
            LocalPublications.update(local.id) { $0.comments.append(text) }
        } else if let post = item.post {
            do {
                try await API.addComment(post.id, body: text)
            } catch {
                self.error = error.localizedDescription
            }
        }
        await load()
    }

    private func delete(_ item: HomeItem) async {
        if player.current?.id == item.track.id { player.stop() }
        do {
            if let local = item.local { LocalPublications.delete(local.id) }
            else if let post = item.post { try await API.deletePost(post.id) }
            else { try await API.deleteTrack(item.track) }
        } catch {
            self.error = error.localizedDescription
        }
        await load()
    }
}

/// The white tab bar under every main page.
struct BottomBar: View {
    @EnvironmentObject var app: AppState

    var body: some View {
        HStack(spacing: 0) {
            tab(.home, "Home") { Image(systemName: app.tab == .home ? "house.fill" : "house") }
            tab(.feed, "Feed") { Image(systemName: app.tab == .feed ? "square.stack.fill" : "square.stack") }
            Button { app.studioShown = true } label: {
                Image(systemName: "plus")
                    .font(.system(size: 18, weight: .bold))
                    .foregroundStyle(.white)
                    .frame(width: 32, height: 32)
                    .background(Theme.brand, in: Circle())
                    .frame(maxWidth: .infinity, minHeight: 52)
                    .contentShape(Rectangle())
            }
            .accessibilityLabel("Create")
            tab(.notifications, "Notifications") {
                Image(systemName: app.tab == .notifications ? "bell.fill" : "bell")
            }
            tab(.library, "Library") {
                ZStack {
                    Image(systemName: app.tab == .library ? "folder.fill" : "folder")
                    Image(systemName: "music.note")
                        .font(.system(size: 10, weight: .bold))
                        .foregroundStyle(app.tab == .library ? Color.white : Color(white: 0.14))
                        .offset(y: 2)
                }
            }
        }
        .frame(height: 52)
        .background(Color.white)
    }

    private func tab<Icon: View>(_ target: AppTab, _ name: String, @ViewBuilder icon: () -> Icon) -> some View {
        Button { app.tab = target } label: {
            icon()
                .font(.system(size: 21))
                .foregroundStyle(Color(white: 0.14))
                .frame(maxWidth: .infinity, minHeight: 52)
                .contentShape(Rectangle())
        }
        .accessibilityLabel(name)
    }
}
