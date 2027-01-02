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
            PhoneFrame {
                ZStack {
                    RootView()
                    if splash {
                        SplashView { withAnimation(.easeOut(duration: 0.35)) { splash = false } }
                            .transition(.opacity)
                            .zIndex(1)
                    }
                }
            }
            .environmentObject(app)
            .environmentObject(player)
            .preferredColorScheme(.dark)
            .tint(Theme.brand)
        }
    }
}

enum AppTab {
    case home, feed, notifications, library, profile
}

@MainActor
final class AppState: ObservableObject {
    @Published var userID: String? = nil
    @Published var profile: Profile? = nil
    @Published var loadError: String? = nil
    @Published var tab: AppTab = .home
    @Published var studioShown = false
    @Published var authShown = false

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
        authShown = false
    }

    func signOut() async {
        await Supabase.shared.signOut()
        profile = nil
        userID = nil
        tab = .home
    }
}

struct RootView: View {
    @EnvironmentObject var app: AppState
    @EnvironmentObject var player: PlayerController

    var body: some View {
        VStack(spacing: 0) {
            Group {
                switch app.tab {
                case .home: HomeFeed()
                case .feed: stack { signedIn { FeedView() } }
                case .notifications: stack { signedIn { NotificationsView() } }
                case .library: stack { LibraryView() }
                case .profile: stack { signedIn { MyProfileView() } }
                }
            }
            .frame(maxWidth: .infinity, maxHeight: .infinity)
            BottomBar()
        }
        .background(Theme.ink)
        .task(id: app.userID) { await app.loadProfile() }
        .onReceive(NotificationCenter.default.publisher(for: .AVPlayerItemDidPlayToEndTime)
            .receive(on: DispatchQueue.main)) { _ in player.next() }
        .phoneSheet(isPresented: $app.authShown, fraction: 1) {
            AuthView(openStudio: { openStudio() })
        }
        .phoneSheet(isPresented: $app.studioShown, fraction: 1) {
            StudioView(userID: app.userID)
        }
        .onChange(of: app.studioShown) { _, shown in if shown { player.stop() } }
        .onChange(of: app.userID) { _, _ in player.stop() }
    }

    private func openStudio() {
        app.studioShown = true
    }

    private func stack<Content: View>(@ViewBuilder content: () -> Content) -> some View {
        NavigationStack {
            content()
                .navigationDestination(for: ProfileRoute.self) { route in
                    ProfileView(username: route.username)
                }
        }
        .safeAreaInset(edge: .bottom, spacing: 0) { MiniPlayer() }
    }

    @ViewBuilder
    private func signedIn<Content: View>(@ViewBuilder content: () -> Content) -> some View {
        if app.userID == nil {
            VStack(spacing: 16) {
                BunnifyMark(size: 64)
                Text("Log in to see this page.").foregroundStyle(Theme.fg2)
                Button("Log in or sign up") { app.authShown = true }
                    .buttonStyle(.borderedProminent)
            }
            .frame(maxWidth: .infinity, maxHeight: .infinity)
            .background(Theme.ink)
        } else {
            content()
        }
    }
}

struct ProfileRoute: Hashable {
    let username: String
}
