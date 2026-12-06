import { TAU, type Reading } from './physics.ts'

export type CircuitPath = 'low' | 'high' | 'total'

export function displacement(r: Reading, path: CircuitPath, angle: number) {
  const integral = (b: Reading['low']) => -Math.SQRT2 * b.current * Math.cos(angle + b.phase)
  return path === 'total' ? integral(r.low) + integral(r.high) : integral(r[path])
}

export function currentArrows(r: Reading, path: CircuitPath, angle: number) {
  const current = path === 'total' ? r.currentAt(angle) : r[path].currentAt(angle)
  const largestPeak = Math.SQRT2 * Math.max(r.totalCurrent, r.low.current, r.high.current)
  // A common normalization preserves ratios between branches at a given setting.
  const reference = .18 + largestPeak
  const magnitude = Math.min(1, Math.abs(current) / reference)
  return {
    direction: current < 0 ? -1 : 1,
    shift: displacement(r, path, angle) / reference,
    brightness: .96 * magnitude ** .64,
  }
}

export function acousticScale(frequency: number) {
  return {
    meters: 343 / frequency,
    scene: 1.72 - 1.29 * Math.log(frequency / 20) / Math.log(1000),
  }
}

export function visualRate(frequency: number, speed: number) {
  return speed * (.55 + .6 * Math.log(frequency / 20) / Math.log(1000))
}

export function advancePhase(angle: number, elapsed: number, rate: number, running: boolean) {
  return running ? (angle + elapsed * rate * TAU) % TAU : angle
}
