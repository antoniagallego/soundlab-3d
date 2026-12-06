import type { Reading, Settings } from './physics'

export type AudioMode = 'input' | 'low' | 'high' | 'both'
export class LabAudio {
  private context?: AudioContext
  private output?: GainNode
  private oscillator?: OscillatorNode

  async enable() {
    this.context ??= new AudioContext()
    if (!this.output) {
      this.output = this.context.createGain()
      this.output.gain.value = 0
      this.output.connect(this.context.destination)
    }
    await this.context.resume()
  }

  update(active: boolean, mode: AudioMode, volume: number, s: Settings, reading: Reading) {
    const context = this.context, output = this.output
    if (!context || !output) return
    if (!active || !reading.vin) {
      output.gain.setValueAtTime(0, context.currentTime)
      this.oscillator?.stop()
      this.oscillator?.disconnect()
      this.oscillator = undefined
      return
    }
    const { low, high } = reading
    const coefficient = {
      input: { re: 1, im: 0 },
      low: low.transfer,
      high: high.transfer,
      both: { re: (low.transfer.re + high.transfer.re) / 2, im: (low.transfer.im + high.transfer.im) / 2 },
    }[mode]
    const now = context.currentTime
    const oscillator = this.oscillator ?? context.createOscillator()
    oscillator.setPeriodicWave(context.createPeriodicWave(
      new Float32Array([0, coefficient.im]), new Float32Array([0, coefficient.re]), { disableNormalization: true },
    ))
    oscillator.frequency.setTargetAtTime(s.frequency, now, .007)
    if (!this.oscillator) {
      oscillator.frequency.value = s.frequency
      oscillator.connect(output)
      oscillator.start()
      this.oscillator = oscillator
    }
    output.gain.setTargetAtTime(.55 * volume * s.voltage / (s.voltage + 5), now, .012)
  }
}

