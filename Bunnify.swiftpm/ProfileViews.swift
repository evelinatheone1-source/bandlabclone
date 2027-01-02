import SwiftUI
import PhotosUI
import AVFoundation
import UniformTypeIdentifiers

struct MyProfileView: View {
    @EnvironmentObject var app: AppState

    var body: some View {
        if let profile = app.profile {
            ProfileView(username: profile.username)
                .id(profile.username)
                .toolbar {
                    NavigationLink {
                        SettingsView(profile: profile)
                    } label: {
                        Image(systemName: "gearshape")
                    }
                }
        } else if let error = app.loadError {
            VStack(spacing: 12) {
                Text(error).multilineTextAlignment(.center)
                Button("Try again") { Task { await app.loadProfile() } }
                Button("Sign out", role: .destructive) { Task { await app.signOut() } }
            }
            .padding()
        } else {
            ProgressView()
        }
    }
}

struct ProfileView: View {
    let username: String
    @EnvironmentObject var app: AppState
    @State var profile: Profile? = nil
    @State var stats = ProfileStats()
    @State var tracks: [TrackItem] = []
    @State var posts: [PostItem] = []
    @State var following = false
    @State var error: String? = nil

    var body: some View {
        ScrollView {
            LazyVStack(alignment: .leading, spacing: 12) {
                if let error { Text(error).foregroundStyle(Theme.amber) }
                if let profile {
                    header(profile)
                    if !tracks.isEmpty {
                        Text("Tracks").font(.headline)
                        ForEach(tracks) { TrackRow(track: $0, queue: tracks) }
                    }
                    if !posts.isEmpty {
                        Text("Posts").font(.headline).padding(.top, 8)
                        ForEach(posts) { PostCard(post: $0, reload: load) }
                    }
                } else if error == nil {
                    ProgressView().frame(maxWidth: .infinity)
                }
            }
            .padding(14)
        }
        .background(Theme.ink)
        .navigationTitle("@\(username)")
        .navigationBarTitleDisplayMode(.inline)
        .refreshable { await load() }
        .task { await load() }
    }

    @ViewBuilder
    private func header(_ profile: Profile) -> some View {
        if let url = Supabase.shared.mediaURL(profile.cover_url) {
            Color.clear
                .frame(height: 130)
                .overlay { AsyncImage(url: url) { $0.resizable().scaledToFill() } placeholder: { Theme.panel2 } }
                .clipShape(RoundedRectangle(cornerRadius: 16))
        }
        HStack {
            Avatar(name: profile.display_name, path: profile.avatar_url, size: 76)
            VStack(alignment: .leading) {
                Text(profile.display_name).font(.title2.bold())
                Text("@\(profile.username)").foregroundStyle(Theme.fg2)
            }
            Spacer()
            if profile.id != app.userID {
                Button(following ? "Following" : "Follow") { Task { await toggleFollow(profile.id) } }
                    .buttonStyle(.borderedProminent)
                    .tint(following ? Theme.panel2 : Theme.brand)
            }
        }
        if let bio = profile.bio { Text(bio) }
        Text(details(profile))
            .font(.caption).foregroundStyle(Theme.fg2)
        HStack(spacing: 20) {
            stat(stats.followers, "Followers")
            stat(stats.following, "Following")
            stat(stats.tracks, "Tracks")
            stat(stats.posts, "Posts")
        }
    }

    private func details(_ profile: Profile) -> String {
        var parts: [String] = []
        if let location = profile.location { parts.append(location) }
        if let genre = profile.favorite_genre { parts.append(genre) }
        if let inspired = profile.inspired_by { parts.append("Inspired by " + inspired) }
        return parts.joined(separator: " · ")
    }

    private func stat(_ value: Int, _ label: String) -> some View {
        VStack {
            Text(Format.count(value)).bold()
            Text(label).font(.caption).foregroundStyle(Theme.fg2)
        }
    }

    private func load() async {
        do {
            guard let found = try await API.profile(username: username) else {
                error = "Artist not found."
                return
            }
            stats = try await API.stats(found.id)
            tracks = try await API.tracks(owner: found.id)
            posts = try await API.posts(author: found.id)
            following = try await API.isFollowing(found.id)
            profile = found
            error = nil
        } catch is CancellationError {
        } catch {
            self.error = error.localizedDescription
        }
    }

    private func toggleFollow(_ id: String) async {
        let new = !following
        following = new
        stats.followers += new ? 1 : -1
        do {
            try await API.setFollow(id, following: new)
        } catch {
            following = !new
            stats.followers += new ? -1 : 1
        }
    }
}

struct SettingsView: View {
    @State var profile: Profile
    @EnvironmentObject var app: AppState
    @State var avatarPick: PhotosPickerItem? = nil
    @State var coverPick: PhotosPickerItem? = nil
    @State var password = ""
    @State var confirm = ""
    @State var message: String? = nil
    @State var busy = false

    var body: some View {
        Form {
            Section("Photos") {
                PhotosPicker(selection: $avatarPick, matching: .images) {
                    HStack {
                        Avatar(name: profile.display_name, path: profile.avatar_url)
                        Text("Change profile photo")
                    }
                }
                PhotosPicker("Change cover photo", selection: $coverPick, matching: .images)
            }
            Section("Profile") {
                TextField("Display name", text: $profile.display_name)
                TextField("Username", text: $profile.username)
                    .textInputAutocapitalization(.never)
                    .autocorrectionDisabled()
                TextField("Bio", text: optional(\.bio), axis: .vertical)
                TextField("Location", text: optional(\.location))
                TextField("Favorite genre", text: optional(\.favorite_genre))
                TextField("Inspired by", text: optional(\.inspired_by))
                Button("Save profile") { Task { await save() } }.disabled(busy)
            }
            Section("Password") {
                SecureField("New password", text: $password)
                SecureField("Repeat password", text: $confirm)
                Button("Change password") { Task { await changePassword() } }.disabled(busy)
            }
            if let message { Text(message).foregroundStyle(Theme.amber) }
            Section {
                Button("Sign out", role: .destructive) { Task { await app.signOut() } }
            }
        }
        .navigationTitle("Settings")
        .onChange(of: avatarPick) { _, item in Task { await upload(item, kind: "avatar") } }
        .onChange(of: coverPick) { _, item in Task { await upload(item, kind: "cover") } }
    }

    private func optional(_ key: WritableKeyPath<Profile, String?>) -> Binding<String> {
        Binding(get: { profile[keyPath: key] ?? "" }, set: { profile[keyPath: key] = $0 })
    }

    private func upload(_ item: PhotosPickerItem?, kind: String) async {
        guard let item else { return }
        busy = true
        defer { busy = false }
        do {
            guard let raw = try await item.loadTransferable(type: Data.self),
                  let image = UIImage(data: raw) else { throw AppError("Could not read that image.") }
            let scale = min(1, 1600 / max(image.size.width, image.size.height))
            let size = CGSize(width: image.size.width * scale, height: image.size.height * scale)
            let format = UIGraphicsImageRendererFormat()
            format.scale = 1
            let jpeg = UIGraphicsImageRenderer(size: size, format: format).jpegData(withCompressionQuality: 0.85) { _ in
                image.draw(in: CGRect(origin: .zero, size: size))
            }
            let path = "\(try API.me())/\(kind)/\(UUID().uuidString.lowercased()).jpg"
            try await Supabase.shared.upload(path: path, data: jpeg, contentType: "image/jpeg")
            if kind == "avatar" { profile.avatar_url = path } else { profile.cover_url = path }
            message = "Photo uploaded. Tap Save profile."
        } catch {
            message = error.localizedDescription
        }
    }

    private func save() async {
        let name = profile.username.lowercased()
        guard !profile.display_name.isEmpty else { message = "Display name is required."; return }
        guard name.range(of: "^[a-z0-9_]{3,24}$", options: .regularExpression) != nil else {
            message = "Username: 3-24 lowercase letters, numbers or underscores."
            return
        }
        busy = true
        defer { busy = false }
        do {
            try await API.updateProfile(profile)
            await app.loadProfile()
            message = "Profile saved."
        } catch {
            message = error.localizedDescription
        }
    }

    private func changePassword() async {
        guard password.count >= 8 else { message = "Password must be at least 8 characters."; return }
        guard password == confirm else { message = "Passwords do not match."; return }
        busy = true
        defer { busy = false }
        do {
            try await Supabase.shared.changePassword(password)
            password = ""
            confirm = ""
            message = "Password updated."
        } catch {
            message = error.localizedDescription
        }
    }
}

struct LibraryView: View {
    enum Tab: String, CaseIterable { case mine = "My tracks", liked = "Liked", following = "Following" }

    @EnvironmentObject var app: AppState
    @EnvironmentObject var player: PlayerController
    @State var published: [LocalPublication] = []
    @State var tab: Tab = .mine
    @State var tracks: [TrackItem] = []
    @State var artists: [ProfileSummary] = []
    @State var error: String? = nil
    @State var showUpload = false

    var body: some View {
        List {
            Picker("Section", selection: $tab) {
                ForEach(Tab.allCases, id: \.self) { Text($0.rawValue) }
            }
            .pickerStyle(.segmented)
            if let error { Text(error).foregroundStyle(Theme.amber) }
            if tab == .mine && !published.isEmpty {
                Section("On this phone") {
                    let queue = published.map { HomeFeed.item($0).track }
                    ForEach(queue) { track in
                        Button { player.play(track, in: queue) } label: {
                            HStack {
                                Image(systemName: player.current?.id == track.id && player.isPlaying
                                      ? "pause.fill" : "play.fill")
                                Text(track.title).foregroundStyle(.white)
                                Spacer()
                                Text(Format.duration(track.duration_seconds)).foregroundStyle(Theme.fg2)
                            }
                        }
                    }
                    .onDelete { offsets in
                        for i in offsets { LocalPublications.delete(published[i].id) }
                        published = LocalPublications.all()
                    }
                }
            }
            if app.userID == nil {
                Button("Log in to see your cloud library") { app.authShown = true }
            } else if tab == .following {
                ForEach(artists) { artist in
                    NavigationLink(value: ProfileRoute(username: artist.username)) {
                        HStack {
                            Avatar(name: artist.display_name, path: artist.avatar_url)
                            Text(artist.display_name)
                        }
                    }
                }
            } else {
                ForEach(tracks) { track in
                    TrackRow(track: track, queue: tracks)
                        .swipeActions {
                            if tab == .mine {
                                Button("Delete", role: .destructive) { Task { await delete(track) } }
                            }
                        }
                }
                if tracks.isEmpty && (tab != .mine || published.isEmpty) {
                    Text("No tracks yet.").foregroundStyle(Theme.fg2)
                }
            }
        }
        .navigationTitle("Library")
        .toolbar {
            Button { app.tab = .profile } label: { Image(systemName: "person.crop.circle") }
            if app.userID != nil {
                Button { showUpload = true } label: { Image(systemName: "square.and.arrow.up") }
            }
            Button { app.studioShown = true } label: { Image(systemName: "plus") }
        }
        .phoneSheet(isPresented: $showUpload, fraction: 0.92,
                    onDismiss: { Task { await load() } }) { UploadTrackView() }
        .onAppear { published = LocalPublications.all() }
        .onChange(of: app.studioShown) { _, open in if !open { published = LocalPublications.all() } }
        .refreshable { await load() }
        .task(id: tab) { await load() }
    }

    private func load() async {
        guard app.userID != nil else { tracks = []; artists = []; return }
        do {
            switch tab {
            case .mine: tracks = try await API.tracks(owner: try API.me())
            case .liked: tracks = try await API.likedTracks()
            case .following: artists = try await API.following()
            }
            error = nil
        } catch is CancellationError {
        } catch {
            self.error = error.localizedDescription
        }
    }

    private func delete(_ track: TrackItem) async {
        do {
            try await API.deleteTrack(track)
            await load()
        } catch {
            self.error = error.localizedDescription
        }
    }
}

struct UploadTrackView: View {
    @Environment(\.phoneDismiss) var dismiss
    @State var title = ""
    @State var genre = ""
    @State var about = ""
    @State var file: URL? = nil
    @State var picking = false
    @State var busy = false
    @State var message: String? = nil

    var body: some View {
        NavigationStack {
            Form {
                Button(file?.lastPathComponent ?? "Choose audio file") { picking = true }
                TextField("Title", text: $title)
                TextField("Genre", text: $genre)
                TextField("Description", text: $about, axis: .vertical)
                if let message { Text(message).foregroundStyle(Theme.amber) }
                Button(busy ? "Uploading…" : "Upload") { Task { await upload() } }
                    .disabled(busy || file == nil || title.isEmpty)
            }
            .navigationTitle("Upload track")
            .toolbar { Button("Cancel") { dismiss() } }
            .fileImporter(isPresented: $picking, allowedContentTypes: [.audio]) { result in
                if case .success(let url) = result {
                    file = url
                    if title.isEmpty { title = url.deletingPathExtension().lastPathComponent }
                }
            }
        }
    }

    private func upload() async {
        guard let file else { return }
        busy = true
        defer { busy = false }
        let access = file.startAccessingSecurityScopedResource()
        defer { if access { file.stopAccessingSecurityScopedResource() } }
        do {
            let data = try Data(contentsOf: file)
            guard data.count <= 50 * 1024 * 1024 else { throw AppError("The file must be 50 MB or smaller.") }
            let audio = try AVAudioFile(forReading: file)
            let seconds = Double(audio.length) / audio.processingFormat.sampleRate
            try await API.publishTrack(title: title, genre: genre, description: about, audio: data,
                                       fileExtension: file.pathExtension.lowercased(), duration: seconds)
            dismiss()
        } catch {
            message = error.localizedDescription
        }
    }
}
