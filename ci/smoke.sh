#!/bin/bash
# Launches the app in an iPad simulator, opens the studio, plays, records and exports.
set -eo pipefail
ID=com.bunnify.app
UDID=$(xcrun simctl list devices available | grep "iPad" | head -1 | grep -oE "[0-9A-F-]{36}")
xcrun simctl boot "$UDID" || true
xcrun simctl bootstatus "$UDID" -b >/dev/null

run() { # $1 = name, $2 = .app path, $3 = seconds before the screenshot
  xcrun simctl install "$UDID" "$2"
  xcrun simctl privacy "$UDID" grant microphone $ID || true
  xcrun simctl launch --console-pty "$UDID" $ID > /tmp/$1.log 2>&1 &
  sleep "$3"
  xcrun simctl io "$UDID" screenshot /tmp/$1.png >/dev/null
  if xcrun simctl spawn "$UDID" launchctl list | grep -q "$ID"; then echo "SMOKE $1: app is running"; else echo "SMOKE $1: APP CRASHED"; FAILED=1; fi
  xcrun simctl terminate "$UDID" $ID || true
  grep -E "SMOKE|Fatal|fatal|required condition|Terminating" /tmp/$1.log | head -30 || true
  sips -Z 1000 -s format jpeg -s formatOptions 45 /tmp/$1.png --out /tmp/$1.jpg >/dev/null
  echo "BEGINSHOT $1"; base64 -i /tmp/$1.jpg | fold -w 200; echo "ENDSHOT $1"
}
FAILED=0
run start "$(find /tmp/dd/Build/Products -maxdepth 2 -name '*.app' | head -1)" 20

# Test-only copy that jumps straight into the studio.
mkdir -p /tmp/smoke && cp -R Bunnify.swiftpm /tmp/smoke/
cd /tmp/smoke/Bunnify.swiftpm
sed -i '' 's/            AuthView()/            StudioView(userID: nil)/' BunnifyApp.swift
sed -i '' 's/\.task { await store\.load() }/.task { await store.load(); await smoke() }/' StudioView.swift
cat >> StudioView.swift <<'SWIFT'

extension StudioView {
    @MainActor func smoke() async {
        func wait(_ seconds: Double) async { try? await Task.sleep(nanoseconds: UInt64(seconds * 1e9)) }
        await wait(2)
        if store.doc.tracks.isEmpty { store.addTrack(name: "Test", kind: "voice") }
        store.choosePreset("looks-can-kill")
        store.togglePlay(); await wait(3)
        print("SMOKE playing=\(store.isPlaying) playhead=\(store.doc.playhead) notice=\(store.notice ?? "-")")
        store.togglePlay(); await wait(1)
        store.toggleRecord(); await wait(4)
        print("SMOKE recording=\(store.isRecording) notice=\(store.notice ?? "-")")
        store.toggleRecord(); await wait(2)
        print("SMOKE regions=\(store.doc.tracks.reduce(0) { $0 + $1.regions.count }) notice=\(store.notice ?? "-")")
        await store.export(); await wait(8)
        store.choosePreset("my-soul")
        if let loop = LoopSynth.kinds.first { await store.addLoop(loop) }
        store.choosePreset("ditto-fx")
        await store.export(); await wait(8)
        print("SMOKE fx export=\(store.exportedFile?.lastPathComponent ?? "-") tracks=\(store.doc.tracks.count) notice=\(store.notice ?? "-")")
        for item in [StudioSheet.loops, .lyrics, .mastering, .history, .autoPitch, .fx] {
            sheet = item
            await wait(1.5)
            sheet = nil
            await wait(1)
        }
        showAutomation = true
        sheet = .fx
        print("SMOKE exported=\(store.exportedFile?.lastPathComponent ?? "-") notice=\(store.notice ?? "-")")
        fflush(stdout)
    }
}
SWIFT
grep -q "StudioView(userID: nil)" BunnifyApp.swift && grep -q "await smoke()" StudioView.swift
xcodebuild -scheme Bunnify -destination 'generic/platform=iOS Simulator' -derivedDataPath /tmp/dd2 CODE_SIGNING_ALLOWED=NO build > /tmp/smoke-build.log 2>&1 || { grep error: /tmp/smoke-build.log | sort -u; exit 1; }
run studio "$(find /tmp/dd2/Build/Products -maxdepth 2 -name '*.app' | head -1)" 80
exit $FAILED
