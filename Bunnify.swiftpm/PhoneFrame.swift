import SwiftUI

/// On iPad the whole app is drawn as an iPhone in the middle of the screen.
struct PhoneFrame<Content: View>: View {
    @ViewBuilder let content: Content

    var body: some View {
        if UIDevice.current.userInterfaceIdiom == .pad {
            GeometryReader { geo in
                let width = min(393, geo.size.width - 24)
                let height = max(320, min(852, geo.size.height - 24))
                VStack(spacing: 0) {
                    statusBar
                    content
                        .frame(maxWidth: .infinity, maxHeight: .infinity)
                        .clipped()
                    Capsule()
                        .fill(Color.white.opacity(0.85))
                        .frame(width: 134, height: 5)
                        .frame(height: 22)
                }
                .frame(width: width, height: height)
                .background(Theme.ink)
                .clipShape(RoundedRectangle(cornerRadius: 52, style: .continuous))
                .overlay(
                    RoundedRectangle(cornerRadius: 52, style: .continuous)
                        .strokeBorder(Color(white: 0.24), lineWidth: 3)
                        .allowsHitTesting(false)
                )
                .environment(\.horizontalSizeClass, .compact)
                .position(x: geo.size.width / 2, y: geo.size.height / 2)
            }
            .background(Color(white: 0.09).ignoresSafeArea())
        } else {
            content
        }
    }

    private var statusBar: some View {
        TimelineView(.periodic(from: .now, by: 15)) { time in
            ZStack {
                HStack {
                    Text(time.date, format: .dateTime.hour().minute())
                        .font(.system(size: 15, weight: .semibold))
                        .padding(.leading, 34)
                    Spacer()
                    HStack(spacing: 5) {
                        Image(systemName: "cellularbars")
                        Image(systemName: "wifi")
                        Image(systemName: "battery.75percent")
                    }
                    .font(.system(size: 13))
                    .padding(.trailing, 26)
                }
                Capsule().fill(Color.black).frame(width: 116, height: 32)
            }
            .foregroundStyle(.white)
        }
        .frame(height: 50)
    }
}

// MARK: Sheets that stay inside the phone

private struct PhoneDismissKey: EnvironmentKey {
    static let defaultValue: () -> Void = {}
}

extension EnvironmentValues {
    /// Closes the sheet or screen that was opened with `phoneSheet`.
    var phoneDismiss: () -> Void {
        get { self[PhoneDismissKey.self] }
        set { self[PhoneDismissKey.self] = newValue }
    }
}

/// `fraction` 1 is a full screen, anything smaller is a bottom sheet.
private struct PhoneSheetBox<Content: View>: View {
    let fraction: CGFloat
    let close: () -> Void
    let content: Content
    @State var drag: CGFloat = 0

    var body: some View {
        GeometryReader { geo in
            ZStack(alignment: .bottom) {
                Color.black.opacity(0.55)
                    .onTapGesture(perform: close)
                VStack(spacing: 0) {
                    if fraction < 1 {
                        Capsule()
                            .fill(Color(white: 0.3))
                            .frame(width: 44, height: 5)
                            .frame(maxWidth: .infinity, minHeight: 24)
                            .contentShape(Rectangle())
                            .gesture(
                                DragGesture(coordinateSpace: .global)
                                    .onChanged { drag = max(0, $0.translation.height) }
                                    .onEnded { value in
                                        if value.translation.height > 90 { close() }
                                        drag = 0
                                    }
                            )
                    }
                    content
                        .environment(\.phoneDismiss, close)
                        .frame(maxWidth: .infinity, maxHeight: .infinity)
                }
                .frame(height: geo.size.height * min(1, fraction))
                .background(fraction < 1 ? Theme.panel : Theme.ink)
                .clipShape(UnevenRoundedRectangle(topLeadingRadius: fraction < 1 ? 24 : 0,
                                                  topTrailingRadius: fraction < 1 ? 24 : 0))
                .offset(y: drag)
            }
        }
    }
}

extension View {
    func phoneSheet<Item: Identifiable, Content: View>(
        item: Binding<Item?>,
        fraction: @escaping (Item) -> CGFloat = { _ in 0.72 },
        onDismiss: (() -> Void)? = nil,
        @ViewBuilder content: @escaping (Item) -> Content
    ) -> some View {
        overlay {
            ZStack {
                if let value = item.wrappedValue {
                    PhoneSheetBox(fraction: fraction(value), close: { item.wrappedValue = nil },
                                  content: content(value))
                        .id(value.id)
                        .transition(.move(edge: .bottom).combined(with: .opacity))
                }
            }
            .animation(.spring(response: 0.34, dampingFraction: 0.92), value: item.wrappedValue?.id)
        }
        .onChange(of: item.wrappedValue == nil) { _, closed in
            if closed { onDismiss?() }
        }
    }

    func phoneSheet<Content: View>(
        isPresented: Binding<Bool>,
        fraction: CGFloat = 0.72,
        onDismiss: (() -> Void)? = nil,
        @ViewBuilder content: @escaping () -> Content
    ) -> some View {
        overlay {
            ZStack {
                if isPresented.wrappedValue {
                    PhoneSheetBox(fraction: fraction, close: { isPresented.wrappedValue = false },
                                  content: content())
                        .transition(.move(edge: .bottom).combined(with: .opacity))
                }
            }
            .animation(.spring(response: 0.34, dampingFraction: 0.92), value: isPresented.wrappedValue)
        }
        .onChange(of: isPresented.wrappedValue) { _, shown in
            if !shown { onDismiss?() }
        }
    }
}
