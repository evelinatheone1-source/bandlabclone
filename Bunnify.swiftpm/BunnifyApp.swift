import SwiftUI
import Combine
import AVFoundation

@main
struct BunnifyApp: App {
    @StateObject private var app = AppState()
    @StateObject private var player = PlayerController()
    @State private var splash = true

    var body: some Scene {
        WindowGroup {
            ZStack {
                RootView()
                    .environmentObject(app)
                    .environmentObject(player)
                if splash {
                    SplashView { withAnimation(.easeOut(duration: 0.35)) { splash = false } }
                        .transition(.opacity)
                        .zIndex(1)
                }
            }
            .preferredColorScheme(.dark)
            .tint(Theme.brand)
        }
    }
}

@MainActor
final class AppState: ObservableObject {
    @Published var userID: String? = nil
    @Published var profile: Profile? = nil
    @Published var loadError: String? = nil

    init() {
        userID = Supabase.shared.userID
    }

    func loadProfile() async {
        guard let userID else { return }
        loadError = nil
        do {
            profile = try await API.profile(id: userID)
            if profile == nil { loadError = "Your profile was not found." }
        } catch {
            if Supabase.shared.userID == nil { self.userID = nil }
            loadError = error.localizedDescription
        }
    }

    func signedIn() {
        userID = Supabase.shared.userID
    }

    func signOut() async {
        await Supabase.shared.signOut()
        profile = nil
        userID = nil
    }
}

struct RootView: View {
    @EnvironmentObject var app: AppState
    @EnvironmentObject var player: PlayerController

    var body: some View {
        if app.userID == nil {
            AuthView()
        } else {
            MainTabs()
                .task(id: app.userID) { await app.loadProfile() }
                .onDisappear { player.stop() }
        }
    }
}

struct MainTabs: View {
    @EnvironmentObject var app: AppState
    @EnvironmentObject var player: PlayerController
    @State var showStudio = false

    var body: some View {
        TabView {
            tab { HomeView(openStudio: openStudio) }
                .tabItem { Label("Home", systemImage: "house.fill") }
            tab { FeedView() }
                .tabItem { Label("Feed", systemImage: "dot.radiowaves.up.forward") }
            tab { LibraryView(openStudio: openStudio) }
                .tabItem { Label("Library", systemImage: "music.note.list") }
            tab { MyProfileView() }
                .tabItem { Label("Profile", systemImage: "person.crop.circle") }
        }
        .onReceive(NotificationCenter.default.publisher(for: .AVPlayerItemDidPlayToEndTime)
            .receive(on: DispatchQueue.main)) { _ in player.next() }
        .fullScreenCover(isPresented: $showStudio) {
            StudioView(userID: app.userID)
        }
    }

    private func openStudio() {
        player.stop()
        showStudio = true
    }

    private func tab<Content: View>(@ViewBuilder content: () -> Content) -> some View {
        NavigationStack {
            content()
                .navigationDestination(for: ProfileRoute.self) { route in
                    ProfileView(username: route.username)
                }
        }
        .safeAreaInset(edge: .bottom, spacing: 0) { MiniPlayer() }
    }
}

struct ProfileRoute: Hashable {
    let username: String
}
