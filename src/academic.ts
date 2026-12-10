import type { Reading, Settings } from './physics'
import { equations } from './equations'

const f = (x: number, digits = 3) => x.toLocaleString('es-CO', { maximumFractionDigits: digits })

export function mountAcademic(host: HTMLElement) {
  host.innerHTML = `
    <div class="section-head"><p class="eyebrow">GUÍA PARA LA SUSTENTACIÓN</p><h2>Fundamentos del filtro</h2></div>
    <div class="academic-grid">
    <article class="card academic"><h3>Objetivo</h3><p>Predecir cuánto voltaje y cuánta potencia recibe cada parlante al variar la frecuencia de una fuente alterna. Relacionar las mediciones con los campos y el movimiento de cada rama.</p><h3>Corriente alterna</h3><p>La fuente aplica una tensión sinusoidal y la corriente invierte su sentido cada medio ciclo. El valor eficaz o RMS permite calcular la potencia que produciría una corriente continua equivalente en una resistencia.</p></article>
    <article class="card academic"><h3>Bobina y capacitor</h3><p>El campo magnético de la bobina aumenta con la corriente e invierte su orientación junto con ella. A mayor frecuencia, la reactancia inductiva crece, la corriente disminuye y la rama funciona como pasa-bajas.</p><p>En el capacitor, las cargas se acumulan en placas opuestas y el campo eléctrico cruza el dieléctrico. Las cargas libres permanecen en sus respectivos conductores. Al subir la frecuencia, la reactancia capacitiva disminuye y la rama funciona como pasa-altas.</p></article>
    <article class="card academic wide"><h3>Esquema eléctrico</h3>
    <svg viewBox="0 0 625 222" role="img" aria-label="Fuente alterna y dos ramas en paralelo con una resistencia en serie con una bobina y otra en serie con un capacitor">
      <g stroke="#aebbd0" fill="none" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M64 86 V48 H145 M64 134 V173 H552 V48 H510 M145 48 V137 H248 M510 48 V137 H461"/><circle cx="64" cy="110" r="24"/><path d="M48 110 q8 -14 16 0 t16 0"/></g>
      <g stroke="#53b8ff" fill="none" stroke-width="2.5" stroke-linejoin="round"><path d="M145 48 H218 q8 -21 16 0 q8 -21 16 0 q8 -21 16 0 q8 -21 16 0 H342 l8 -10 12 20 12 -20 12 20 12 -20 12 20 8 -10 H510"/></g>
      <g stroke="#ff9b55" fill="none" stroke-width="2.5" stroke-linejoin="round"><path d="M248 137 h-3 M248 123 v28 M259 123 v28 M259 137 H342 l8 -10 12 20 12 -20 12 20 12 -20 12 20 8 -10 H461"/></g>
      <g fill="#dae5f5" font-family="system-ui" font-size="14" text-anchor="middle"><text x="63" y="205">Fuente CA</text><text x="250" y="23">Bobina L</text><text x="380" y="23">Graves R</text><text x="248" y="112">Capacitor C</text><text x="380" y="112">Agudos R</text><text x="320" y="197">Retorno común</text><circle cx="145" cy="48" r="4"/><circle cx="510" cy="48" r="4"/></g>
    </svg><p>La fuente aplica el mismo voltaje a ambas ramas. En cada rama, el componente reactivo está en serie con el parlante. Las corrientes se suman en el retorno y en los terminales de la fuente.</p></article>
    ${equations}
    <article class="card academic"><h3>Interpretación y límites</h3><p id="interpretation"></p><p>Con una entrada distinta de cero, cada rama compara su potencia con V²/R. En su corte entrega el 70,71 % de amplitud y el 50 % de potencia relativa. Con cortes diferentes, las dos potencias relativas pueden sumar más o menos del 100 %.</p><p>La fuente y los componentes son ideales. La impedancia de cada parlante se aproxima por R. Para un ajuste dado, el desplazamiento dibujado es proporcional al voltaje instantáneo. El comportamiento mecánico, la respuesta acústica y la presión sonora reales requieren parámetros del parlante y del recinto.</p><p>Las flechas siguen el sentido de la corriente convencional. Los campos ilustran la dirección y la evolución temporal. En el capacitor, los signos siguen la carga de placa Q = CV y las flechas verdes siguen la tensión entre placas. La rapidez aparente y la separación de los frentes sonoros usan escalas didácticas. La longitud física mostrada en la inspección se calcula mediante λ = c/f, con c ≈ 343 m/s en aire cerca de 20 °C.</p></article>
    <article class="card academic wide"><h3>Sustituciones para la configuración actual</h3><p id="substitution"></p><div class="table-wrap"><table><thead><tr><th>Rama</th><th>Impedancia</th><th>Corriente RMS</th><th>Salida RMS</th><th>Fase</th><th>Potencia</th><th>Corte</th></tr></thead><tbody id="academic-readings"></tbody></table></div></article></div>`
  return (s: Settings, r: Reading) => {
    host.querySelector('#substitution')!.textContent =
      `Xₗ = 2π × ${f(s.frequency)} Hz × ${f(s.inductance * 1e3, 6)} mH = ${f(r.low.impedance.im)} Ω. X꜀ = 1/(2π × ${f(s.frequency)} Hz × ${f(s.capacitance * 1e6, 6)} µF) = ${f(-r.high.impedance.im)} Ω. Se aplica I RMS = ${f(r.vin)} V / |Z| y P = I RMS² × ${f(s.resistance)} Ω.`
    host.querySelector('#academic-readings')!.innerHTML = [r.low, r.high].map((b, i) => `<tr><th scope="row">${i ? 'Agudos' : 'Graves'}</th><td>${f(s.resistance)} ${i ? '−' : '+'} j${f(Math.abs(b.impedance.im))} Ω</td><td>${f(b.current)} A</td><td>${f(b.output)} V</td><td>${f(b.phase * 180 / Math.PI, 1)}°</td><td>${f(b.power)} W</td><td>${f(b.cutoff, 2)} Hz</td></tr>`).join('')
    host.querySelector('#interpretation')!.textContent = r.vin === 0 ? 'La entrada es de 0 V. La corriente y la potencia de ambas ramas son cero.' : Math.abs(r.low.output - r.high.output) < 1e-6
      ? 'Con estos ajustes ambos parlantes reciben el mismo voltaje eficaz.'
      : `A ${f(s.frequency)} Hz, la rama de ${r.low.output > r.high.output ? 'graves' : 'agudos'} recibe mayor voltaje y potencia.`
  }
}

