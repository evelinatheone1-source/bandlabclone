#!/bin/bash
# Launches the app in an iPad simulator, opens the studio, plays, records and exports.
set -eo pipefail
ID=com.bunnify.app
UDID=$(xcrun simctl list devices available | grep "iPad" | head -1 | grep -oE "[0-9A-F-]{36}")
xcrun simctl boot "$UDID" || true
xcrun simctl bootstatus "$UDID" -b >/dev/null

show() { # $1 = name, $2 = png
  sips -Z 900 -s format jpeg -s formatOptions 40 "$2" --out /tmp/$1.jpg >/dev/null
  echo "BEGINSHOT $1"; base64 -i /tmp/$1.jpg | fold -w 3000; echo "ENDSHOT $1"; sleep 3
}

run() { # $1 = name, $2 = .app path, $3 = seconds before the screenshot
  xcrun simctl install "$UDID" "$2"
  xcrun simctl privacy "$UDID" grant microphone $ID || true
  xcrun simctl launch --console-pty "$UDID" $ID > /tmp/$1.log 2>&1 &
  sleep "$3"
  xcrun simctl io "$UDID" screenshot /tmp/$1.png >/dev/null
  if xcrun simctl spawn "$UDID" launchctl list | grep -q "$ID"; then echo "SMOKE $1: app is running"; else echo "SMOKE $1: APP CRASHED"; FAILED=1; fi
  xcrun simctl terminate "$UDID" $ID || true
  grep -E "SMOKE|Fatal|fatal|required condition|Terminating" /tmp/$1.log | head -30 || true
  show $1 /tmp/$1.png
}
FAILED=0
run start "$(find /tmp/dd/Build/Products -maxdepth 2 -name '*.app' | head -1)" 20

# Test-only copy that walks through the screens by itself. It prints "SHOT name" when a screen is ready.
mkdir -p /tmp/smoke && cp -R Bunnify.swiftpm /tmp/smoke/
cd /tmp/smoke/Bunnify.swiftpm
sed -i '' 's/\.task(id: app\.userID) { await app\.loadProfile() }/.task { await smokeTour() }/' BunnifyApp.swift
sed -i '' 's/\.task { await boot() }/.task { await boot(); await smoke() }/' StudioView.swift
cat >> BunnifyApp.swift <<'SWIFT'

@MainActor func smokeShot(_ name: String) async {
    try? await Task.sleep(nanoseconds: 2_000_000_000)
    print("SHOT \(name)")
    fflush(stdout)
    try? await Task.sleep(nanoseconds: 4_000_000_000)
}

extension RootView {
    @MainActor func smokeTour() async {
        try? await Task.sleep(nanoseconds: 4_000_000_000)
        await smokeShot("home-empty")
        app.authShown = true
        await smokeShot("auth")
        app.authShown = false
        app.studioShown = true
    }
}
SWIFT
cat >> StudioView.swift <<'SWIFT'

extension StudioView {
    @MainActor func smoke() async {
        func wait(_ seconds: Double) async { try? await Task.sleep(nanoseconds: UInt64(seconds * 1e9)) }
        await wait(1)
        print("SMOKE newTrackSheetOnEntry=\(sheet?.id == "new")")
        await smokeShot("new-track-entry")
        sheet = nil
        if store.doc.tracks.isEmpty { store.addTrack(name: "Test", kind: "voice") }
        store.choosePreset("looks-can-kill")
        store.togglePlay(); await wait(3)
        print("SMOKE playing=\(store.isPlaying) playhead=\(store.doc.playhead) notice=\(store.notice ?? "-")")
        store.togglePlay(); await wait(1)
        store.toggleRecord(); await wait(4)
        print("SMOKE recording=\(store.isRecording) notice=\(store.notice ?? "-")")
        recordingView = true
        await smokeShot("studio-recording")
        recordingView = false
        store.toggleRecord(); await wait(2)
        print("SMOKE regions=\(store.doc.tracks.reduce(0) { $0 + $1.regions.count }) notice=\(store.notice ?? "-")")
        if let loop = LoopSynth.kinds.first { await store.addLoop(loop) }
        store.choosePreset("ditto-fx")
        await store.export(); await wait(8)
        print("SMOKE fx export=\(store.exportedFile?.lastPathComponent ?? "-") tracks=\(store.doc.tracks.count) notice=\(store.notice ?? "-")")
        store.notice = nil
        store.seek(to: 0)
        await smokeShot("studio")
        if let track = store.doc.tracks.first(where: { !$0.regions.isEmpty }), let clip = track.regions.first {
            store.changeClip(track.id, clip.id) { $0.transpose = 3; $0.reverse = true; $0.fadeIn = 1 }
            selectedClip = (track.id, clip.id)
            store.togglePlay()
            var waited = 0
            while !store.isPlaying && waited < 60 { await wait(1); waited += 1 }
            print("SMOKE clip playing=\(store.isPlaying) after=\(waited)s notice=\(store.notice ?? "-")")
            store.togglePlay()
            await smokeShot("clip")
            selectedClip = nil
        }
        for (name, item) in [("new-track", StudioSheet.newTrack), ("autopitch", .autoPitch), ("fx", .fx),
                             ("share", .share), ("publish", .publish)] {
            sheet = item
            await smokeShot(name)
            sheet = nil
            await wait(1)
        }
        let cover = UIImage().jpegData(compressionQuality: 0.8)
            ?? AppImages.find("cover-2").flatMap { try? Data(contentsOf: $0) } ?? Data()
        let ok = await store.publish(PublicationDraft(
            title: "Test song", description: "first one", genre: "Pop", masteringID: "universal",
            coverJPEG: cover, allowForks: true, bandName: nil))
        print("SMOKE published=\(ok) local=\(LocalPublications.all().count) notice=\(store.notice ?? "-")")
        dismiss()
        await smokeShot("home-track")
        print("SMOKE done")
        fflush(stdout)
    }
}
SWIFT
grep -q "await smokeTour()" BunnifyApp.swift && grep -q "await smoke()" StudioView.swift
xcodebuild -scheme Bunnify -destination 'generic/platform=iOS Simulator' -derivedDataPath /tmp/dd2 CODE_SIGNING_ALLOWED=NO build > /tmp/smoke-build.log 2>&1 || { grep error: /tmp/smoke-build.log | sort -u; exit 1; }
APP="$(find /tmp/dd2/Build/Products -maxdepth 2 -name '*.app' | head -1)"
xcrun simctl uninstall "$UDID" $ID || true
xcrun simctl install "$UDID" "$APP"
xcrun simctl privacy "$UDID" grant microphone $ID || true
xcrun simctl launch --console-pty "$UDID" $ID > /tmp/tour.log 2>&1 &
seen=""
for i in $(seq 1 360); do
  sleep 1
  for name in $(grep -oE "^SHOT [a-z-]+" /tmp/tour.log 2>/dev/null | awk '{print $2}' | tr -d '\r'); do
    case " $seen " in *" $name "*) ;; *)
      seen="$seen $name"
      xcrun simctl io "$UDID" screenshot "/tmp/shot-$name.png" >/dev/null 2>&1 || true ;;
    esac
  done
  grep -q "SMOKE done" /tmp/tour.log && break
done
grep -E "SMOKE|Fatal|fatal|required condition|Terminating" /tmp/tour.log | head -30 || true
if grep -q "SMOKE done" /tmp/tour.log; then echo "SMOKE tour: finished"; else echo "SMOKE tour: DID NOT FINISH"; FAILED=1; fi
xcrun simctl terminate "$UDID" $ID || true
for name in $seen; do [ -f "/tmp/shot-$name.png" ] && show "$name" "/tmp/shot-$name.png"; done
exit $FAILED
