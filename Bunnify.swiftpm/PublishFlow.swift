import SwiftUI
import PhotosUI

struct PublicationDraft {
    var title: String
    var description: String
    var genre: String
    var masteringID: String
    var coverJPEG: Data
    var allowForks: Bool
    var bandName: String?
}

private let publishGenres: [(name: String, icon: String)] = [
    ("Rock", "guitars"), ("K-Pop", "star"), ("Pop", "music.note"), ("Hip Hop", "headphones"), ("Electronic", "opticaldisc"),
    ("R&B", "music.mic"), ("Indie", "sparkles"), ("Jazz", "pianokeys"), ("Country", "guitars"),
    ("Metal", "light.cylindrical.ceiling"), ("Classical", "pianokeys"),
]

private let publishMastering: [(id: String, label: String, preset: String)] = [
    ("none", "None", "none"), ("universal", "Universal", "universal"), ("clarity", "Clarity", "clarity"),
    ("punch", "Punch", "punch"), ("bass-boost", "Bass Boost", "bass"), ("tape", "Tape", "warm"),
    ("cinematic", "Cinematic", "cinematic"), ("spatial", "Spatial", "spatial"),
]

private let waveHeights: [CGFloat] = [
    26, 34, 28, 44, 40, 58, 50, 72, 64, 90, 78, 108, 92, 120, 100, 128, 104, 122, 98, 114, 86, 108, 94, 118, 100,
    126, 104, 124, 90, 112, 96, 84, 74, 88, 62, 76, 54, 66, 44, 52, 36, 40, 30,
]

/// The release screen: "New Revision" first, then "Project Settings".
struct PublishFlow: View {
    enum Step { case revision, settings }
    enum Choice: String, Identifiable {
        case mastering, band
        var id: String { rawValue }
    }

    @ObservedObject var store: StudioStore
    @Environment(\.phoneDismiss) var close

    @State var step: Step = .revision
    @State var covers: [UIImage] = (1...4).compactMap { index in
        AppImages.find("cover-\(index)").flatMap { UIImage(contentsOfFile: $0.path) }
    }
    @State var coverIndex = 0
    @State var expanded = false
    @State var title = ""
    @State var about = ""
    @State var mastering = "none"
    @State var genre = ""
    @State var allowForks = true
    @State var bandName = ""
    @State var bandDraft = ""
    @State var additionalOpen = true
    @State var choice: Choice? = nil
    @State var photo: PhotosPickerItem? = nil
    @State var busy = false
    @State var error: String? = nil

    var body: some View {
        VStack(spacing: 0) {
            header
            if step == .revision { revision } else { settings }
        }
        .background(Theme.ink)
        .onAppear {
            store.stop()
            if store.doc.name != "Untitled project" { title = store.doc.name }
            mastering = publishMastering.first { $0.preset == store.doc.mastering }?.id ?? "none"
        }
        .onChange(of: photo) { _, item in Task { await addCover(item) } }
        .phoneSheet(item: $choice, fraction: { $0 == .mastering ? 0.7 : 0.55 }) { picker($0) }
    }

    private var header: some View {
        HStack {
            Button { if !busy { close() } } label: { headerIcon("xmark") }
            Spacer()
            Text(step == .revision ? "New Revision" : "Project Settings")
                .font(.system(size: 16, weight: .semibold))
            Spacer()
            Button {
                error = nil
                if step == .revision { step = .settings } else { Task { await publish() } }
            } label: {
                if busy { ProgressView().frame(width: 44, height: 44) } else { headerIcon("checkmark") }
            }
            .disabled(busy)
        }
        .foregroundStyle(.white)
        .padding(.horizontal, 8)
        .frame(height: 60)
    }

    private func headerIcon(_ name: String) -> some View {
        Image(systemName: name)
            .font(.system(size: 23, weight: .medium))
            .frame(width: 44, height: 44)
            .contentShape(Rectangle())
    }

    // MARK: Step 1

    private var revision: some View {
        VStack(spacing: 0) {
            ZStack {
                HStack(spacing: 4) {
                    ForEach(waveHeights.indices, id: \.self) { i in
                        Capsule()
                            .fill(Color(red: 194 / 255, green: 215 / 255, blue: 242 / 255).opacity(0.24))
                            .frame(width: 4, height: waveHeights[i] * (expanded ? 1.6 : 1))
                    }
                }
                .frame(width: 10, height: 10)   // wider than the screen, clipped at both edges
                coverImage
                    .frame(width: expanded ? 280 : 148, height: expanded ? 280 : 148)
                    .clipShape(RoundedRectangle(cornerRadius: 15))
            }
            .frame(maxWidth: .infinity, maxHeight: expanded ? .infinity : 250)
            .clipped()
            .gesture(DragGesture(minimumDistance: 30).onEnded { value in
                move(value.translation.width < 0 ? 1 : -1)
            })

            HStack {
                PhotosPicker(selection: $photo, matching: .images) { roundIcon("photo.badge.plus") }
                Spacer()
                HStack(spacing: 2) {
                    ForEach(covers.indices, id: \.self) { i in
                        Button { coverIndex = i } label: {
                            Circle()
                                .fill(i == coverIndex ? Color.white : Theme.fg3)
                                .frame(width: 7, height: 7)
                                .frame(width: 18, height: 32)
                                .contentShape(Rectangle())
                        }
                    }
                }
                Spacer()
                Button { withAnimation { expanded.toggle() } } label: {
                    roundIcon(expanded ? "arrow.down.right.and.arrow.up.left" : "arrow.up.left.and.arrow.down.right")
                }
            }
            .padding(.horizontal, 16)
            .padding(.vertical, 10)

            if !expanded {
                ScrollView {
                    VStack(alignment: .leading, spacing: 20) {
                        errorText
                        descriptionField
                        VStack(alignment: .leading, spacing: 8) {
                            label("Mastering")
                            selectRow("slider.vertical.3", masteringLabel) { choice = .mastering }
                        }
                        VStack(alignment: .leading, spacing: 10) {
                            label("Genre")
                            LazyVGrid(columns: [GridItem(.adaptive(minimum: 104), spacing: 8)], spacing: 8) {
                                ForEach(publishGenres, id: \.name) { item in genreChip(item.name, item.icon) }
                            }
                        }
                    }
                    .padding(20)
                }
                .background(Theme.panel)
                .clipShape(UnevenRoundedRectangle(topLeadingRadius: 24, topTrailingRadius: 24))
            }
        }
    }

    @ViewBuilder
    private var coverImage: some View {
        if covers.indices.contains(coverIndex) {
            Color.clear.overlay { Image(uiImage: covers[coverIndex]).resizable().scaledToFill() }.clipped()
        } else {
            ZStack { Theme.panel2; BunnifyMark(size: 60) }
        }
    }

    private func move(_ step: Int) {
        guard !covers.isEmpty else { return }
        coverIndex = (coverIndex + step + covers.count) % covers.count
    }

    private func roundIcon(_ name: String) -> some View {
        Image(systemName: name)
            .font(.system(size: 18))
            .foregroundStyle(.white)
            .frame(width: 44, height: 44)
            .background(Theme.panel2, in: Circle())
    }

    private func genreChip(_ name: String, _ icon: String) -> some View {
        let active = genre == name
        return Button { genre = active ? "" : name } label: {
            Label(name, systemImage: icon)
                .font(.system(size: 13, weight: .medium))
                .lineLimit(1)
                .frame(maxWidth: .infinity, minHeight: 38)
                .foregroundStyle(active ? Color.black : Color.white)
                .background(active ? Color.white : Theme.panel2, in: Capsule())
        }
    }

    // MARK: Step 2

    private var settings: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: 20) {
                errorText
                ZStack(alignment: .bottomTrailing) {
                    coverImage
                        .frame(width: 120, height: 120)
                        .clipShape(RoundedRectangle(cornerRadius: 15))
                    PhotosPicker(selection: $photo, matching: .images) {
                        Image(systemName: "pencil")
                            .foregroundStyle(.black)
                            .frame(width: 32, height: 32)
                            .background(.white, in: Circle())
                    }
                    .offset(x: 8, y: 8)
                }
                .frame(maxWidth: .infinity)
                VStack(alignment: .leading, spacing: 8) {
                    label("Name")
                    TextField("Name your project", text: $title)
                        .padding(14)
                        .background(Theme.panel2, in: RoundedRectangle(cornerRadius: 12))
                }
                descriptionField
                Button { withAnimation { additionalOpen.toggle() } } label: {
                    HStack {
                        Text("Additional Settings").font(.system(size: 16, weight: .semibold))
                        Spacer()
                        Image(systemName: additionalOpen ? "chevron.up" : "chevron.down")
                    }
                    .foregroundStyle(.white)
                }
                if additionalOpen {
                    VStack(alignment: .leading, spacing: 16) {
                        Toggle(isOn: $allowForks) {
                            VStack(alignment: .leading, spacing: 4) {
                                Text("Allow Forks").font(.system(size: 15, weight: .semibold))
                                Text("Enabling forks lets others start their projects using your published revisions and feature them in their videos, helping your music reach more listeners.")
                                    .font(.system(size: 12))
                                    .foregroundStyle(Theme.fg2)
                            }
                        }
                        .tint(Theme.green)
                        selectRow("person.2", bandName.isEmpty ? "Select Band" : bandName) {
                            bandDraft = bandName
                            choice = .band
                        }
                    }
                    .padding(16)
                    .background(Theme.panel, in: RoundedRectangle(cornerRadius: 16))
                }
            }
            .padding(20)
        }
        .scrollDismissesKeyboard(.interactively)
    }

    // MARK: Shared pieces

    @ViewBuilder
    private var errorText: some View {
        if let error { Text(error).font(.footnote).foregroundStyle(Theme.amber) }
    }

    private func label(_ text: String) -> some View {
        Text(text).font(.system(size: 14, weight: .medium)).foregroundStyle(Theme.fg2)
    }

    private var descriptionField: some View {
        VStack(alignment: .leading, spacing: 8) {
            HStack {
                label("Description")
                Spacer()
                label("\(about.count)/250")
            }
            TextField("", text: $about, axis: .vertical)
                .lineLimit(4...6)
                .padding(14)
                .background(Theme.panel2, in: RoundedRectangle(cornerRadius: 12))
                .onChange(of: about) { _, value in
                    if value.count > 250 { about = String(value.prefix(250)) }
                }
        }
    }

    private var masteringLabel: String {
        publishMastering.first { $0.id == mastering }?.label ?? "None"
    }

    private func selectRow(_ icon: String, _ text: String, action: @escaping () -> Void) -> some View {
        Button(action: action) {
            HStack(spacing: 12) {
                Image(systemName: icon)
                Text(text)
                Spacer()
                Image(systemName: "chevron.right")
            }
            .foregroundStyle(.white)
            .padding(14)
            .background(Theme.panel2, in: RoundedRectangle(cornerRadius: 12))
        }
    }

    private func picker(_ kind: Choice) -> some View {
        ScrollView {
            VStack(alignment: .leading, spacing: 4) {
                Text(kind == .mastering ? "Mastering" : "Select Band")
                    .font(.system(size: 20, weight: .bold))
                    .padding(.bottom, 8)
                if kind == .mastering {
                    ForEach(publishMastering, id: \.id) { item in
                        option(item.label, selected: mastering == item.id) {
                            mastering = item.id
                            choice = nil
                        }
                    }
                } else {
                    option("No band", selected: bandName.isEmpty) { bandName = ""; choice = nil }
                    label("Create a band").padding(.top, 12)
                    HStack {
                        TextField("Band name", text: $bandDraft)
                            .padding(12)
                            .background(Theme.panel2, in: RoundedRectangle(cornerRadius: 10))
                        Button("Use band") {
                            bandName = String(bandDraft.trimmingCharacters(in: .whitespaces).prefix(60))
                            choice = nil
                        }
                        .buttonStyle(.borderedProminent)
                        .disabled(bandDraft.trimmingCharacters(in: .whitespaces).isEmpty)
                    }
                }
            }
            .padding(20)
        }
    }

    private func option(_ text: String, selected: Bool, action: @escaping () -> Void) -> some View {
        Button(action: action) {
            HStack {
                Text(text)
                Spacer()
                if selected { Image(systemName: "checkmark").foregroundStyle(Theme.brand) }
            }
            .foregroundStyle(.white)
            .frame(minHeight: 44)
            .contentShape(Rectangle())
        }
    }

    // MARK: Actions

    /// Crops the photo to a 512 px square.
    private static func square(_ image: UIImage) -> UIImage {
        let side: CGFloat = 512
        let scale = max(side / image.size.width, side / image.size.height)
        let size = CGSize(width: image.size.width * scale, height: image.size.height * scale)
        let format = UIGraphicsImageRendererFormat()
        format.scale = 1
        return UIGraphicsImageRenderer(size: CGSize(width: side, height: side), format: format).image { _ in
            image.draw(in: CGRect(x: (side - size.width) / 2, y: (side - size.height) / 2,
                                  width: size.width, height: size.height))
        }
    }

    private func addCover(_ item: PhotosPickerItem?) async {
        guard let item else { return }
        guard let data = try? await item.loadTransferable(type: Data.self), let image = UIImage(data: data) else {
            error = "That image could not be read."
            return
        }
        covers.insert(Self.square(image), at: 0)
        if covers.count > 7 { covers.removeLast() }
        coverIndex = 0
    }

    private func publish() async {
        let name = String(title.trimmingCharacters(in: .whitespaces).prefix(100))
        guard !name.isEmpty else { error = "Add a name for your release before publishing."; return }
        let image = covers.indices.contains(coverIndex) ? Self.square(covers[coverIndex]) : UIImage()
        busy = true
        defer { busy = false }
        let draft = PublicationDraft(
            title: name,
            description: about.trimmingCharacters(in: .whitespacesAndNewlines),
            genre: genre,
            masteringID: publishMastering.first { $0.id == mastering }?.preset ?? "none",
            coverJPEG: image.jpegData(compressionQuality: 0.86) ?? Data(),
            allowForks: allowForks,
            bandName: bandName.isEmpty ? nil : bandName
        )
        if await store.publish(draft) {
            store.mutate { $0.name = name }
            close()
        } else {
            error = store.notice ?? "Could not publish your track. Try again."
        }
    }
}
