import Foundation

/// Fill in these two values from your Supabase project
/// (Supabase dashboard -> Project Settings -> API).
/// Use only the "anon" / "publishable" key. NEVER put the service_role key in an app.
enum Config {
    static let supabaseURL = ""      // example: "https://abcdefgh.supabase.co"
    static let supabaseAnonKey = ""  // the long "anon public" key

    static var isConfigured: Bool {
        URL(string: supabaseURL)?.host != nil && !supabaseAnonKey.isEmpty
    }
}
