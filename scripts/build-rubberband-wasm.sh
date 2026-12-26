#!/usr/bin/env bash
# Builds the Rubber Band 4.x AutoPitch WASM bridge.
#
# Requirements:
#   - Emscripten SDK (set EMSDK to its checkout, e.g. /path/to/emsdk)
#   - Rubber Band Library 4.0.0 source (set RUBBERBAND_SRC, e.g. /path/to/rubberband)
#     git clone --depth 1 --branch v4.0.0 https://github.com/breakfastquay/rubberband.git
#
# Outputs:
#   public/wasm/rubberband.js   (ES module factory, bundled into the AudioWorklet)
#   public/wasm/rubberband.wasm (fetched by the main thread and sent to the worklet)
#
# Rubber Band Library is Copyright 2007-2024 Particular Programs Ltd. and is
# licensed under the GNU GPL v2 or a commercial licence. See
# public/wasm/RUBBERBAND-LICENSE.txt.
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
EMSDK="${EMSDK:-/tmp/emsdk}"
RUBBERBAND_SRC="${RUBBERBAND_SRC:-/tmp/rubberband}"
BUILD_DIR="${BUILD_DIR:-/tmp/souflee-rubberband-build}"

# shellcheck disable=SC1091
source "$EMSDK/emsdk_env.sh" >/dev/null 2>&1

# Some minimal Linux images lack libatomic.so.1, which binaryen's wasm-opt links against.
if ldd "$EMSDK/upstream/bin/wasm-opt" 2>/dev/null | grep -q "libatomic.so.1 => not found"; then
  ATOMIC="$(find /usr/lib /usr/lib64 -name 'libatomic.so.1*' 2>/dev/null | grep -v '/32/' | head -1)"
  if [ -n "$ATOMIC" ]; then
    mkdir -p "$EMSDK/lib"
    ln -sf "$ATOMIC" "$EMSDK/lib/libatomic.so.1"
    export LD_LIBRARY_PATH="$EMSDK/lib:${LD_LIBRARY_PATH:-}"
  fi
fi

mkdir -p "$BUILD_DIR" "$ROOT/public/wasm"

EXPORTS='["_rb_create","_rb_get_block_size","_rb_get_latency_frames","_rb_get_channels","_rb_set_pitch_scale","_rb_set_formant_preserved","_rb_reset","_rb_process","_rb_destroy","_rb_get_last_error","_malloc","_free"]'

em++ -O3 -std=c++17 \
  -I "$RUBBERBAND_SRC" \
  "$ROOT/src/audio/autopitch/rubberband/rubberband-bridge.cpp" \
  "$RUBBERBAND_SRC/single/RubberBandSingle.cpp" \
  -o "$BUILD_DIR/rubberband.js" \
  -s WASM=1 \
  -s MODULARIZE=1 \
  -s EXPORT_NAME=createRubberBandModule \
  -s EXPORT_ES6=1 \
  -s ENVIRONMENT=web,worker \
  -s ALLOW_MEMORY_GROWTH=1 \
  -s INITIAL_MEMORY=33554432 \
  -s STACK_SIZE=5242880 \
  -s EXPORTED_FUNCTIONS="$EXPORTS" \
  -s EXPORTED_RUNTIME_METHODS='["HEAPF32","HEAPU8","HEAPF64","HEAP32"]' \
  -s FILESYSTEM=0 \
  -s ASSERTIONS=0 \
  --no-entry

cp "$BUILD_DIR/rubberband.js" "$ROOT/public/wasm/rubberband.js"
cp "$BUILD_DIR/rubberband.wasm" "$ROOT/public/wasm/rubberband.wasm"
cp "$RUBBERBAND_SRC/COPYING" "$ROOT/public/wasm/RUBBERBAND-LICENSE.txt"

echo "Built public/wasm/rubberband.js ($(wc -c < "$ROOT/public/wasm/rubberband.js") bytes)"
echo "Built public/wasm/rubberband.wasm ($(wc -c < "$ROOT/public/wasm/rubberband.wasm") bytes)"
