#!/usr/bin/env bash
set -euo pipefail

# Reproducible, opt-in research build of the upstream SwiftF0 browser runtime.
# The upstream training corpus is CC BY-NC-SA 4.0. Do not use these weights in
# a commercial product without obtaining independent written licensing advice.

if [[ "${SWIFTF0_RESEARCH_ONLY:-}" != "1" ]]; then
  echo "Refusing to build SwiftF0 weights without explicit research-only acknowledgement." >&2
  echo "Set SWIFTF0_RESEARCH_ONLY=1 only for non-commercial evaluation." >&2
  exit 2
fi

ROOT="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")/.." && pwd)"
WORK="${SWIFTF0_WORK_DIR:-$ROOT/.swiftf0-build}"
OUT="${SWIFTF0_OUTPUT_DIR:-$ROOT/public/wasm/swiftf0}"
TRAINING_COMMIT="a3095d23d79097ed7f5fad59d1cb2e2a826501a8"
ORT_COMMIT="2e2543fbe9fae542f921d47a72d21d5a4ef0b710"
MODEL_SHA256="6385e8c2ebc3872e82c9ff5946228de44cd3be77a750ea53698b7dbfe94b0a22"
MODEL_URL="https://raw.githubusercontent.com/lars76/swift-f0-training/$TRAINING_COMMIT/runs/seed1/model.onnx"

: "${SWIFTF0_ORT_DIR:?Set SWIFTF0_ORT_DIR to an ONNX Runtime 1.29.0 checkout with Emscripten 4.0.23 installed}"
: "${SWIFTF0_PROTOC:?Set SWIFTF0_PROTOC to native protoc 3.21.12}"
: "${SWIFTF0_ORT_WEB_DIR:?Set SWIFTF0_ORT_WEB_DIR to the onnxruntime-web@1.29.0 package directory}"

for tool in curl sha256sum git bash; do
  command -v "$tool" >/dev/null || { echo "Missing required tool: $tool" >&2; exit 1; }
done

mkdir -p "$WORK"
TRAINING_DIR="$WORK/swift-f0-training"
if [[ ! -d "$TRAINING_DIR/.git" ]]; then
  git clone --filter=blob:none https://github.com/lars76/swift-f0-training.git "$TRAINING_DIR"
fi
git -C "$TRAINING_DIR" fetch --depth 1 origin "$TRAINING_COMMIT"
git -C "$TRAINING_DIR" checkout --detach "$TRAINING_COMMIT"

MODEL="$WORK/model.onnx"
curl --fail --location --retry 3 "$MODEL_URL" -o "$MODEL"
printf '%s  %s\n' "$MODEL_SHA256" "$MODEL" | sha256sum --check --status || {
  echo "SwiftF0 model checksum mismatch; refusing to build." >&2
  exit 1
}

[[ -f "$TRAINING_DIR/web/build.sh" ]] || { echo "Pinned upstream build.sh is missing." >&2; exit 1; }
bash "$TRAINING_DIR/web/build.sh" \
  --model "$MODEL" \
  --source-dir "$SWIFTF0_ORT_DIR" \
  --protoc "$SWIFTF0_PROTOC" \
  --js-package "$SWIFTF0_ORT_WEB_DIR" \
  --output "$OUT" \
  --work-dir "$WORK/web-work" \
  --build-dir "$WORK/ort-build"

echo "Research runtime built at: $OUT"
echo "This does not enable SwiftF0 in Soufleè's production detector."
