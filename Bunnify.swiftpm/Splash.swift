import SwiftUI

/// Bunnify's launch animation. Tap to skip.
struct SplashView: View {
    let done: () -> Void

    @State private var appear = false
    @State private var bounce = false

    var body: some View {
        ZStack {
            Theme.ink.ignoresSafeArea()
            VStack(spacing: 22) {
                ZStack {
                    ForEach(0..<3, id: \.self) { ring in
                        Circle()
                            .stroke(Theme.brand.opacity(0.5 - Double(ring) * 0.14), lineWidth: 3)
                            .frame(width: 120, height: 120)
                            .scaleEffect(appear ? 1.25 + CGFloat(ring) * 0.35 : 0.4)
                            .opacity(appear ? 1 : 0)
                            .animation(.easeOut(duration: 1.1).delay(Double(ring) * 0.18), value: appear)
                    }
                    Circle()
                        .fill(LinearGradient(colors: [Theme.brand, Theme.accent],
                                             startPoint: .topLeading, endPoint: .bottomTrailing))
                        .frame(width: 116, height: 116)
                    Image(systemName: "hare.fill")
                        .font(.system(size: 52))
                        .foregroundStyle(.white)
                        .offset(y: bounce ? -8 : 6)
                        .animation(.easeInOut(duration: 0.38).repeatForever(autoreverses: true), value: bounce)
                }
                .scaleEffect(appear ? 1 : 0.2)
                .animation(.spring(response: 0.55, dampingFraction: 0.55), value: appear)

                Text("Bunnify")
                    .font(.custom("SnellRoundhand-Bold", size: 56))
                    .foregroundStyle(.white)
                    .opacity(appear ? 1 : 0)
                    .offset(y: appear ? 0 : 24)
                    .animation(.easeOut(duration: 0.7).delay(0.35), value: appear)

                HStack(spacing: 5) {
                    ForEach(0..<9, id: \.self) { i in
                        Capsule()
                            .fill(Theme.brand)
                            .frame(width: 5, height: bounce ? CGFloat(10 + (i * 7) % 26) : CGFloat(30 - (i * 5) % 22))
                            .animation(.easeInOut(duration: 0.3 + Double(i % 3) * 0.08)
                                .repeatForever(autoreverses: true), value: bounce)
                    }
                }
                .frame(height: 40)
            }
        }
        .contentShape(Rectangle())
        .onTapGesture { done() }
        .task {
            appear = true
            bounce = true
            try? await Task.sleep(nanoseconds: 2_200_000_000)
            done()
        }
    }
}
