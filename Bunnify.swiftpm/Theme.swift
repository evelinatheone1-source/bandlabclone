import SwiftUI

enum Theme {
    static let ink = Color(hex: "#010101")
    static let panel = Color(hex: "#101214")
    static let panel2 = Color(hex: "#181b1f")
    static let brand = Color(hex: "#f12c18")
    static let accent = Color(hex: "#b400ff")
    static let amber = Color(hex: "#ffaf13")
    static let blue = Color(hex: "#2f93f6")
    static let cyan = Color(hex: "#29dbe5")
    static let green = Color(hex: "#00c37d")
    static let orange = Color(hex: "#ff690d")
    static let fg2 = Color(red: 194 / 255, green: 215 / 255, blue: 242 / 255).opacity(0.64)
    static let fg3 = Color(red: 194 / 255, green: 215 / 255, blue: 242 / 255).opacity(0.48)
}

extension Color {
    init(hex: String) {
        let value = UInt64(hex.replacingOccurrences(of: "#", with: ""), radix: 16) ?? 0
        self.init(
            red: Double((value >> 16) & 0xff) / 255,
            green: Double((value >> 8) & 0xff) / 255,
            blue: Double(value & 0xff) / 255
        )
    }
}

struct Avatar: View {
    let name: String
    let path: String?
    var size: CGFloat = 40

    var body: some View {
        ZStack {
            Theme.panel2
            Text(Format.initials(name))
                .font(.system(size: size * 0.36, weight: .semibold))
                .foregroundStyle(.white)
            if let url = Supabase.shared.mediaURL(path) {
                AsyncImage(url: url) { image in
                    image.resizable().scaledToFill()
                } placeholder: {
                    Color.clear
                }
            }
        }
        .frame(width: size, height: size)
        .clipShape(Circle())
    }
}

enum Format {
    static func count(_ value: Int) -> String {
        func short(_ number: Double) -> String {
            if number >= 10 { return String(Int(number.rounded())) }
            return String(format: "%.1f", number).replacingOccurrences(of: ".0", with: "")
        }
        if value >= 1_000_000 { return short(Double(value) / 1_000_000) + "M" }
        if value >= 1_000 { return short(Double(value) / 1_000) + "K" }
        return String(value)
    }

    static func date(_ iso: String) -> Date? {
        // Drop fractional seconds: Supabase sends microseconds.
        let clean = iso.replacingOccurrences(of: "\\.[0-9]+", with: "", options: .regularExpression)
        return ISO8601DateFormatter().date(from: clean)
    }

    static func timeAgo(_ iso: String) -> String {
        guard let then = date(iso) else { return "" }
        let seconds = max(0, Int(Date().timeIntervalSince(then)))
        if seconds < 60 { return "just now" }
        if seconds < 3600 { return "\(seconds / 60)m ago" }
        if seconds < 86_400 { return "\(seconds / 3600)h ago" }
        if seconds < 604_800 { return "\(seconds / 86_400)d ago" }
        if seconds < 3_024_000 { return "\(seconds / 604_800)w ago" }
        return then.formatted(date: .abbreviated, time: .omitted)
    }

    static func duration(_ seconds: Double?) -> String {
        guard let seconds, seconds > 0, seconds.isFinite else { return "0:00" }
        let total = Int(seconds.rounded())
        return String(format: "%d:%02d", total / 60, total % 60)
    }

    static func initials(_ name: String) -> String {
        let parts = name.split(whereSeparator: { $0.isWhitespace })
        guard let first = parts.first else { return "?" }
        if parts.count == 1 { return String(first.prefix(2)).uppercased() }
        return (String(first.prefix(1)) + String(parts[parts.count - 1].prefix(1))).uppercased()
    }
}
