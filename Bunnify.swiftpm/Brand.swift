import SwiftUI

/// The Bunnify mark: a rabbit whose mouth is a three-bar sound wave.
struct BunnifyMark: View {
    var size: CGFloat = 32
    var color: Color = Theme.brand

    var body: some View {
        Canvas { context, canvas in
            let scale = canvas.width / 32
            let resize = CGAffineTransform(scaleX: scale, y: scale)

            func pill(_ x: CGFloat, _ y: CGFloat, _ width: CGFloat, _ height: CGFloat,
                      degrees: CGFloat = 0, around: CGPoint = .zero) -> Path {
                let path = Path(roundedRect: CGRect(x: x, y: y, width: width, height: height),
                                cornerRadius: width / 2)
                let turn = CGAffineTransform(translationX: around.x, y: around.y)
                    .rotated(by: degrees * .pi / 180)
                    .translatedBy(x: -around.x, y: -around.y)
                return path.applying(turn.concatenating(resize))
            }

            var head = Path()
            head.move(to: CGPoint(x: 16, y: 10))
            head.addCurve(to: CGPoint(x: 27, y: 20.2), control1: CGPoint(x: 22.6, y: 10),
                          control2: CGPoint(x: 27, y: 14.4))
            head.addCurve(to: CGPoint(x: 16, y: 30), control1: CGPoint(x: 27, y: 26.4),
                          control2: CGPoint(x: 22.1, y: 30))
            head.addCurve(to: CGPoint(x: 5, y: 20.2), control1: CGPoint(x: 9.9, y: 30),
                          control2: CGPoint(x: 5, y: 26.4))
            head.addCurve(to: CGPoint(x: 16, y: 10), control1: CGPoint(x: 5, y: 14.4),
                          control2: CGPoint(x: 9.4, y: 10))
            head.closeSubpath()

            context.drawLayer { layer in
                let fill = GraphicsContext.Shading.color(color)
                layer.fill(pill(7, 1.5, 6, 17, degrees: -9, around: CGPoint(x: 10, y: 10)), with: fill)
                layer.fill(pill(19, 1.5, 6, 17, degrees: 9, around: CGPoint(x: 22, y: 10)), with: fill)
                layer.fill(head.applying(resize), with: fill)

                layer.blendMode = .destinationOut
                let hole = GraphicsContext.Shading.color(.black)
                for x in [11.4, 20.6] as [CGFloat] {
                    let eye = Path(ellipseIn: CGRect(x: x - 1.5, y: 16.9, width: 3, height: 3))
                    layer.fill(eye.applying(resize), with: hole)
                }
                layer.fill(pill(12.8, 21.8, 1.7, 3.6), with: hole)
                layer.fill(pill(15.65, 20.2, 1.7, 6.8), with: hole)
                layer.fill(pill(18.5, 21.8, 1.7, 3.6), with: hole)
            }
        }
        .frame(width: size, height: size)
        .accessibilityHidden(true)
    }
}

struct BunnifyWordmark: View {
    var size: CGFloat = 21

    var body: some View {
        HStack(spacing: 6) {
            BunnifyMark(size: size * 1.14)
            Text("Bunnify")
                .font(.system(size: size, weight: .semibold))
                .tracking(-size * 0.035)
                .foregroundStyle(.white)
        }
        .accessibilityElement(children: .ignore)
        .accessibilityLabel("Bunnify")
    }
}

/// Her running bunny (the Lottie animation of the web app, stored as frames).
struct RunningBunny: View {
    private static let frames: [UIImage] = (0..<99).compactMap { index in
        AppImages.find(String(format: "bunny%02d", index), "png").flatMap { UIImage(contentsOfFile: $0.path) }
    }

    var body: some View {
        TimelineView(.animation(minimumInterval: 1.0 / 30)) { time in
            if Self.frames.isEmpty {
                BunnifyMark(size: 80)
            } else {
                let index = Int(time.date.timeIntervalSinceReferenceDate * 30) % Self.frames.count
                Image(uiImage: Self.frames[index])
                    .resizable()
                    .scaledToFit()
            }
        }
        .aspectRatio(360.0 / 202.0, contentMode: .fit)
    }
}

/// Loading screen shown while the studio opens.
struct StudioBootScreen: View {
    let label: String
    let progress: Double

    var body: some View {
        VStack(spacing: 12) {
            RunningBunny()
                .frame(maxWidth: 340)
            BunnifyWordmark(size: 30)
            Text(label)
                .font(.system(size: 13))
                .foregroundStyle(Theme.fg2)
                .frame(height: 20)
            ZStack(alignment: .leading) {
                Capsule().fill(Theme.panel2)
                Capsule().fill(Theme.brand)
                    .frame(width: 230 * max(0.06, min(1, progress)))
            }
            .frame(width: 230, height: 4)
            .animation(.easeOut(duration: 0.5), value: progress)
        }
        .frame(maxWidth: .infinity, maxHeight: .infinity)
        .background(Theme.ink)
    }
}
