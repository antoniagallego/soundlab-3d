import { acousticScale } from './motion'
import type { Reading, Settings } from './physics'
import type { Focus } from './stage'

export const components = {
  source: { label: 'Generador', title: 'Generador de corriente alterna', info: 'Aplica una tensión sinusoidal a las dos ramas en paralelo.', section: false },
  coil: { label: 'Bobina', title: 'Bobina de núcleo de aire', info: 'La reactancia inductiva crece con la frecuencia. Su campo magnético sigue la corriente instantánea de graves.', section: true },
  capacitor: { label: 'Capacitor', title: 'Capacitor no polarizado', info: 'La reactancia capacitiva disminuye al subir la frecuencia. La tensión entre las placas determina la orientación del campo eléctrico.', section: true },
  woofer: { label: 'Graves', title: 'Parlante de graves', info: 'Recibe el voltaje de la rama inductiva. La resistencia representa su carga eléctrica y la membrana ilustra su vibración.', section: true },
  tweeter: { label: 'Agudos', title: 'Parlante de agudos', info: 'Recibe el voltaje de la rama capacitiva. El diafragma ilustra la respuesta al voltaje de salida.', section: true },
} satisfies Record<Exclude<Focus, 'all'>, { label: string; title: string; info: string; section: boolean }>

const n = (value: number, digits = 3) => value.toLocaleString('es-CO', { maximumFractionDigits: digits })

export function inspectionValues(focus: Exclude<Focus, 'all'>, s: Settings, r: Reading): [string, string][] {
  const low = r.low, high = r.high
  const phase = (b: typeof low) => n(b.phase * 180 / Math.PI, 1) + '°'
  const current = (b: typeof low) => n(b.current) + ' A RMS'
  const cutoff = (b: typeof low) => n(b.cutoff, 1) + ' Hz'
  if (focus === 'source') return [
    ['Frecuencia', n(s.frequency) + ' Hz'], ['Voltaje', n(r.vin) + ' V RMS'],
    ['Corriente total', n(r.totalCurrent) + ' A RMS'],
  ]
  if (focus === 'coil') return [
    ['Inductancia', n(s.inductance * 1000, 5) + ' mH'], ['Reactancia', n(low.impedance.im) + ' Ω'],
    ['Corriente', current(low)], ['Fase', phase(low)], ['Corte', cutoff(low)],
  ]
  if (focus === 'capacitor') return [
    ['Capacitancia', n(s.capacitance * 1e6, 5) + ' µF'], ['Reactancia', n(-high.impedance.im) + ' Ω'],
    ['Tensión entre placas', n(high.current * -high.impedance.im) + ' V RMS'],
    ['Corriente', current(high)], ['Fase', phase(high)], ['Corte', cutoff(high)],
  ]
  const b = focus === 'woofer' ? low : high
  return [
    ['Resistencia', n(s.resistance) + ' Ω'], ['Salida', n(b.output) + ' V RMS'],
    ['Potencia', n(b.power) + ' W'], ['Fase', phase(b)], ['λ en aire', n(acousticScale(s.frequency).meters, 4) + ' m'],
  ]
}
