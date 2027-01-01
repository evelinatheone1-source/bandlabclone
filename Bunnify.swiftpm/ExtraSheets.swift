import SwiftUI

struct LoopsSheet: View {
    @ObservedObject var store: StudioStore
    let close: () -> Void

    var body: some View {
        NavigationStack {
            List {
                Section {
                    ForEach(LoopSynth.kinds) { kind in row(kind) }
                } footer: {
                    Text("4 bars at \(Int(store.doc.bpm)) BPM. The loop starts at the bar where the playhead is.")
                }
            }
            .navigationTitle("Loops")
        }
        .onDisappear { store.stopPreview() }
    }

    private func row(_ kind: LoopKind) -> some View {
        HStack(spacing: 14) {
            Button { Task { await store.togglePreview(kind) } } label: {
                Image(systemName: store.previewing == kind.id ? "stop.fill" : "play.fill")
                    .frame(width: 40, height: 40)
                    .background(Theme.brand, in: Circle())
                    .foregroundStyle(.white)
            }
            .buttonStyle(.plain)
            VStack(alignment: .leading) {
                Label(kind.name, systemImage: kind.symbol).font(.body.bold())
                Text(kind.about).font(.caption).foregroundStyle(Theme.fg2)
            }
            Spacer()
            Button("Add") {
                Task {
                    await store.addLoop(kind)
                    close()
                }
            }
            .buttonStyle(.bordered)
        }
    }
}

struct LyricsSheet: View {
    @ObservedObject var store: StudioStore
    @State var remembered = false

    private var text: Binding<String> {
        Binding(get: { store.doc.lyrics }, set: { new in
            if new == store.doc.lyrics { return }
            if !remembered {
                store.checkpoint()
                remembered = true
            }
            store.mutate { $0.lyrics = new }
        })
    }

    var body: some View {
        NavigationStack {
            TextEditor(text: text)
                .font(.body)
                .scrollContentBackground(.hidden)
                .padding(10)
                .background(Theme.panel2, in: RoundedRectangle(cornerRadius: 12))
                .padding()
                .navigationTitle("Lyrics / Notes")
        }
    }
}

struct HistorySheet: View {
    @ObservedObject var store: StudioStore
    let close: () -> Void

    var body: some View {
        NavigationStack {
            List {
                Button("Save current version") { store.saveVersion() }
                Section("Saved versions") {
                    if store.versions.isEmpty {
                        Text("No versions yet.").foregroundStyle(Theme.fg2)
                    }
                    ForEach(store.versions) { version in
                        Button {
                            store.restore(version)
                            close()
                        } label: {
                            VStack(alignment: .leading) {
                                Text(version.date.formatted(date: .abbreviated, time: .shortened))
                                    .foregroundStyle(.white)
                                Text("\(version.doc.tracks.count) tracks, \(Int(version.doc.bpm)) BPM")
                                    .font(.caption)
                                    .foregroundStyle(Theme.fg2)
                            }
                        }
                    }
                    .onDelete { store.deleteVersions($0) }
                }
            }
            .navigationTitle("Version History")
        }
    }
}
