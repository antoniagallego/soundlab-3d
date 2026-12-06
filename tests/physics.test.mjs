import { test } from 'node:test'
import assert from 'node:assert/strict'
import { initial, solve, TAU } from '../src/physics.ts'

const near = (actual, expected) => assert.ok(Math.abs(actual - expected) < 1e-10, `${actual} ≠ ${expected}`)
test('los valores iniciales producen dos cortes de 2 kHz', () => {
  const { low, high, totalCurrent } = solve(initial)
  for (const b of [low, high]) {
    near(b.cutoff, 2000)
    near(b.gain, Math.SQRT1_2)
    near(b.relativePower, 0.5)
    near(b.power, 25 / 16)
  }
  near(low.phase, -Math.PI / 4)
  near(high.phase, Math.PI / 4)
  near(totalCurrent, 5 / 8)
})
test('100 Hz favorece graves y 10 kHz favorece agudos', () => {
  const at100 = solve({ ...initial, frequency: 100 })
  const at10000 = solve({ ...initial, frequency: 10000 })
  assert.ok(at100.low.gain > 0.99 && at100.high.gain < 0.05)
  assert.ok(at10000.high.gain > 0.98 && at10000.low.gain < 0.2)
})
test('cortes independientes, impedancias y ley de voltajes instantánea', () => {
  const settings = { ...initial, capacitance: initial.capacitance * 3, resistance: 12 }
  const reading = solve(settings)
  assert.ok(reading.low.relativePower + reading.high.relativePower > 1.2)
  for (const key of ['low', 'high']) {
    const b = reading[key]
    near(solve({ ...settings, frequency: b.cutoff })[key].relativePower, 0.5)
    near(b.impedance.re, 12)
    for (let phase = 0; phase < TAU; phase += 0.2) {
      near(b.outputAt(phase) + b.reactiveAt(phase), reading.inputAt(phase))
      near(reading.currentAt(phase), reading.low.currentAt(phase) + reading.high.currentAt(phase))
    }
  }
})
test('la fuente apagada anula la señal y conserva la transferencia', () => {
  const off = solve({ ...initial, powered: false })
  near(off.inputAt(1), 0)
  near(off.totalCurrent, 0)
  for (const b of [off.low, off.high]) {
    near(b.currentAt(1), 0)
    near(b.outputAt(1), 0)
    near(b.reactiveAt(1), 0)
    near(b.power, 0)
    near(b.gain, Math.SQRT1_2)
  }
})

