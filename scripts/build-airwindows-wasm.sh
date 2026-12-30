#!/usr/bin/env bash
set -euo pipefail

SOURCE_DIR="${AIRWINDOWS_SOURCE_DIR:-.vendor/airwindows-wasm}"
EXPECTED_COMMIT="fac6a155b9ee653e91aed2ffd5d1e3b1fd012c61"

if [[ ! -f "${SOURCE_DIR}/scripts/build-wasm.sh" ]]; then
  echo "Airwindows WASM source checkout not found: ${SOURCE_DIR}" >&2
  exit 1
fi

ACTUAL_COMMIT="$(git -C "${SOURCE_DIR}" rev-parse HEAD)"
if [[ "${ACTUAL_COMMIT}" != "${EXPECTED_COMMIT}" ]]; then
  echo "Airwindows WASM source revision mismatch: expected ${EXPECTED_COMMIT}, got ${ACTUAL_COMMIT}" >&2
  exit 1
fi

bash "${SOURCE_DIR}/scripts/build-wasm.sh"
node "${SOURCE_DIR}/scripts/smoke-test-wasm.mjs"

mkdir -p public/wasm docs/licenses
cp "${SOURCE_DIR}/build-wasm/airwindows_fx.mjs" public/wasm/airwindows_fx.mjs
cp "${SOURCE_DIR}/build-wasm/airwindows_fx.wasm" public/wasm/airwindows_fx.wasm
cp "${SOURCE_DIR}/LICENSE.md" docs/licenses/AIRWINDOWS-WASM-LICENSE.md
cp "${SOURCE_DIR}/SOURCE.md" docs/licenses/AIRWINDOWS-WASM-SOURCE.md

# Fail the build on malformed worker / worklet modules before publishing assets.
node --input-type=module --check < public/wasm/airwindows-live.worklet.js
node --input-type=module --check < public/wasm/airwindows-render.worker.js
node --check public/wasm/airwindows_fx.mjs
node --check scripts/write-airwindows-runtime-info.mjs

AIRWINDOWS_SOURCE_COMMIT="$ACTUAL_COMMIT" node scripts/write-airwindows-runtime-info.mjs

echo "Airwindows realtime WASM assets built and copied from $ACTUAL_COMMIT."
