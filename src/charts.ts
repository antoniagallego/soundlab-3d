import Chart from 'chart.js/auto'
import type { Plugin } from 'chart.js'
import { solve, TAU, type Reading, type Settings } from './physics'

const blue = '#53b8ff', orange = '#ff9b55', neutral = '#d0d8e6'
const canvas = (id: string) => document.getElementById(id) as HTMLCanvasElement
const percentage = (n: number) => n.toLocaleString('es-CO', { maximumFractionDigits: 1 })
Chart.defaults.color = '#aab7ca'
Chart.defaults.borderColor = '#293445'
Chart.defaults.font.family = 'system-ui, sans-serif'

export function createCharts() {
  let marks: { frequency: number; color: string; dash: number[] }[] = []
  const guides: Plugin<'line'> = {
    id: 'frequencies',
    beforeDatasetsDraw(chart) {
      const { ctx, chartArea: { left, right, top, bottom }, scales: { x } } = chart
      ctx.save()
      for (const mark of marks) {
        const px = x.getPixelForValue(mark.frequency)
        if (px < left || px > right) continue
        ctx.strokeStyle = mark.color
        ctx.setLineDash(mark.dash)
        ctx.beginPath()
        ctx.moveTo(px, top)
        ctx.lineTo(px, bottom)
        ctx.stroke()
      }
      ctx.restore()
    },
  }
  const common = { responsive: true, maintainAspectRatio: false, animation: false as const }
  const response = new Chart<'line', {x:number;y:number}[]>(canvas('response'), {
    type: 'line',
    plugins: [guides],
    data: { datasets: [
      { label: 'Graves', borderColor: blue, backgroundColor: blue, pointRadius: 0, data: [] },
      { label: 'Agudos', borderColor: orange, backgroundColor: orange, pointRadius: 0, data: [] },
      { label: 'Frecuencia seleccionada', borderColor: neutral, backgroundColor: neutral, pointRadius: 5, showLine: false, data: [] },
    ] },
    options: { ...common, interaction: { mode: 'nearest', intersect: false },
      scales: { x: { type: 'logarithmic', min: 20, max: 20000, title: { display: true, text: 'Frecuencia (Hz)' },
        afterBuildTicks: scale => { scale.ticks = [20, 100, 1000, 5000, 20000].map(value => ({ value })) },
        ticks: { minRotation: 0, maxRotation: 0, callback: value => Number(value) >= 1000 ? Number(value) / 1000 + ' k' : String(value) } },
        y: { min: 0, max: 100, ticks: { callback: v => v + ' %' }, title: { display: true, text: 'Amplitud relativa' } } },
      plugins: { tooltip: { callbacks: { label: c => c.dataset.label + ' · ' + percentage(c.parsed.y ?? 0) + ' %' } } } },
  })
  const signals = new Chart<'line', {x:number;y:number}[]>(canvas('signals'), {
    type: 'line',
    data: { datasets: ['Entrada', 'Graves', 'Agudos'].map((label, i) => ({
      label, borderColor: [neutral, blue, orange][i], backgroundColor: [neutral, blue, orange][i], pointRadius: 0, data: [],
    })) },
    options: { ...common, scales: {
      x: { type: 'linear', title: { display: true, text: 'Tiempo eléctrico (ms)' } },
      y: { title: { display: true, text: 'Voltaje instantáneo (V)' } },
    } },
  })
  let relative: number[] | undefined
  const distribution = new Chart(canvas('distribution'), {
    type: 'bar',
    data: { labels: ['Graves', 'Agudos'], datasets: [
      { label: 'Potencia promedio', data: [0, 0], backgroundColor: [blue, orange], borderRadius: 5, maxBarThickness: 50 },
    ] },
    options: { ...common, indexAxis: 'y', scales: { x: { beginAtZero: true, title: { display: true, text: 'Potencia (W)' } } },
      plugins: { legend: { display: false }, tooltip: { callbacks: {
        label: c => {
          const watts = (c.parsed.x ?? 0).toLocaleString('es-CO', { maximumSignificantDigits: 4 })
          return relative ? watts + ' W · ' + percentage(relative[c.dataIndex]) + ' % de referencia' : watts + ' W'
        },
      } } } },
  })
  let responseKey = ''
  return (s: Settings, r: Reading) => {
    const key = [s.inductance, s.capacitance, s.resistance].join('/')
    if (key !== responseKey) {
      const points = Array.from({ length: 100 }, (_, i) => 20 * 1000 ** (i / 99))
      const readings = points.map(frequency => solve({ ...s, frequency }))
      for (const [index, branch] of (['low', 'high'] as const).entries()) {
        response.data.datasets[index].data = points.map((x, i) => ({ x, y: 100 * readings[i][branch].gain }))
      }
      responseKey = key
    }
    response.data.datasets[2].data = [r.low, r.high].map(b => ({ x: s.frequency, y: 100 * b.gain }))
    marks = [{ frequency: r.low.cutoff, color: blue, dash: [6, 4] },
      { frequency: r.high.cutoff, color: orange, dash: [2, 8] },
      { frequency: s.frequency, color: neutral, dash: [1, 4] }]
    response.update()
    for (const [index, sample] of [r.inputAt, r.low.outputAt, r.high.outputAt].entries()) {
      signals.data.datasets[index].data = Array.from({ length: 129 }, (_, i) => ({
        x: (i / 64) * 1000 / s.frequency, y: sample(i / 64 * TAU),
      }))
    }
    signals.update()
    relative = r.vin > 0 ? [r.low, r.high].map(b => 100 * b.relativePower) : undefined
    distribution.data.datasets[0].data = [r.low.power, r.high.power]
    distribution.update()
  }
}

