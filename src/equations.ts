export const equations = `
  <article class="card academic wide" aria-labelledby="equations-title">
    <h3 id="equations-title">Ecuaciones y unidades</h3>
    <div class="equations">
      <section class="formula-group">
        <h4>Frecuencia angular y reactancias</h4>
        <div class="formula">
          <h5>Frecuencia angular</h5>
          <math display="block" aria-label="ω = 2πf"><mi>ω</mi><mo>=</mo><mn>2</mn><mi>π</mi><mi>f</mi></math>
          <p>Convierte los ciclos por segundo en radianes por segundo.</p>
          <details><summary>Variables y unidades</summary>
            <ul>
              <li>ω · Frecuencia angular (rad/s)</li>
              <li>f · Frecuencia de la fuente (Hz)</li>
              <li>π · Constante adimensional</li>
            </ul>
          </details>
        </div>
        <div class="formula">
          <h5>Reactancia inductiva</h5>
          <math display="block" aria-label="X_L = ωL"><msub><mi>X</mi><mtext>L</mtext></msub><mo>=</mo><mi>ω</mi><mi>L</mi></math>
          <p>Cuantifica la oposición de la bobina a la corriente alterna. Aumenta con la frecuencia.</p>
          <details><summary>Variables y unidades</summary>
            <ul>
              <li><var>X<sub>L</sub></var> · Reactancia inductiva (Ω)</li>
              <li>ω · Frecuencia angular (rad/s)</li>
              <li>L · Inductancia (H)</li>
            </ul>
          </details>
        </div>
        <div class="formula">
          <h5>Reactancia capacitiva</h5>
          <math display="block" aria-label="X_C = 1/(ωC)"><msub><mi>X</mi><mtext>C</mtext></msub><mo>=</mo><mfrac><mn>1</mn><mrow><mi>ω</mi><mi>C</mi></mrow></mfrac></math>
          <p>Calcula la magnitud de la reactancia del capacitor. Disminuye al aumentar la frecuencia.</p>
          <details><summary>Variables y unidades</summary>
            <ul>
              <li><var>X<sub>C</sub></var> · Magnitud de la reactancia capacitiva (Ω)</li>
              <li>ω · Frecuencia angular (rad/s)</li>
              <li>C · Capacitancia (F)</li>
            </ul>
          </details>
        </div>
      </section>
      <section class="formula-group">
        <h4>Impedancias</h4>
        <div class="formula">
          <h5>Impedancia de la rama de graves</h5>
          <math display="block" aria-label="Z_L = R + jX_L"><msub><mi>Z</mi><mtext>L</mtext></msub><mo>=</mo><mi>R</mi><mo>+</mo><mi>j</mi><msub><mi>X</mi><mtext>L</mtext></msub></math>
          <p>Combina la resistencia del parlante y la reactancia de la bobina.</p>
          <details><summary>Variables y unidades</summary>
            <ul>
              <li><var>Z<sub>L</sub></var> · Impedancia compleja de graves (Ω)</li>
              <li>R · Resistencia del parlante (Ω)</li>
              <li><var>X<sub>L</sub></var> · Reactancia inductiva (Ω)</li>
              <li>j · Unidad imaginaria, con j² = −1 (adimensional)</li>
            </ul>
          </details>
        </div>
        <div class="formula">
          <h5>Impedancia de la rama de agudos</h5>
          <math display="block" aria-label="Z_C = R − jX_C"><msub><mi>Z</mi><mtext>C</mtext></msub><mo>=</mo><mi>R</mi><mo>−</mo><mi>j</mi><msub><mi>X</mi><mtext>C</mtext></msub></math>
          <p>Combina la resistencia del parlante y la contribución capacitiva, que tiene signo imaginario negativo.</p>
          <details><summary>Variables y unidades</summary>
            <ul>
              <li><var>Z<sub>C</sub></var> · Impedancia compleja de agudos (Ω)</li>
              <li>R · Resistencia del parlante (Ω)</li>
              <li><var>X<sub>C</sub></var> · Magnitud de la reactancia capacitiva (Ω)</li>
              <li>j · Unidad imaginaria, con j² = −1 (adimensional)</li>
            </ul>
          </details>
        </div>
        <div class="formula">
          <h5>Magnitud de la impedancia</h5>
          <math display="block" aria-label="|Z| = √(R² + X²)"><mrow><mo>|</mo><mi>Z</mi><mo>|</mo></mrow><mo>=</mo><msqrt><msup><mi>R</mi><mn>2</mn></msup><mo>+</mo><msup><mi>X</mi><mn>2</mn></msup></msqrt></math>
          <p>Mide la oposición total de la rama y permite obtener la corriente eficaz.</p>
          <details><summary>Variables y unidades</summary>
            <ul>
              <li>|Z| · Magnitud de la impedancia (Ω)</li>
              <li>R · Resistencia (Ω)</li>
              <li>X · Reactancia con signo: positiva en graves y negativa en agudos (Ω)</li>
            </ul>
          </details>
        </div>
      </section>
      <section class="formula-group">
        <h4>Función de transferencia, corriente eficaz y desfase</h4>
        <div class="formula">
          <h5>Función de transferencia</h5>
          <math display="block" aria-label="H = R/Z"><mi>H</mi><mo>=</mo><mfrac><mi>R</mi><mi>Z</mi></mfrac></math>
          <p>Relaciona el voltaje en el parlante con el voltaje de la fuente. Su magnitud da la proporción de amplitud y su ángulo da el desfase.</p>
          <details><summary>Variables y unidades</summary>
            <ul>
              <li>H · Cociente complejo de voltajes (adimensional)</li>
              <li>R · Resistencia del parlante (Ω)</li>
              <li>Z · Impedancia compleja de la rama (Ω)</li>
            </ul>
          </details>
        </div>
        <div class="formula">
          <h5>Corriente eficaz</h5>
          <math display="block" aria-label="I_RMS = V_RMS/|Z|"><msub><mi>I</mi><mtext>RMS</mtext></msub><mo>=</mo><mfrac><msub><mi>V</mi><mtext>RMS</mtext></msub><mrow><mo>|</mo><mi>Z</mi><mo>|</mo></mrow></mfrac></math>
          <p>Calcula el valor eficaz de la corriente que circula por la rama.</p>
          <details><summary>Variables y unidades</summary>
            <ul>
              <li><var>I<sub>RMS</sub></var> · Corriente eficaz de la rama (A)</li>
              <li><var>V<sub>RMS</sub></var> · Voltaje eficaz de la fuente (V)</li>
              <li>|Z| · Magnitud de la impedancia (Ω)</li>
            </ul>
          </details>
        </div>
        <div class="formula">
          <h5>Desfase de la salida</h5>
          <math display="block" aria-label="φ = −arg(Z)"><mi>φ</mi><mo>=</mo><mo>−</mo><mi>arg</mi><mo>(</mo><mi>Z</mi><mo>)</mo></math>
          <p>Indica cuánto se adelanta o se atrasa el voltaje en el parlante respecto a la fuente.</p>
          <details><summary>Variables y unidades</summary>
            <ul>
              <li>φ · Desfase de la salida respecto a la entrada (rad o °)</li>
              <li>Z · Impedancia compleja de la rama (Ω)</li>
              <li>arg(Z) · Ángulo de la impedancia (rad o °)</li>
            </ul>
          </details>
        </div>
      </section>
      <section class="formula-group">
        <h4>Voltaje instantáneo</h4>
        <div class="formula">
          <h5>Voltaje instantáneo en el parlante</h5>
          <math display="block" aria-label="v(t) = √2 V_RMS |H| sen(ωt + φ)"><mi>v</mi><mo>(</mo><mi>t</mi><mo>)</mo><mo>=</mo><msqrt><mn>2</mn></msqrt><msub><mi>V</mi><mtext>RMS</mtext></msub><mrow><mo>|</mo><mi>H</mi><mo>|</mo></mrow><mi>sen</mi><mo>(</mo><mi>ω</mi><mi>t</mi><mo>+</mo><mi>φ</mi><mo>)</mo></math>
          <p>Calcula el voltaje de salida en cada instante. El factor √2 convierte el voltaje eficaz de salida, <var>V<sub>RMS</sub></var> × |H|, en el voltaje máximo de la sinusoide.</p>
          <details><summary>Variables y unidades</summary>
            <ul>
              <li>v(t) · Voltaje instantáneo de salida (V)</li>
              <li><var>V<sub>RMS</sub></var> · Voltaje eficaz de la fuente (V)</li>
              <li>|H| · Magnitud de la transferencia (adimensional)</li>
              <li>ω · Frecuencia angular (rad/s)</li>
              <li>t · Tiempo (s)</li>
              <li>φ · Desfase (rad para esta expresión)</li>
            </ul>
          </details>
        </div>
      </section>
      <section class="formula-group">
        <h4>Potencia activa y relativa</h4>
        <div class="formula">
          <h5>Potencia activa del parlante</h5>
          <math display="block" aria-label="P = I_RMS² R"><mi>P</mi><mo>=</mo><msup><msub><mi>I</mi><mtext>RMS</mtext></msub><mn>2</mn></msup><mi>R</mi></math>
          <p>Calcula la potencia media disipada en la resistencia del parlante.</p>
          <details><summary>Variables y unidades</summary>
            <ul>
              <li>P · Potencia activa (W)</li>
              <li><var>I<sub>RMS</sub></var> · Corriente eficaz de la rama (A)</li>
              <li>R · Resistencia del parlante (Ω)</li>
            </ul>
          </details>
        </div>
        <div class="formula">
          <h5>Potencia de referencia</h5>
          <math display="block" aria-label="P_ref = V_RMS²/R"><msub><mi>P</mi><mtext>ref</mtext></msub><mo>=</mo><mfrac><msup><msub><mi>V</mi><mtext>RMS</mtext></msub><mn>2</mn></msup><mi>R</mi></mfrac></math>
          <p>Calcula la potencia que recibiría ese mismo parlante conectado directamente a la fuente.</p>
          <details><summary>Variables y unidades</summary>
            <ul>
              <li><var>P<sub>ref</sub></var> · Potencia de referencia de cada parlante (W)</li>
              <li><var>V<sub>RMS</sub></var> · Voltaje eficaz de la fuente (V)</li>
              <li>R · Resistencia del parlante (Ω)</li>
            </ul>
          </details>
        </div>
        <div class="formula">
          <h5>Potencia relativa</h5>
          <math display="block" aria-label="P_rel = P/P_ref = |H|²"><msub><mi>P</mi><mtext>rel</mtext></msub><mo>=</mo><mfrac><mi>P</mi><msub><mi>P</mi><mtext>ref</mtext></msub></mfrac><mo>=</mo><msup><mrow><mo>|</mo><mi>H</mi><mo>|</mo></mrow><mn>2</mn></msup></math>
          <p>Compara la potencia real con la referencia del mismo parlante cuando la fuente entrega un voltaje distinto de cero. Multiplica el cociente por 100 para expresarlo como porcentaje.</p>
          <details><summary>Variables y unidades</summary>
            <ul>
              <li><var>P<sub>rel</sub></var> · Potencia relativa (adimensional)</li>
              <li>P · Potencia activa del parlante (W)</li>
              <li><var>P<sub>ref</sub></var> · Potencia del parlante conectado directamente a la fuente (W)</li>
              <li>|H| · Magnitud de la transferencia (adimensional)</li>
            </ul>
          </details>
        </div>
      </section>
      <section class="formula-group">
        <h4>Frecuencias de corte</h4>
        <div class="formula">
          <h5>Frecuencia de corte de graves</h5>
          <math display="block" aria-label="f_L = R/(2πL)"><msub><mi>f</mi><mtext>L</mtext></msub><mo>=</mo><mfrac><mi>R</mi><mrow><mn>2</mn><mi>π</mi><mi>L</mi></mrow></mfrac></math>
          <p>Indica la frecuencia donde la amplitud cae al 70,71 % de la referencia directa y la potencia al 50 %.</p>
          <details><summary>Variables y unidades</summary>
            <ul>
              <li><var>f<sub>L</sub></var> · Frecuencia de corte de graves (Hz)</li>
              <li>R · Resistencia del parlante (Ω)</li>
              <li>L · Inductancia (H)</li>
              <li>π · Constante adimensional</li>
            </ul>
          </details>
        </div>
        <div class="formula">
          <h5>Frecuencia de corte de agudos</h5>
          <math display="block" aria-label="f_C = 1/(2πRC)"><msub><mi>f</mi><mtext>C</mtext></msub><mo>=</mo><mfrac><mn>1</mn><mrow><mn>2</mn><mi>π</mi><mi>R</mi><mi>C</mi></mrow></mfrac></math>
          <p>Indica la frecuencia donde la amplitud alcanza el 70,71 % de la referencia directa y la potencia el 50 %.</p>
          <details><summary>Variables y unidades</summary>
            <ul>
              <li><var>f<sub>C</sub></var> · Frecuencia de corte de agudos (Hz)</li>
              <li>R · Resistencia del parlante (Ω)</li>
              <li>C · Capacitancia (F)</li>
              <li>π · Constante adimensional</li>
            </ul>
          </details>
        </div>
      </section>
    </div>
  </article>
`
