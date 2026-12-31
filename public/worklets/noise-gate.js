// Noise gate used by the phone studio's per-track FX chains.
class NoiseGateProcessor extends AudioWorkletProcessor {
  static get parameterDescriptors() {
    return [
      { name: "thresholdDb", defaultValue: -46.3, minValue: -90, maxValue: 0, automationRate: "k-rate" },
      { name: "attackMs", defaultValue: 4, minValue: 0, maxValue: 100, automationRate: "k-rate" },
      { name: "releaseMs", defaultValue: 441, minValue: 5, maxValue: 2000, automationRate: "k-rate" },
    ]
  }

  constructor() {
    super()
    this.gain = 0
  }

  process(inputs, outputs, parameters) {
    const input = inputs[0]
    const output = outputs[0]
    if (!output || output.length === 0) return true
    if (!input || input.length === 0) {
      for (const channel of output) channel.fill(0)
      return true
    }

    const frames = output[0].length
    const threshold = Math.pow(10, (parameters.thresholdDb[0] ?? -46.3) / 20)
    const attackSamples = Math.max(0.1, parameters.attackMs[0] ?? 4) * 0.001 * sampleRate
    const releaseSamples = Math.max(1, parameters.releaseMs[0] ?? 441) * 0.001 * sampleRate
    const attack = 1 - Math.exp(-1 / attackSamples)
    const release = 1 - Math.exp(-1 / releaseSamples)

    let peak = 0
    for (let channel = 0; channel < input.length; channel++) {
      const data = input[channel]
      for (let i = 0; i < data.length; i++) {
        const value = Math.abs(data[i])
        if (value > peak) peak = value
      }
    }

    const target = peak >= threshold ? 1 : 0
    const coefficient = target > this.gain ? attack : release

    for (let i = 0; i < frames; i++) {
      this.gain += (target - this.gain) * coefficient
      for (let channel = 0; channel < output.length; channel++) {
        const source = input[Math.min(channel, input.length - 1)]
        output[channel][i] = (source ? source[i] : 0) * this.gain
      }
    }
    return true
  }
}

registerProcessor("noise-gate", NoiseGateProcessor)
