export const TAU = 2 * Math.PI
export const PEAK = Math.SQRT2
export const initial = {
  frequency: 2000, voltage: 5, resistance: 8,
  inductance: 8 / (TAU * 2000), capacitance: 1 / (TAU * 2000 * 8),
  powered: true,
}
export type Settings = typeof initial

export function solve(s: Settings) {
  const w = TAU * s.frequency
  const vin = s.powered ? s.voltage : 0
  function branch(x: number, cutoff: number) {
    const magnitude = Math.hypot(s.resistance, x)
    const phase = -Math.atan2(x, s.resistance)
    const gain = s.resistance / magnitude
    const current = vin / magnitude
    const currentAt = (angle: number) => PEAK * current * Math.sin(angle + phase)
    return {
      impedance: { re: s.resistance, im: x, magnitude }, phase, gain, cutoff,
      transfer: { re: gain * Math.cos(phase), im: gain * Math.sin(phase) },
      current, currentAt, output: current * s.resistance,
      outputAt: (angle: number) => s.resistance * currentAt(angle),
      power: current ** 2 * s.resistance, relativePower: gain ** 2,
      reactiveAt: (angle: number) => PEAK * current * x * Math.cos(angle + phase),
    }
  }
  const low = branch(w * s.inductance, s.resistance / (TAU * s.inductance))
  const high = branch(-1 / (w * s.capacitance), 1 / (TAU * s.resistance * s.capacitance))
  const totalCurrent = Math.hypot(
    low.current * Math.cos(low.phase) + high.current * Math.cos(high.phase),
    low.current * Math.sin(low.phase) + high.current * Math.sin(high.phase),
  )
  return { low, high, vin, totalCurrent, inputAt: (angle: number) => PEAK * vin * Math.sin(angle),
    currentAt: (angle: number) => low.currentAt(angle) + high.currentAt(angle) }
}
export type Reading = ReturnType<typeof solve>

