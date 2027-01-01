import SwiftUI

/// Volume automation drawn over a track: tap to add or remove a point, drag to move it.
struct AutomationLane: View {
    @ObservedObject var store: StudioStore
    let track: StudioTrack
    let px: CGFloat
    let offset: CGFloat

    @State private var dragging: String? = nil
    @State private var started = false
    @State private var moved = false

    private let top: Double = 6
    private let bottom: Double = -48

    var body: some View {
        GeometryReader { geo in
            canvas
                .background(Color.black.opacity(0.35))
                .contentShape(Rectangle())
                .gesture(DragGesture(minimumDistance: 0)
                    .onChanged { value in changed(value, height: geo.size.height) }
                    .onEnded { value in ended(value, height: geo.size.height) })
        }
    }

    private func y(_ db: Double, _ height: CGFloat) -> CGFloat {
        let fraction: Double = (top - max(bottom, min(top, db))) / (top - bottom)
        return 6 + CGFloat(fraction) * (height - 12)
    }

    private func db(_ y: CGFloat, _ height: CGFloat) -> Double {
        let fraction: Double = Double((y - 6) / max(1, height - 12))
        let value: Double = top - max(0, min(1, fraction)) * (top - bottom)
        return value <= bottom + 0.5 ? -60 : value
    }

    private func x(_ beat: Double) -> CGFloat { CGFloat(beat) * px - offset }

    private func beat(_ x: CGFloat) -> Double { max(0, Double((x + offset) / px)) }

    private var canvas: some View {
        let points = track.automation.sorted { $0.beat < $1.beat }
        let volume = track.volumeDb
        return Canvas { context, size in
            var line = Path()
            line.move(to: CGPoint(x: 0, y: y(points.first?.db ?? volume, size.height)))
            for point in points {
                line.addLine(to: CGPoint(x: x(point.beat), y: y(point.db, size.height)))
            }
            let endX = max(size.width, x(points.last?.beat ?? 0))
            line.addLine(to: CGPoint(x: endX, y: y(points.last?.db ?? volume, size.height)))
            context.stroke(line, with: .color(Theme.amber), lineWidth: 2)
            for point in points {
                let dot = CGRect(x: x(point.beat) - 6, y: y(point.db, size.height) - 6, width: 12, height: 12)
                context.fill(Path(ellipseIn: dot), with: .color(Theme.amber))
            }
            if points.isEmpty {
                context.draw(Text("Tap to add volume points").font(.system(size: 11)).foregroundColor(Theme.fg2),
                             at: CGPoint(x: 8, y: size.height - 10), anchor: .leading)
            }
        }
    }

    private func nearest(_ location: CGPoint, height: CGFloat) -> String? {
        var best: (id: String, distance: CGFloat)? = nil
        for point in track.automation {
            let dx = x(point.beat) - location.x
            let dy = y(point.db, height) - location.y
            let distance = (dx * dx + dy * dy).squareRoot()
            if distance < 24 && distance < (best?.distance ?? 1000) { best = (point.id, distance) }
        }
        return best?.id
    }

    private func change(_ update: (inout [AutomationPoint]) -> Void) {
        let id = track.id
        store.mutate { doc in
            if let i = doc.tracks.firstIndex(where: { $0.id == id }) { update(&doc.tracks[i].automation) }
        }
    }

    private func changed(_ value: DragGesture.Value, height: CGFloat) {
        if !started {
            started = true
            moved = false
            dragging = nearest(value.startLocation, height: height)
        }
        let distance = abs(value.translation.width) + abs(value.translation.height)
        guard let id = dragging, distance > 6 else { return }
        if !moved {
            store.checkpoint()
            moved = true
        }
        let newBeat = beat(value.location.x)
        let newDb = db(value.location.y, height)
        change { points in
            if let i = points.firstIndex(where: { $0.id == id }) {
                points[i].beat = newBeat
                points[i].db = newDb
            }
        }
    }

    private func ended(_ value: DragGesture.Value, height: CGFloat) {
        defer {
            started = false
            dragging = nil
        }
        if moved { return }
        let distance = abs(value.translation.width) + abs(value.translation.height)
        if distance > 10 { return }
        store.checkpoint()
        if let id = dragging {
            change { points in points.removeAll { $0.id == id } }
        } else {
            let point = AutomationPoint(beat: beat(value.location.x), db: db(value.location.y, height))
            change { points in points.append(point) }
        }
    }
}
