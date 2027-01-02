import Foundation
import Security

struct AppError: LocalizedError {
    let message: String
    init(_ message: String) { self.message = message }
    var errorDescription: String? { message }
}

private struct AuthSession: Codable {
    var accessToken: String
    var refreshToken: String
    var expiresAt: Date
    var userID: String
}

/// A very small Supabase client built on URLSession (no third-party packages).
final class Supabase: @unchecked Sendable {
    static let shared = Supabase()

    private var session: AuthSession?
    private var refreshTask: Task<AuthSession, Error>?

    private init() {
        if let data = Keychain.read() {
            session = try? JSONDecoder().decode(AuthSession.self, from: data)
        }
    }

    var userID: String? { session?.userID }

    func mediaURL(_ path: String?) -> URL? {
        guard let path, !path.isEmpty else { return nil }
        if path.lowercased().hasPrefix("http") || path.hasPrefix("file:") { return URL(string: path) }
        guard Config.isConfigured else { return nil }
        return URL(string: "\(Config.supabaseURL)/storage/v1/object/public/media/\(path)")
    }

    // MARK: Requests

    private func makeRequest(_ method: String, _ path: String, query: [(String, String)] = [],
                             token: String?) throws -> URLRequest {
        guard Config.isConfigured else {
            throw AppError("Add your Supabase URL and key in Config.swift.")
        }
        var allowed = CharacterSet.alphanumerics
        allowed.insert(charactersIn: "-._~")
        var text = Config.supabaseURL + path
        if !query.isEmpty {
            text += "?" + query.map { key, value in
                let k = key.addingPercentEncoding(withAllowedCharacters: allowed) ?? key
                let v = value.addingPercentEncoding(withAllowedCharacters: allowed) ?? value
                return "\(k)=\(v)"
            }.joined(separator: "&")
        }
        guard let url = URL(string: text) else { throw AppError("Bad address.") }
        var request = URLRequest(url: url)
        request.httpMethod = method
        request.setValue(Config.supabaseAnonKey, forHTTPHeaderField: "apikey")
        request.setValue("Bearer \(token ?? Config.supabaseAnonKey)", forHTTPHeaderField: "Authorization")
        return request
    }

    private func send(_ request: URLRequest) async throws -> (Data, HTTPURLResponse) {
        let (data, response) = try await URLSession.shared.data(for: request)
        guard let http = response as? HTTPURLResponse else { throw AppError("No response.") }
        guard (200..<300).contains(http.statusCode) else {
            let object = (try? JSONSerialization.jsonObject(with: data)) as? [String: Any]
            let message = (object?["msg"] ?? object?["message"] ?? object?["error_description"]) as? String
            if (object?["code"] as? String) == "23505" { throw AppError("That is already taken.") }
            throw AppError(message ?? "Request failed (\(http.statusCode)).")
        }
        return (data, http)
    }

    // MARK: Auth

    private func storeSession(from data: Data) throws -> AuthSession {
        guard let object = try JSONSerialization.jsonObject(with: data) as? [String: Any],
              let access = object["access_token"] as? String,
              let refresh = object["refresh_token"] as? String,
              let user = object["user"] as? [String: Any],
              let id = user["id"] as? String
        else { throw AppError("Unexpected sign-in response.") }
        let lifetime = (object["expires_in"] as? Double) ?? 3600
        let new = AuthSession(accessToken: access, refreshToken: refresh,
                              expiresAt: Date().addingTimeInterval(lifetime), userID: id)
        session = new
        Keychain.write(try JSONEncoder().encode(new))
        return new
    }

    private func authRequest(_ method: String, _ path: String, query: [(String, String)] = [],
                             body: [String: Any], token: String? = nil) async throws -> Data {
        var request = try makeRequest(method, "/auth/v1/" + path, query: query, token: token)
        request.setValue("application/json", forHTTPHeaderField: "Content-Type")
        request.httpBody = try JSONSerialization.data(withJSONObject: body)
        return try await send(request).0
    }

    @MainActor
    private func validToken() async throws -> String {
        guard let current = session else { throw AppError("Please sign in.") }
        if current.expiresAt.timeIntervalSinceNow > 60 { return current.accessToken }
        // Only one refresh at a time: refresh tokens can be used once.
        if let running = refreshTask { return try await running.value.accessToken }
        let task = Task { () throws -> AuthSession in
            let data = try await authRequest("POST", "token", query: [("grant_type", "refresh_token")],
                                             body: ["refresh_token": current.refreshToken])
            return try storeSession(from: data)
        }
        refreshTask = task
        defer { refreshTask = nil }
        return try await task.value.accessToken
    }

    func signIn(email: String, password: String) async throws {
        let data = try await authRequest("POST", "token", query: [("grant_type", "password")],
                                         body: ["email": email, "password": password])
        _ = try storeSession(from: data)
    }

    /// Returns true when signed in right away, false when the email must be confirmed first.
    func signUp(email: String, password: String, username: String, displayName: String) async throws -> Bool {
        let data = try await authRequest("POST", "signup", body: [
            "email": email,
            "password": password,
            "data": ["username": username, "display_name": displayName],
        ])
        return (try? storeSession(from: data)) != nil
    }

    /// Address of the Google sign-in page. It comes back to `bunnify://auth-callback`.
    func googleSignInURL() throws -> URL {
        let request = try makeRequest("GET", "/auth/v1/authorize",
                                      query: [("provider", "google"), ("redirect_to", "bunnify://auth-callback"),
                                              ("prompt", "select_account")], token: nil)
        guard let url = request.url else { throw AppError("Bad address.") }
        return url
    }

    /// Finishes Google sign-in from the address the browser came back with.
    func finishOAuth(_ callback: URL) async throws {
        var values: [String: String] = [:]
        for part in [callback.fragment, callback.query].compactMap({ $0 }) {
            for pair in part.split(separator: "&") {
                let bits = pair.split(separator: "=", maxSplits: 1).map(String.init)
                if bits.count == 2 { values[bits[0]] = bits[1].removingPercentEncoding ?? bits[1] }
            }
        }
        guard let access = values["access_token"], let refresh = values["refresh_token"] else {
            let reason = values["error_description"]?.replacingOccurrences(of: "+", with: " ")
            throw AppError(reason ?? "Google sign-in was not completed.")
        }
        let request = try makeRequest("GET", "/auth/v1/user", token: access)
        let data = try await send(request).0
        guard let user = try JSONSerialization.jsonObject(with: data) as? [String: Any],
              let id = user["id"] as? String else { throw AppError("Google sign-in was not completed.") }
        let new = AuthSession(accessToken: access, refreshToken: refresh,
                              expiresAt: Date().addingTimeInterval(Double(values["expires_in"] ?? "") ?? 3600),
                              userID: id)
        session = new
        Keychain.write(try JSONEncoder().encode(new))
    }

    func resetPassword(email: String) async throws {
        _ = try await authRequest("POST", "recover", body: ["email": email])
    }

    func changePassword(_ password: String) async throws {
        let token = try await validToken()
        _ = try await authRequest("PUT", "user", body: ["password": password], token: token)
    }

    func signOut() async {
        if let token = session?.accessToken {
            _ = try? await authRequest("POST", "logout", body: [:], token: token)
        }
        session = nil
        Keychain.delete()
    }

    // MARK: Database

    func select<T: Decodable>(_ table: String, _ query: [(String, String)]) async throws -> [T] {
        let request = try makeRequest("GET", "/rest/v1/" + table, query: query, token: try await validToken())
        let data = try await send(request).0
        return try JSONDecoder().decode([T].self, from: data)
    }

    func rows(_ table: String, _ query: [(String, String)]) async throws -> [[String: Any]] {
        let request = try makeRequest("GET", "/rest/v1/" + table, query: query, token: try await validToken())
        let data = try await send(request).0
        return (try JSONSerialization.jsonObject(with: data) as? [[String: Any]]) ?? []
    }

    func count(_ table: String, _ query: [(String, String)]) async throws -> Int {
        var request = try makeRequest("HEAD", "/rest/v1/" + table, query: query, token: try await validToken())
        request.setValue("count=exact", forHTTPHeaderField: "Prefer")
        let response = try await send(request).1
        let range = response.value(forHTTPHeaderField: "Content-Range") ?? ""
        return Int(range.split(separator: "/").last ?? "0") ?? 0
    }

    func insert(_ table: String, _ values: [String: Any], upsertOn: String? = nil) async throws {
        var query: [(String, String)] = []
        if let upsertOn { query.append(("on_conflict", upsertOn)) }
        var request = try makeRequest("POST", "/rest/v1/" + table, query: query, token: try await validToken())
        request.setValue("application/json", forHTTPHeaderField: "Content-Type")
        if upsertOn != nil { request.setValue("resolution=merge-duplicates", forHTTPHeaderField: "Prefer") }
        request.httpBody = try JSONSerialization.data(withJSONObject: values)
        _ = try await send(request)
    }

    /// Inserts one row and returns it (used when the new id is needed).
    func insertReturning(_ table: String, _ values: [String: Any]) async throws -> [String: Any] {
        var request = try makeRequest("POST", "/rest/v1/" + table, token: try await validToken())
        request.setValue("application/json", forHTTPHeaderField: "Content-Type")
        request.setValue("return=representation", forHTTPHeaderField: "Prefer")
        request.httpBody = try JSONSerialization.data(withJSONObject: values)
        let data = try await send(request).0
        guard let row = (try JSONSerialization.jsonObject(with: data) as? [[String: Any]])?.first else {
            throw AppError("Nothing was saved.")
        }
        return row
    }

    func update(_ table: String, _ values: [String: Any], _ filter: [(String, String)]) async throws {
        var request = try makeRequest("PATCH", "/rest/v1/" + table, query: filter, token: try await validToken())
        request.setValue("application/json", forHTTPHeaderField: "Content-Type")
        request.httpBody = try JSONSerialization.data(withJSONObject: values)
        _ = try await send(request)
    }

    func delete(_ table: String, _ filter: [(String, String)]) async throws {
        let request = try makeRequest("DELETE", "/rest/v1/" + table, query: filter, token: try await validToken())
        _ = try await send(request)
    }

    // MARK: Storage

    func upload(path: String, data: Data, contentType: String) async throws {
        var request = try makeRequest("POST", "/storage/v1/object/media/" + path, token: try await validToken())
        request.setValue(contentType, forHTTPHeaderField: "Content-Type")
        request.httpBody = data
        _ = try await send(request)
    }

    func removeFiles(_ paths: [String]) async throws {
        var request = try makeRequest("DELETE", "/storage/v1/object/media", token: try await validToken())
        request.setValue("application/json", forHTTPHeaderField: "Content-Type")
        request.httpBody = try JSONSerialization.data(withJSONObject: ["prefixes": paths])
        _ = try await send(request)
    }
}

private enum Keychain {
    private static let base: [String: Any] = [
        kSecClass as String: kSecClassGenericPassword,
        kSecAttrService as String: "com.bunnify.app",
        kSecAttrAccount as String: "session",
    ]

    static func read() -> Data? {
        var query = base
        query[kSecReturnData as String] = true
        var result: CFTypeRef?
        SecItemCopyMatching(query as CFDictionary, &result)
        return result as? Data
    }

    static func write(_ data: Data) {
        delete()
        var query = base
        query[kSecValueData as String] = data
        SecItemAdd(query as CFDictionary, nil)
    }

    static func delete() {
        SecItemDelete(base as CFDictionary)
    }
}
