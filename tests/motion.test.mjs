import { test } from 'node:test'
import assert from 'node:assert/strict'
import { initial, solve } from '../src/physics.ts'
import { acousticScale, advancePhase, currentArrows, displacement, visualRate } from '../src/motion.ts'

test('el sentido de desplazamiento sigue la corriente instantánea en ambas ramas y el retorno', () => {
  for (const frequency of [100, 2000, 10000]) {
    const reading = solve({ ...initial, frequency })
    for (const key of ['low', 'high', 'total']) {
      const at = key === 'total' ? reading.currentAt : reading[key].currentAt
      for (const angle of [.7, .7 + Math.PI]) {
        const d = (displacement(reading, key, angle + 1e-4) - displacement(reading, key, angle - 1e-4)) / 2e-4
        assert.ok(Math.abs(d - at(angle)) < 1e-8)
      }
    }
  }
})

test('las flechas invierten sentido y movimiento en fase con cada corriente', () => {
  for (const frequency of [100, 2000, 10000]) {
    const reading = solve({ ...initial, frequency })
    for (const key of ['low', 'high', 'total']) {
      const zero = key === 'total'
        ? -Math.atan2(reading.currentAt(0), reading.currentAt(Math.PI / 2))
        : -reading[key].phase
      assert.ok(currentArrows(reading, key, zero).brightness < 1e-8)
      const before = currentArrows(reading, key, zero - .08)
      const after = currentArrows(reading, key, zero + .08)
      assert.equal(before.direction, -1)
      assert.equal(after.direction, 1)
      assert.ok(currentArrows(reading, key, zero - .16).shift > before.shift)
      assert.ok(currentArrows(reading, key, zero + .16).shift > after.shift)
      assert.ok(after.brightness < currentArrows(reading, key, zero + .2).brightness)
    }
    assert.equal(currentArrows(reading, 'low', 0).direction, -1)
    assert.equal(currentArrows(reading, 'high', 0).direction, 1)
    const angle = -.3
    const common = reading.low.currentAt(angle) + reading.high.currentAt(angle)
    assert.equal(currentArrows(reading, 'total', angle).direction, Math.sign(common))
  }
  const off = solve({ ...initial, powered: false })
  assert.equal(currentArrows(off, 'total', 1).brightness, 0)
  assert.equal(Math.abs(currentArrows(off, 'low', 1).shift), 0)
})

test('pausa y cámara lenta conservan fase y frecuencia física', () => {
  const rate = visualRate(2000, 1)
  assert.equal(advancePhase(1, .2, rate, false), 1)
  assert.equal(advancePhase(0, .2, rate, true), advancePhase(0, 1, rate * .2, true))
  assert.equal(visualRate(2000, .2), rate * .2)
  assert.ok(acousticScale(100).scene > acousticScale(2000).scene)
  assert.ok(acousticScale(2000).scene > acousticScale(10000).scene)
  assert.equal(acousticScale(2000).meters, .1715)
})
