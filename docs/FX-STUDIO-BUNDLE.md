# FX Studio bundle

Source archive: user-provided `fx-studio-github.zip`.

The archive contains a standalone browser FX studio with 70 Airwindows effects, user presets, shareable preset codes, an effect chain limited to 12 slots, and WAV export.

## Russian effect labels

The stable machine identifiers are preserved in `public/fx-studio/effects.ru.json`. The `id` field must remain unchanged because preset serialization uses the original effect ordering/identifiers. The `name` field is the human-readable Russian label intended for UI display.

## Integration status

The Russian effect catalog has been added to the Soufleè feature branch. The standalone `index.html` from the archive has **not** yet been mounted as a route in the main app; it contains a large embedded WebAssembly payload and needs a deliberate integration pass rather than being pasted into the existing Studio screen. Do not treat this catalog-only commit as a deployed FX Studio UI.

See `docs/licenses/FX-STUDIO-BUNDLE.md` for the license notice supplied with the archive.
