/*
 * Rubber Band WASM bridge for Souflee Studio AutoPitch.
 *
 * Bridges RubberBand::RubberBandLiveShifter (Rubber Band Library 4.x) to a
 * small C ABI that can be called from an AudioWorklet through Emscripten.
 *
 * Rubber Band Library is Copyright 2007-2024 Particular Programs Ltd.
 * It is used under the GNU General Public License v2 or a commercial licence;
 * see public/wasm/RUBBERBAND-LICENSE.txt for the full licence text.
 */

#ifndef SOUFLEE_RUBBERBAND_BRIDGE_H
#define SOUFLEE_RUBBERBAND_BRIDGE_H

#ifdef __cplusplus
extern "C" {
#endif

/* Creates a live pitch shifter. Returns NULL on failure; rb_get_last_error()
 * then holds a human readable reason. */
void* rb_create(int sampleRate, int channels);

/* Fixed number of frames that rb_process consumes from its input stream. */
int rb_get_block_size(void* instance);

/* Total processing latency in frames (shifter block + algorithmic start delay). */
int rb_get_latency_frames(void* instance);

int rb_get_channels(void* instance);

/* Pitch ratio is target frequency / source frequency. Clamped to 0.5 .. 2.0. */
void rb_set_pitch_scale(void* instance, float ratio);

/* Toggles Rubber Band's formant preservation option at runtime. */
void rb_set_formant_preserved(void* instance, int enabled);

/* Clears all internal buffers (used when re-enabling a bypassed shifter). */
void rb_reset(void* instance);

/* Processes `frames` interleaved frames. The shifter itself works on fixed
 * blocks of rb_get_block_size() frames; this function buffers input and
 * output internally so callers may pass any block size. The first
 * rb_get_latency_frames() output frames are the shifter's start-up delay. */
void rb_process(void* instance, const float* input, float* output, int frames);

void rb_destroy(void* instance);

/* Pointer to the last initialization error message (C string). */
const char* rb_get_last_error(void);

#ifdef __cplusplus
}
#endif

#endif
