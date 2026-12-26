/*
 * Rubber Band WASM bridge for Souflee Studio AutoPitch.
 *
 * Uses RubberBand::RubberBandLiveShifter from Rubber Band Library 4.x
 * (Copyright 2007-2024 Particular Programs Ltd., GPL v2 / commercial licence).
 * Compile together with single/RubberBandSingle.cpp from the Rubber Band 4.x
 * source tree; see scripts/build-rubberband-wasm.sh.
 *
 * Real-time rules honoured here:
 *  - every buffer is allocated inside rb_create();
 *  - rb_process() performs no allocation, locking or logging;
 *  - mono (1 channel) and stereo (2 channels) are both supported.
 */

#include <rubberband/RubberBandLiveShifter.h>

#include <algorithm>
#include <cmath>
#include <cstddef>
#include <cstring>
#include <new>
#include <vector>

#ifdef __EMSCRIPTEN__
#include <emscripten/emscripten.h>
#define RB_EXPORT EMSCRIPTEN_KEEPALIVE
#else
#define RB_EXPORT
#endif

namespace {

constexpr int kMaxChannels = 2;
constexpr int kMinSampleRate = 8000;
constexpr int kMaxSampleRate = 192000;
constexpr int kMaxFramesPerCall = 8192;
constexpr float kMinPitchScale = 0.5f;
constexpr float kMaxPitchScale = 2.0f;
constexpr int kQueueBlocks = 4;

char g_lastError[256] = {0};

void setLastError(const char* message) {
  std::strncpy(g_lastError, message, sizeof(g_lastError) - 1);
  g_lastError[sizeof(g_lastError) - 1] = '\0';
}

struct RubberBandBridge {
  int sampleRate = 0;
  int channels = 0;
  int blockSize = 0;
  RubberBand::RubberBandLiveShifter* shifter = nullptr;

  // De-interleaved storage for one shifter block.
  std::vector<float> inputPlanes;   // channels * blockSize
  std::vector<float> outputPlanes;  // channels * blockSize
  std::vector<const float*> inputPointers;
  std::vector<float*> outputPointers;

  // Input accumulator (de-interleaved) so rb_process accepts any block size.
  std::vector<float> accumulator;  // channels * blockSize
  int accumulatorFill = 0;

  // Output FIFO (de-interleaved ring buffer).
  std::vector<float> queue;  // channels * queueCapacity
  int queueCapacity = 0;
  int queueRead = 0;
  int queueCount = 0;

  bool formantPreserved = true;

  void enqueueOutput() {
    for (int c = 0; c < channels; ++c) {
      const float* src = &outputPlanes[static_cast<size_t>(c) * blockSize];
      float* ring = &queue[static_cast<size_t>(c) * queueCapacity];
      int write = (queueRead + queueCount) % queueCapacity;
      for (int i = 0; i < blockSize; ++i) {
        ring[write] = src[i];
        if (++write == queueCapacity) write = 0;
      }
    }
    queueCount += blockSize;
    if (queueCount > queueCapacity) queueCount = queueCapacity;
  }

  void runShifterBlock() {
    for (int c = 0; c < channels; ++c) {
      inputPointers[static_cast<size_t>(c)] = &accumulator[static_cast<size_t>(c) * blockSize];
      outputPointers[static_cast<size_t>(c)] = &outputPlanes[static_cast<size_t>(c) * blockSize];
    }
    shifter->shift(inputPointers.data(), outputPointers.data());
    enqueueOutput();
  }
};

}  // namespace

extern "C" {

RB_EXPORT void* rb_create(int sampleRate, int channels) {
  setLastError("");
  if (channels < 1 || channels > kMaxChannels) {
    setLastError("rb_create: channels must be 1 (mono) or 2 (stereo)");
    return nullptr;
  }
  if (sampleRate < kMinSampleRate || sampleRate > kMaxSampleRate) {
    setLastError("rb_create: unsupported sample rate");
    return nullptr;
  }

  RubberBandBridge* bridge = new (std::nothrow) RubberBandBridge();
  if (!bridge) {
    setLastError("rb_create: out of memory");
    return nullptr;
  }
  bridge->sampleRate = sampleRate;
  bridge->channels = channels;

  try {
    const RubberBand::RubberBandLiveShifter::Options options =
        RubberBand::RubberBandLiveShifter::OptionWindowMedium |
        RubberBand::RubberBandLiveShifter::OptionFormantPreserved |
        RubberBand::RubberBandLiveShifter::OptionChannelsApart;

    bridge->shifter =
        new RubberBand::RubberBandLiveShifter(static_cast<size_t>(sampleRate),
                                              static_cast<size_t>(channels), options);
    bridge->shifter->setDebugLevel(0);
    bridge->shifter->setPitchScale(1.0);
    bridge->blockSize = static_cast<int>(bridge->shifter->getBlockSize());

    if (bridge->blockSize <= 0 || bridge->blockSize > kMaxFramesPerCall) {
      setLastError("rb_create: unexpected Rubber Band block size");
      delete bridge->shifter;
      delete bridge;
      return nullptr;
    }

    const size_t planeCount = static_cast<size_t>(channels) * static_cast<size_t>(bridge->blockSize);
    bridge->inputPlanes.assign(planeCount, 0.0f);
    bridge->outputPlanes.assign(planeCount, 0.0f);
    bridge->accumulator.assign(planeCount, 0.0f);
    bridge->inputPointers.resize(static_cast<size_t>(channels), nullptr);
    bridge->outputPointers.resize(static_cast<size_t>(channels), nullptr);

    bridge->queueCapacity = bridge->blockSize * kQueueBlocks;
    bridge->queue.assign(static_cast<size_t>(channels) * static_cast<size_t>(bridge->queueCapacity), 0.0f);
    bridge->queueRead = 0;
    bridge->queueCount = 0;
    bridge->accumulatorFill = 0;
  } catch (const std::bad_alloc&) {
    setLastError("rb_create: out of memory while allocating buffers");
    delete bridge->shifter;
    delete bridge;
    return nullptr;
  } catch (...) {
    setLastError("rb_create: Rubber Band initialization failed");
    delete bridge->shifter;
    delete bridge;
    return nullptr;
  }

  return bridge;
}

RB_EXPORT int rb_get_block_size(void* instance) {
  auto* bridge = static_cast<RubberBandBridge*>(instance);
  return bridge ? bridge->blockSize : 0;
}

RB_EXPORT int rb_get_latency_frames(void* instance) {
  auto* bridge = static_cast<RubberBandBridge*>(instance);
  if (!bridge || !bridge->shifter) return 0;
  const size_t delay = bridge->shifter->getStartDelay();
  const size_t total = delay + static_cast<size_t>(bridge->blockSize);
  return static_cast<int>(total);
}

RB_EXPORT int rb_get_channels(void* instance) {
  auto* bridge = static_cast<RubberBandBridge*>(instance);
  return bridge ? bridge->channels : 0;
}

RB_EXPORT void rb_set_pitch_scale(void* instance, float ratio) {
  auto* bridge = static_cast<RubberBandBridge*>(instance);
  if (!bridge || !bridge->shifter || !std::isfinite(ratio)) return;
  const float clamped = std::max(kMinPitchScale, std::min(kMaxPitchScale, ratio));
  bridge->shifter->setPitchScale(static_cast<double>(clamped));
}

RB_EXPORT void rb_set_formant_preserved(void* instance, int enabled) {
  auto* bridge = static_cast<RubberBandBridge*>(instance);
  if (!bridge || !bridge->shifter) return;
  const bool wanted = enabled != 0;
  if (wanted == bridge->formantPreserved) return;
  bridge->formantPreserved = wanted;
  const RubberBand::RubberBandLiveShifter::Options options =
      wanted ? RubberBand::RubberBandLiveShifter::OptionFormantPreserved
             : RubberBand::RubberBandLiveShifter::OptionFormantShifted;
  bridge->shifter->setFormantOption(options);
}

RB_EXPORT void rb_reset(void* instance) {
  auto* bridge = static_cast<RubberBandBridge*>(instance);
  if (!bridge || !bridge->shifter) return;
  bridge->shifter->reset();
  bridge->accumulatorFill = 0;
  bridge->queueRead = 0;
  bridge->queueCount = 0;
  std::fill(bridge->accumulator.begin(), bridge->accumulator.end(), 0.0f);
  std::fill(bridge->queue.begin(), bridge->queue.end(), 0.0f);
}

RB_EXPORT void rb_process(void* instance, const float* input, float* output, int frames) {
  auto* bridge = static_cast<RubberBandBridge*>(instance);
  if (!bridge || !bridge->shifter || !output || frames <= 0) return;
  if (frames > kMaxFramesPerCall) return;
  if (!input) {
    std::memset(output, 0, sizeof(float) * static_cast<size_t>(frames) * static_cast<size_t>(bridge->channels));
    return;
  }

  const int channels = bridge->channels;
  const int blockSize = bridge->blockSize;
  int consumed = 0;

  while (consumed < frames) {
    const int space = blockSize - bridge->accumulatorFill;
    const int take = std::min(space, frames - consumed);
    for (int c = 0; c < channels; ++c) {
      float* plane = &bridge->accumulator[static_cast<size_t>(c) * blockSize + bridge->accumulatorFill];
      for (int i = 0; i < take; ++i) {
        plane[i] = input[static_cast<size_t>(consumed + i) * channels + c];
      }
    }
    bridge->accumulatorFill += take;
    consumed += take;
    if (bridge->accumulatorFill == blockSize) {
      bridge->runShifterBlock();
      bridge->accumulatorFill = 0;
    }
  }

  int produced = 0;
  while (produced < frames) {
    if (bridge->queueCount == 0) {
      // Start-up underrun: emit silence until the first shifter block exits.
      const int zeros = frames - produced;
      for (int i = 0; i < zeros; ++i) {
        for (int c = 0; c < channels; ++c) {
          output[static_cast<size_t>(produced + i) * channels + c] = 0.0f;
        }
      }
      break;
    }
    const int available = std::min(bridge->queueCount, frames - produced);
    for (int c = 0; c < channels; ++c) {
      const float* ring = &bridge->queue[static_cast<size_t>(c) * bridge->queueCapacity];
      int read = bridge->queueRead;
      for (int i = 0; i < available; ++i) {
        output[static_cast<size_t>(produced + i) * channels + c] = ring[read];
        if (++read == bridge->queueCapacity) read = 0;
      }
    }
    bridge->queueRead = (bridge->queueRead + available) % bridge->queueCapacity;
    bridge->queueCount -= available;
    produced += available;
  }
}

RB_EXPORT void rb_destroy(void* instance) {
  auto* bridge = static_cast<RubberBandBridge*>(instance);
  if (!bridge) return;
  delete bridge->shifter;
  bridge->shifter = nullptr;
  delete bridge;
}

RB_EXPORT const char* rb_get_last_error(void) {
  return g_lastError;
}

}  // extern "C"
