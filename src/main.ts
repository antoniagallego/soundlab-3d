import './style.css'
import './scene.css'
import { initial, solve, type Settings } from './physics'
import { advancePhase, visualRate } from './motion'
import { components, inspectionValues } from './inspection'
import { LabAudio, type AudioMode } from './audio'
import { createCharts } from './charts'
import { mountAcademic } from './academic'
import { buildStage, type Focus, type Visibility } from './stage'

const get = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T
const input = (id: string) => get<HTMLInputElement>(id)
const select = (id: string) => get<HTMLSelectElement>(id)
const number = (n: number, digits = 2) => n.toLocaleString('es-CO', { maximumFractionDigits: digits, minimumFractionDigits: digits })
function write(id: string, text: string) { get(id).textContent = text }
const host = get('viewport')
let stage: ReturnType<typeof buildStage> | undefined
try {
  stage = buildStage(host, setFocus)
} catch (error) {
  const message = document.createElement('p')
  message.className = 'webgl-error'
  message.textContent = 'La escena 3D necesita WebGL 2. Las mediciones, gráficas y controles eléctricos siguen disponibles.'
  host.append(message)
  get<HTMLButtonElement>('home').disabled = select('focus').disabled = true
  console.warn('Escena 3D no disponible.', error)
}
const updateCharts = createCharts()
const updateAcademic = mountAcademic(get('fundamentos'))
const audio = new LabAudio()
let settings: Settings = { ...initial }
let reading = solve(settings)
let speed = matchMedia('(prefers-reduced-motion: reduce)').matches ? .2 : 1
const initialSpeed = speed
let paused = false
let slow = false
let focused: Focus = 'all'
let section = false
let show: Visibility = { current: true, magnetic: true, electric: true, waves: true }
const presetButtons = [...document.querySelectorAll<HTMLButtonElement>('[data-hz]')]
const sliders = {
  frequency: 1, voltage: 1, resistance: 1, inductance: 1e-3, capacitance: 1e-6,
} as const

function setFocus(focus: Focus) {
  if (focused !== focus) section = false
  focused = focus
  select('focus').value = focus
  stage?.focus(focus)
  updateInspection()
}
function updateInspection() {
  get('inspection').hidden = focused === 'all'
  if (focused === 'all') return
  const component = components[focused]
  write('inspection-title', component.title)
  write('inspection-info', component.info)
  const values = inspectionValues(focused, settings, reading).map(([label, value]) => {
    const row = document.createElement('div')
    const title = document.createElement('dt')
    const data = document.createElement('dd')
    title.textContent = label
    data.textContent = value
    row.append(title, data)
    return row
  })
  get('inspection-values').replaceChildren(...values)
  const toggle = get<HTMLButtonElement>('section-view')
  toggle.hidden = !component.section || !stage
  toggle.setAttribute('aria-pressed', String(section))
  toggle.textContent = section ? 'Cerrar interior' : 'Ver interior'
}
get('section-view').addEventListener('click', () => {
  section = !section
  stage?.setSection(section)
  updateInspection()
})
get('inspection-back').addEventListener('click', () => { setFocus('all'); select('focus').focus() })
function audioUpdate() {
  audio.update(input('sound').checked, select('audio-mode').value as AudioMode,
    input('volume').valueAsNumber, settings, reading)
}
function rate() {
  return visualRate(settings.frequency, speed * (slow ? .25 : 1))
}
function renderMeasurements() {
  reading = solve(settings)
  const power = get('power')
  power.setAttribute('aria-pressed', String(settings.powered))
  power.textContent = settings.powered ? 'Encendido' : 'Apagado'
  input('frequency-slider').valueAsNumber = Math.log(settings.frequency / 20) / Math.log(1000)
  for (const button of presetButtons) button.setAttribute('aria-current', String(Number(button.dataset.hz) === settings.frequency))
  for (const key of ['low', 'high'] as const) {
    const b = reading[key]
    write(key + '-gain', reading.vin ? number(b.gain * 100) + ' %' : '—')
    write('scene-' + key, (key === 'low' ? 'Graves ' : 'Agudos ') + (reading.vin ? number(b.gain * 100, 1) + ' %' : '—'))
    write(key + '-reading', `${number(b.output)} V RMS · ${number(b.current, 3)} A · corte ${number(b.cutoff, 1)} Hz`)
  }
  write('total-power', number(reading.low.power + reading.high.power, 3) + ' W')
  write('scene-power', number(reading.low.power + reading.high.power, 3) + ' W')
  write('power-reading', reading.vin ? `Graves ${number(reading.low.relativePower * 100)} % · Agudos ${number(reading.high.relativePower * 100)} % de referencia` : 'Salida sin alimentación')
  updateSpeed()
  updateInspection()
  updateCharts(settings, reading)
  updateAcademic(settings, reading)
  audioUpdate()
}
function frequency(value: number) {
  settings.frequency = value
  input('frequency').valueAsNumber = value
  renderMeasurements()
}
for (const [name, factor] of Object.entries(sliders) as [keyof typeof sliders, number][]) {
  const field = input(name)
  field.addEventListener('input', () => {
    const value = field.valueAsNumber
    if (Number.isFinite(value) && value >= Number(field.min) && value <= Number(field.max)
      && (name !== 'frequency' || Number.isInteger(value))) {
      settings[name] = value * factor
      renderMeasurements()
    }
  })
  field.addEventListener('change', () => {
    const value = field.valueAsNumber
    if (Number.isFinite(value)) {
      const clamped = Math.max(Number(field.min), Math.min(Number(field.max), value))
      settings[name] = (name === 'frequency' ? Math.round(clamped) : clamped) * factor
    }
    field.valueAsNumber = Number((settings[name] / factor).toPrecision(12))
    renderMeasurements()
  })
}
input('frequency-slider').addEventListener('input', () => frequency(Math.round(20 * 1000 ** input('frequency-slider').valueAsNumber)))
for (const button of presetButtons) button.addEventListener('click', () => frequency(Number(button.dataset.hz)))
get('power').addEventListener('click', () => {
  settings.powered = !settings.powered
  renderMeasurements()
})
function updateSpeed() {
  speed = input('speed').valueAsNumber
  write('speed-value', number(speed, 1) + '×')
  write('visual-hz', number(paused || !settings.powered ? 0 : rate()))
  get('pause').setAttribute('aria-pressed', String(paused))
  get('slow').setAttribute('aria-pressed', String(slow))
  write('pause', paused ? 'Reanudar' : 'Pausar')
}
input('speed').addEventListener('input', updateSpeed)
get('pause').addEventListener('click', () => { paused = !paused; updateSpeed() })
get('slow').addEventListener('click', () => { slow = !slow; updateSpeed() })
for (const key of Object.keys(show) as (keyof Visibility)[]) {
  input(key).addEventListener('change', () => { show[key] = input(key).checked })
}
input('sound').addEventListener('change', async () => {
  if (!input('sound').checked) { audioUpdate(); return }
  try {
    await audio.enable()
    audioUpdate()
  } catch {
    input('sound').checked = false
    write('audio-status', 'El navegador no pudo iniciar el audio. Comprueba el dispositivo de salida.')
  }
})
input('volume').addEventListener('input', () => {
  write('volume-value', Math.round(input('volume').valueAsNumber * 100) + ' %')
  audioUpdate()
})
select('audio-mode').addEventListener('change', audioUpdate)
select('focus').addEventListener('change', () => setFocus(select('focus').value as Focus))
get('home').addEventListener('click', () => setFocus('all'))
const fullscreen = get<HTMLButtonElement>('full')
const sceneCard = host.closest('section')!
fullscreen.disabled = !document.fullscreenEnabled
fullscreen.addEventListener('click', async () => {
  try {
    if (document.fullscreenElement) await document.exitFullscreen()
    else await sceneCard.requestFullscreen()
  } catch {
    fullscreen.title = 'El navegador rechazó la pantalla completa'
  }
})
document.addEventListener('fullscreenchange', () => {
  fullscreen.setAttribute('aria-label', document.fullscreenElement ? 'Salir de pantalla completa' : 'Pantalla completa')
})
const steps: { title: string; text: string; focus: Focus; hz: number }[] = [
  { title: 'Generador de corriente alterna', text: 'La pantalla muestra la frecuencia y el voltaje eficaz. El generador invierte periódicamente la polaridad en los dos terminales.', focus: 'source', hz: 2000 },
  { title: 'Dos ramas en paralelo', text: 'Sigue el cable azul desde la fuente hasta la bobina y el parlante de graves. El naranja conecta el capacitor con el tweeter. Ambas ramas cierran el circuito en el retorno común.', focus: 'all', hz: 2000 },
  { title: 'Frecuencias bajas', text: 'A 100 Hz, la baja reactancia inductiva permite una corriente grande en la rama de graves. Observa cómo se invierte el campo de la bobina.', focus: 'coil', hz: 100 },
  { title: 'Frecuencia de corte', text: 'Con los valores iniciales y a 2 kHz, cada parlante recibe el 70,71 % de la amplitud y el 50 % de su potencia de referencia.', focus: 'all', hz: 2000 },
  { title: 'Frecuencias altas', text: 'A 10 kHz, la reactancia capacitiva es baja y el tweeter recibe mayor voltaje. Observa la polaridad alternante de las placas.', focus: 'capacitor', hz: 10000 },
  { title: 'De la escena a las ecuaciones', text: 'Compara la fase de cada rama en las señales, la potencia y las sustituciones del modelo. Las gráficas muestran el tiempo eléctrico.', focus: 'tweeter', hz: 10000 },
]
let step = 0
const tour = get('tour')
function demoStep() {
  const current = steps[step]
  tour.hidden = false
  setFocus(current.focus)
  frequency(current.hz)
  tour.innerHTML = `<strong>${step + 1} / ${steps.length} · ${current.title}</strong><p>${current.text}</p>
    <button data-tour="prev" ${step === 0 ? 'disabled' : ''}>Anterior</button><button data-tour="next">${step === steps.length - 1 ? 'Finalizar' : 'Siguiente'}</button><button data-tour="close">Cerrar</button>`
  tour.querySelector<HTMLButtonElement>('[data-tour="next"]')?.focus({ preventScroll: true })
}
get('demo').addEventListener('click', () => {
  settings = { ...initial }
  syncFields()
  step = 0
  host.scrollIntoView({ block: 'nearest' })
  demoStep()
})
tour.addEventListener('click', event => {
  const action = (event.target as HTMLElement).dataset.tour
  if (!action) return
  if (action === 'close' || (action === 'next' && step === steps.length - 1)) {
    tour.hidden = true
    get('demo').focus({ preventScroll: true })
    return
  }
  step += action === 'next' ? 1 : -1
  demoStep()
})
function syncFields() {
  for (const key of Object.keys(sliders) as (keyof typeof sliders)[]) {
    input(key).valueAsNumber = Number((settings[key] / sliders[key]).toPrecision(7))
  }
}
function reset() {
  settings = { ...initial }
  paused = slow = section = false
  stage?.setSection(false)
  show = { current: true, magnetic: true, electric: true, waves: true }
  for (const key of Object.keys(show) as (keyof Visibility)[]) input(key).checked = show[key]
  input('sound').checked = false
  input('volume').value = '0.1'
  select('audio-mode').value = 'input'
  input('speed').valueAsNumber = initialSpeed
  tour.hidden = true
  write('volume-value', '10 %')
  write('audio-status', 'La reproducción depende de los altavoces del dispositivo. Ambas salidas se mezclan en mono.')
  updateSpeed()
  syncFields()
  setFocus('all')
  renderMeasurements()
}
get('reset').addEventListener('click', reset)
reset()
let previous = 0
let angle = 0
let visible = true
new IntersectionObserver(([entry]) => { visible = entry.isIntersecting }).observe(host)
function frame(time: number) {
  if (previous && time - previous < 1000 / 45) {
    requestAnimationFrame(frame)
    return
  }
  const elapsed = previous ? Math.min(.1, (time - previous) / 1000) : 0
  previous = time
  angle = advancePhase(angle, elapsed, rate(), settings.powered && !paused)
  if (visible) stage?.render(angle, settings, reading, show)
  requestAnimationFrame(frame)
}
if (stage) requestAnimationFrame(frame)

