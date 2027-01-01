import SwiftUI

struct TrackRow: View {
    let track: TrackItem
    let queue: [TrackItem]
    @EnvironmentObject var player: PlayerController
    @State var liked = false
    @State var likes = 0

    var body: some View {
        HStack(spacing: 12) {
            Button { player.play(track, in: queue) } label: {
                ZStack {
                    Theme.panel2
                    if let url = Supabase.shared.mediaURL(track.cover_url) {
                        AsyncImage(url: url) { $0.resizable().scaledToFill() } placeholder: { Color.clear }
                    }
                    Image(systemName: player.current?.id == track.id && player.isPlaying ? "pause.fill" : "play.fill")
                        .foregroundStyle(.white)
                        .shadow(radius: 3)
                }
                .frame(width: 52, height: 52)
                .clipShape(RoundedRectangle(cornerRadius: 10))
            }
            VStack(alignment: .leading, spacing: 2) {
                Text(track.title)
                    .font(.subheadline.bold())
                    .foregroundStyle(player.current?.id == track.id ? Theme.brand : .white)
                    .lineLimit(1)
                Text(subtitle)
                    .font(.caption).foregroundStyle(Theme.fg2).lineLimit(1)
            }
            Spacer()
            Button { Task { await toggleLike() } } label: {
                Label(Format.count(likes), systemImage: liked ? "heart.fill" : "heart")
                    .font(.caption)
                    .foregroundStyle(liked ? Theme.brand : Theme.fg2)
            }
        }
        .buttonStyle(.borderless)
        .onAppear { liked = track.likedByMe; likes = track.likeCount }
    }

    private var subtitle: String {
        var parts: [String] = []
        if let name = track.owner?.display_name { parts.append(name) }
        if let genre = track.genre { parts.append(genre) }
        parts.append(Format.duration(track.duration_seconds))
        return parts.joined(separator: " · ")
    }

    private func toggleLike() async {
        let new = !liked
        liked = new
        likes += new ? 1 : -1
        do {
            try await API.setTrackLike(track.id, liked: new)
        } catch {
            liked = !new
            likes += new ? -1 : 1
        }
    }
}

struct PostCard: View {
    let post: PostItem
    let reload: @MainActor () async -> Void
    @EnvironmentObject var app: AppState
    @State var liked = false
    @State var likes = 0
    @State var showComments = false
    @State var comment = ""
    @State var error: String? = nil

    var body: some View {
        VStack(alignment: .leading, spacing: 10) {
            HStack {
                if let author = post.author {
                    NavigationLink(value: ProfileRoute(username: author.username)) {
                        HStack {
                            Avatar(name: author.display_name, path: author.avatar_url)
                            VStack(alignment: .leading) {
                                Text(author.display_name).font(.subheadline.bold()).foregroundStyle(.white)
                                Text("@\(author.username) · \(Format.timeAgo(post.created_at))")
                                    .font(.caption).foregroundStyle(Theme.fg2)
                            }
                        }
                    }
                }
                Spacer()
                if post.author_id == app.userID {
                    Menu {
                        Button("Delete post", role: .destructive) {
                            Task {
                                do { try await API.deletePost(post.id); await reload() }
                                catch { self.error = error.localizedDescription }
                            }
                        }
                    } label: {
                        Image(systemName: "ellipsis").padding(8)
                    }
                }
            }
            Text(post.body)
            if let track = post.track {
                TrackRow(track: track, queue: [track])
                    .padding(10)
                    .background(Theme.panel2, in: RoundedRectangle(cornerRadius: 12))
            }
            HStack(spacing: 24) {
                Button { Task { await toggleLike() } } label: {
                    Label(Format.count(likes), systemImage: liked ? "heart.fill" : "heart")
                        .foregroundStyle(liked ? Theme.brand : Theme.fg2)
                }
                Button { showComments.toggle() } label: {
                    Label(Format.count(post.comments.count), systemImage: "bubble.left")
                        .foregroundStyle(Theme.fg2)
                }
            }
            .font(.subheadline)

            if showComments {
                ForEach(post.comments) { item in
                    HStack(alignment: .top) {
                        Avatar(name: item.author?.display_name ?? "?", path: item.author?.avatar_url, size: 28)
                        VStack(alignment: .leading) {
                            Text(item.author?.display_name ?? "Artist").font(.caption.bold())
                            Text(item.body).font(.subheadline)
                        }
                    }
                }
                HStack {
                    TextField("Add a comment", text: $comment)
                        .textFieldStyle(.roundedBorder)
                    Button("Send") { Task { await send() } }
                        .disabled(comment.trimmingCharacters(in: .whitespaces).isEmpty)
                }
            }
            if let error { Text(error).font(.caption).foregroundStyle(Theme.amber) }
        }
        .buttonStyle(.borderless)
        .padding(14)
        .background(Theme.panel, in: RoundedRectangle(cornerRadius: 16))
        .onAppear { liked = post.likedByMe; likes = post.likeCount }
    }

    private func toggleLike() async {
        let new = !liked
        liked = new
        likes += new ? 1 : -1
        do {
            try await API.setPostLike(post.id, liked: new)
        } catch {
            liked = !new
            likes += new ? -1 : 1
        }
    }

    private func send() async {
        do {
            try await API.addComment(post.id, body: comment.trimmingCharacters(in: .whitespaces))
            comment = ""
            await reload()
        } catch {
            self.error = error.localizedDescription
        }
    }
}

struct FeedView: View {
    @State var posts: [PostItem] = []
    @State var myTracks: [TrackItem] = []
    @State var search = ""
    @State var draft = ""
    @State var attached: TrackItem? = nil
    @State var error: String? = nil

    var body: some View {
        ScrollView {
            LazyVStack(spacing: 12) {
                composer
                if let error { Text(error).font(.footnote).foregroundStyle(Theme.amber) }
                ForEach(posts) { post in
                    PostCard(post: post, reload: load)
                }
                if posts.isEmpty && error == nil {
                    Text("No posts yet.").foregroundStyle(Theme.fg2).padding(.top, 30)
                }
            }
            .padding(12)
        }
        .background(Theme.ink)
        .navigationTitle("Feed")
        .searchable(text: $search, prompt: "Search posts, tracks, artists")
        .onSubmit(of: .search) { Task { await load() } }
        .onChange(of: search) { _, value in if value.isEmpty { Task { await load() } } }
        .refreshable { await load() }
        .task { await load() }
    }

    private var composer: some View {
        VStack(alignment: .leading, spacing: 8) {
            TextField("Share what you're working on…", text: $draft, axis: .vertical)
                .lineLimit(1...5)
            HStack {
                Menu {
                    Button("No track") { attached = nil }
                    ForEach(myTracks) { track in
                        Button(track.title) { attached = track }
                    }
                } label: {
                    Label(attached?.title ?? "Attach track", systemImage: "music.note")
                        .font(.subheadline).lineLimit(1)
                }
                Spacer()
                Button("Post") { Task { await publish() } }
                    .buttonStyle(.borderedProminent)
                    .disabled(draft.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty)
            }
        }
        .padding(14)
        .background(Theme.panel, in: RoundedRectangle(cornerRadius: 16))
    }

    private func load() async {
        do {
            posts = try await API.feed(search: search)
            myTracks = try await API.tracks(owner: try API.me())
            error = nil
        } catch is CancellationError {
        } catch {
            self.error = error.localizedDescription
        }
    }

    private func publish() async {
        do {
            try await API.createPost(body: draft.trimmingCharacters(in: .whitespacesAndNewlines),
                                     trackID: attached?.id)
            draft = ""
            attached = nil
            await load()
        } catch {
            self.error = error.localizedDescription
        }
    }
}

struct HomeView: View {
    let openStudio: () -> Void
    @EnvironmentObject var app: AppState
    @State var tracks: [TrackItem] = []
    @State var artists: [ProfileSummary] = []
    @State var unread = 0
    @State var error: String? = nil

    var body: some View {
        List {
            Section {
                Button(action: openStudio) {
                    Label("Create in Studio", systemImage: "plus.circle.fill")
                        .font(.headline)
                        .frame(maxWidth: .infinity, minHeight: 36)
                }
                .buttonStyle(.borderedProminent)
                .listRowBackground(Color.clear)
            }
            if let message = error ?? app.loadError {
                Text(message).font(.footnote).foregroundStyle(Theme.amber)
            }
            Section("New tracks") {
                if tracks.isEmpty { Text("Nothing here yet.").foregroundStyle(Theme.fg2) }
                ForEach(tracks) { TrackRow(track: $0, queue: tracks) }
            }
            if !artists.isEmpty {
                Section("Artists to follow") {
                    ForEach(artists) { artist in
                        NavigationLink(value: ProfileRoute(username: artist.username)) {
                            HStack {
                                Avatar(name: artist.display_name, path: artist.avatar_url)
                                VStack(alignment: .leading) {
                                    Text(artist.display_name).bold()
                                    Text("@\(artist.username)").font(.caption).foregroundStyle(Theme.fg2)
                                }
                            }
                        }
                    }
                }
            }
        }
        .scrollContentBackground(.hidden)
        .background(Theme.ink)
        .navigationTitle("Bunnify")
        .toolbar {
            NavigationLink {
                NotificationsView()
            } label: {
                Image(systemName: unread > 0 ? "bell.badge.fill" : "bell")
            }
        }
        .refreshable { await load() }
        .task(id: app.profile?.notifications_read_at) { await load() }
    }

    private func load() async {
        do {
            tracks = try await API.latestTracks()
            artists = try await API.suggestedArtists()
            unread = try await API.notifications(readAt: app.profile?.notifications_read_at)
                .filter(\.unread).count
            error = nil
        } catch is CancellationError {
        } catch {
            self.error = error.localizedDescription
        }
    }
}

struct NotificationsView: View {
    @EnvironmentObject var app: AppState
    @State var items: [NotificationItem] = []
    @State var error: String? = nil

    var body: some View {
        List {
            if let error { Text(error).foregroundStyle(Theme.amber) }
            if items.isEmpty && error == nil { Text("No notifications yet.").foregroundStyle(Theme.fg2) }
            ForEach(items) { item in
                NavigationLink(value: ProfileRoute(username: item.actor.username)) {
                    HStack(alignment: .top) {
                        Avatar(name: item.actor.display_name, path: item.actor.avatar_url)
                        VStack(alignment: .leading, spacing: 2) {
                            Text("\(item.actor.display_name) \(item.text)").font(.subheadline)
                            if let context = item.context {
                                Text(context).font(.caption).foregroundStyle(Theme.fg2).lineLimit(2)
                            }
                            Text(Format.timeAgo(item.createdAt)).font(.caption2).foregroundStyle(Theme.fg3)
                        }
                        if item.unread { Circle().fill(Theme.brand).frame(width: 8, height: 8) }
                    }
                }
            }
        }
        .navigationTitle("Notifications")
        .toolbar {
            Button("Mark read") {
                Task {
                    do {
                        try await API.markNotificationsRead()
                        await app.loadProfile()
                        await load()
                    } catch {
                        self.error = error.localizedDescription
                    }
                }
            }
        }
        .task { await load() }
    }

    private func load() async {
        do {
            items = try await API.notifications(readAt: app.profile?.notifications_read_at)
        } catch is CancellationError {
        } catch {
            self.error = error.localizedDescription
        }
    }
}
