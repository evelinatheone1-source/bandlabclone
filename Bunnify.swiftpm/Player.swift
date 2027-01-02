import SwiftUI
import AVFoundation

/// Plays published tracks (the global player of the web app).
@MainActor
final class PlayerController: ObservableObject {
    @Published private(set) var current: TrackItem? = nil
    @Published private(set) var isPlaying = false
    @Published var time: Double = 0
    @Published private(set) var duration: Double = 0
    @Published var muted = false { didSet { player.isMuted = muted } }

    private var queue: [TrackItem] = []
    private let player = AVPlayer()
    private var ticker: Task<Void, Never>?

    init() {
        ticker = Task { [weak self] in
            while !Task.isCancelled {
                try? await Task.sleep(nanoseconds: 250_000_000)
                self?.refreshTime()
            }
        }
    }

    private func refreshTime() {
        guard isPlaying else { return }
        let now = player.currentTime().seconds
        if now.isFinite { time = now }
        if let length = player.currentItem?.duration.seconds, length.isFinite { duration = length }
    }

    func play(_ track: TrackItem, in list: [TrackItem]) {
        if current?.id == track.id { toggle(); return }
        queue = list
        start(track)
    }

    private func start(_ track: TrackItem) {
        guard let url = Supabase.shared.mediaURL(track.audio_path) else { return }
        try? AVAudioSession.sharedInstance().setCategory(.playback)
        try? AVAudioSession.sharedInstance().setActive(true)
        current = track
        time = 0
        duration = track.duration_seconds ?? 0
        player.replaceCurrentItem(with: AVPlayerItem(url: url))
        player.play()
        isPlaying = true
    }

    func toggle() {
        guard current != nil else { return }
        if isPlaying { player.pause() } else { player.play() }
        isPlaying.toggle()
    }

    func seek(to seconds: Double) {
        player.seek(to: CMTime(seconds: seconds, preferredTimescale: 600))
    }

    func next() {
        guard let current, let index = queue.firstIndex(where: { $0.id == current.id }),
              index + 1 < queue.count else {
            player.pause()
            player.seek(to: .zero)
            isPlaying = false
            return
        }
        start(queue[index + 1])
    }

    func stop() {
        player.pause()
        player.replaceCurrentItem(with: nil)
        current = nil
        isPlaying = false
    }
}

struct MiniPlayer: View {
    @EnvironmentObject var player: PlayerController

    var body: some View {
        if let track = player.current {
            VStack(spacing: 2) {
                Slider(value: Binding(get: { min(player.time, max(player.duration, 1)) },
                                      set: { player.time = $0; player.seek(to: $0) }),
                       in: 0...max(player.duration, 1))
                HStack(spacing: 14) {
                    VStack(alignment: .leading) {
                        Text(track.title).font(.subheadline.bold()).lineLimit(1)
                        Text(track.owner?.display_name ?? "").font(.caption).foregroundStyle(Theme.fg2)
                    }
                    Spacer()
                    Text("\(Format.duration(player.time)) / \(Format.duration(player.duration))")
                        .font(.caption.monospacedDigit()).foregroundStyle(Theme.fg2)
                    Button { player.toggle() } label: {
                        Image(systemName: player.isPlaying ? "pause.fill" : "play.fill").font(.title3)
                    }
                    Button { player.next() } label: { Image(systemName: "forward.fill") }
                    Button { player.stop() } label: { Image(systemName: "xmark") }
                }
                .foregroundStyle(.white)
            }
            .padding(.horizontal, 16)
            .padding(.vertical, 8)
            .background(.ultraThinMaterial)
        }
    }
}
