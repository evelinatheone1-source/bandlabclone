import SwiftUI
import AuthenticationServices

struct AuthView: View {
    enum Mode { case login, signUp, forgot }

    @EnvironmentObject var app: AppState
    @Environment(\.phoneDismiss) var close
    @Environment(\.webAuthenticationSession) var webSignIn
    var openStudio: () -> Void = {}
    @State var mode: Mode = .login
    @State var email = ""
    @State var password = ""
    @State var username = ""
    @State var displayName = ""
    @State var message: String? = nil
    @State var busy = false

    var body: some View {
        ScrollView {
            VStack(spacing: 14) {
                HStack {
                    Spacer()
                    Button(action: close) {
                        Image(systemName: "xmark").font(.title3).foregroundStyle(.white).frame(width: 44, height: 44)
                    }
                }
                BunnifyMark(size: 72).padding(.top, 12)
                BunnifyWordmark(size: 34)
                Text(title).foregroundStyle(Theme.fg2)

                if mode == .signUp {
                    field("Display name", text: $displayName)
                    field("Username", text: $username)
                }
                field("Email", text: $email)
                    .keyboardType(.emailAddress)
                if mode != .forgot {
                    SecureField("Password", text: $password)
                        .padding(14)
                        .background(Theme.panel2, in: RoundedRectangle(cornerRadius: 12))
                }

                if let message {
                    Text(message).font(.footnote).foregroundStyle(Theme.amber).multilineTextAlignment(.center)
                }

                Button {
                    Task { await submit() }
                } label: {
                    Group {
                        if busy { ProgressView() } else { Text(title).bold() }
                    }
                    .frame(maxWidth: .infinity, minHeight: 30)
                }
                .buttonStyle(.borderedProminent)
                .disabled(busy)

                if mode != .forgot {
                    Button {
                        Task { await google() }
                    } label: {
                        HStack(spacing: 10) {
                            Text("G").font(.system(size: 20, weight: .heavy)).foregroundStyle(Theme.blue)
                            Text("Continue with Google").bold().foregroundStyle(.black)
                        }
                        .frame(maxWidth: .infinity, minHeight: 44)
                        .background(.white, in: RoundedRectangle(cornerRadius: 12))
                    }
                    .disabled(busy)
                }

                if mode == .login {
                    Button("Create an account") { switchTo(.signUp) }
                    Button("Forgot password?") { switchTo(.forgot) }.font(.footnote)
                } else {
                    Button("Back to log in") { switchTo(.login) }
                }

                Button("Open Studio without an account") { close(); openStudio() }
                    .font(.footnote)
                    .foregroundStyle(Theme.fg2)
                    .padding(.top, 24)
            }
            .padding(.horizontal, 24)
        }
        .background(Theme.ink.ignoresSafeArea())
    }

    private func google() async {
        busy = true
        defer { busy = false }
        do {
            let url = try Supabase.shared.googleSignInURL()
            let callback = try await webSignIn.authenticate(using: url, callbackURLScheme: "bunnify")
            try await Supabase.shared.finishOAuth(callback)
            app.signedIn()
        } catch let error as ASWebAuthenticationSessionError where error.code == .canceledLogin {
        } catch {
            message = error.localizedDescription
        }
    }

    private var title: String {
        switch mode {
        case .login: return "Log in"
        case .signUp: return "Sign up"
        case .forgot: return "Send reset link"
        }
    }

    private func field(_ label: String, text: Binding<String>) -> some View {
        TextField(label, text: text)
            .textInputAutocapitalization(.never)
            .autocorrectionDisabled()
            .padding(14)
            .background(Theme.panel2, in: RoundedRectangle(cornerRadius: 12))
    }

    private func switchTo(_ new: Mode) {
        mode = new
        message = nil
    }

    private func submit() async {
        let mail = email.trimmingCharacters(in: .whitespaces).lowercased()
        let name = username.trimmingCharacters(in: .whitespaces).lowercased()
        guard mail.contains("@"), mail.contains(".") else { message = "Enter a valid email address."; return }
        if mode == .signUp {
            guard (1...60).contains(displayName.count) else { message = "Enter a display name."; return }
            guard name.range(of: "^[a-z0-9_]{3,24}$", options: .regularExpression) != nil else {
                message = "Username: 3-24 lowercase letters, numbers or underscores."
                return
            }
            guard password.count >= 8 else { message = "Password must be at least 8 characters."; return }
        }
        busy = true
        defer { busy = false }
        do {
            switch mode {
            case .login:
                try await Supabase.shared.signIn(email: mail, password: password)
                app.signedIn()
            case .signUp:
                if try await Supabase.shared.signUp(email: mail, password: password,
                                                    username: name, displayName: displayName) {
                    app.signedIn()
                } else {
                    mode = .login
                    message = "Check your email to confirm your account, then log in."
                }
            case .forgot:
                try await Supabase.shared.resetPassword(email: mail)
                message = "If that email has an account, a reset link is on its way."
            }
        } catch {
            message = error.localizedDescription
        }
    }
}
