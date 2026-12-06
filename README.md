# SoundLab 3D

Laboratorio interactivo de frecuencias para Electricidad y Magnetismo de la Universidad Autónoma de Manizales. Docente Sebastian Mendoza. El simulador permite observar cómo un divisor pasivo separa la respuesta de graves y agudos al cambiar la frecuencia de una fuente sinusoidal.

## Qué puedes explorar

- Circuito 3D con rotación, zoom, selección de componentes e inspecciones interiores.
- Animaciones de corriente, campo magnético, campo eléctrico y ondas acústicas con pausa y cámara lenta.
- Gráficas de transferencia, señal instantánea y potencia, con mediciones y cortes que se actualizan al modificar el circuito.
- Audio de la fuente y de ambas ramas, recorrido guiado y ecuaciones académicas en MathML.

La aplicación usa TypeScript, Three.js, Chart.js, Web Audio y Vite. La versión de producción se ejecuta como sitio estático y lleva sus recursos incluidos.

## Ejecución local

Se necesita Node.js 24 y npm. Instala las dependencias y abre la URL que muestra Vite.

```sh
npm ci
npm run dev
```

En Windows puedes usar `npm.cmd` si PowerShell deshabilita los scripts. La ruta de desarrollo y de vista previa es `/soundlab-3d/`.

```sh
npm test
npm run build
npm run typecheck
npm run preview
```

Las pruebas del modelo funcionan con Node.js 24 incluso antes de instalar las dependencias. La prueba de navegador usa Playwright para Python y Chromium. Con Vite en ejecución, usa estos comandos. Puedes ajustar la URL con `SOUNDLAB_URL`.

```sh
python -m pip install playwright
python -m playwright install chromium
python tests/browser.py
```

La prueba guarda la vista general, la vista móvil y las cinco inspecciones en `.verification/iteracion-2/`. Con el mismo servidor activo, `python tests/record_demo.py` guarda una demostración en formato WebM.

## Inspección y animaciones

Haz clic sobre el modelo o su etiqueta para acercarte y ver las mediciones relacionadas. Las vistas interiores descubren el soporte de la bobina, las placas del capacitor y partes de la estructura de los parlantes. El control **Volver al circuito** recupera el encuadre general.

**Pausar** congela la fase que se dibuja en pantalla. **Cámara lenta** usa un cuarto de la velocidad didáctica seleccionada. Ambos conservan la frecuencia que usa el modelo eléctrico y el audio. Las fórmulas usan MathML nativo y funcionan sin cargar bibliotecas externas.

Las flechas luminosas de corriente siguen los conductores en azul (graves), naranja (agudos) y blanco (tramos comunes). El sentido y el brillo responden a la corriente instantánea. En el retorno común se usa la suma instantánea de las dos ramas.

## Publicación en GitHub Pages

El repositorio público es [antoniagallego/soundlab-3d](https://github.com/antoniagallego/soundlab-3d). Vite usa la base `/soundlab-3d/` y la URL prevista es `https://antoniagallego.github.io/soundlab-3d/`.

### Activar el despliegue automático

1. En [Settings → Pages](https://github.com/antoniagallego/soundlab-3d/settings/pages), selecciona **GitHub Actions** como fuente en **Build and deployment**.
2. Abre **Actions → Publicar SoundLab 3D**. Si el envío inicial ocurrió antes de activar Pages, usa **Run workflow**, selecciona `main` y confirma.
3. Al finalizar **Desplegar en GitHub Pages**, abre la URL indicada en ese trabajo o en **Settings → Pages**.

El [workflow](.github/workflows/pages.yml) se ejecuta con Node.js 24.13.0 en cada envío a `main`. Instala las versiones fijadas en `package-lock.json` con `npm ci`, ejecuta las pruebas y la comprobación de TypeScript, compila y entrega solo `dist/` a GitHub Pages. El trabajo de despliegue usa los permisos de GitHub Actions y OIDC, sin secretos adicionales. [Guía de publicación con GitHub Actions](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site#publishing-with-a-custom-github-actions-workflow)

## Modelo y visualización

Cada rama conecta un parlante resistivo en serie con un elemento reactivo. La rama de graves usa una bobina con `Z = R + jωL` y la de agudos un capacitor con `Z = R − j/(ωC)`. La transferencia en ambos casos es `H = R/Z` y cada potencia se calcula como `P = I_RMS² R`. Con los parámetros iniciales, las dos ramas tienen un corte en 2 kHz y cada salida alcanza el 70,71 % de la amplitud de entrada.

- `src/physics.ts` contiene el modelo RL/RC. Las ramas son paralelas y usan dos resistencias iguales. Los valores iniciales de L y C se obtienen a partir de un corte de 2 kHz.
- `src/stage.ts` construye la mesa y el instrumental, integra OrbitControls y representa corriente convencional, campo eléctrico, campo magnético y propagación acústica.
- `src/charts.ts` muestra transferencia, formas de onda y potencia. Los cortes fuera del rango de 20 Hz a 20 kHz aparecen en las mediciones numéricas.
- `src/audio.ts` sintetiza una onda con los coeficientes complejos del modelo. La comparación se escucha en mono a bajo volumen inicial.
- `src/academic.ts` presenta el esquema, las ecuaciones y los resultados sustituidos para los ajustes activos.

La escena requiere WebGL 2. Las escalas de tiempo y desplazamiento son didácticas. El espaciado de los frentes se comprime en escala logarítmica y la inspección muestra la longitud de onda física calculada a 343 m/s. A una frecuencia seleccionada, ambas ramas emiten el mismo tono y tienen igual longitud de onda en el mismo medio. Al reducir la frecuencia aparecen frentes más separados. El voltaje controla la intensidad visual de cada rama. El modelo eléctrico aproxima cada parlante mediante una resistencia y el movimiento ilustrado de la membrana no predice su respuesta mecánica real.

## Verificación en este entorno

Las pruebas automatizadas cubren el modelo eléctrico, el movimiento y brillo de las flechas de corriente, el reloj didáctico y la longitud de onda. La prueba en Chromium verifica los controles, el apagado del audio, las inspecciones, las vistas interiores, la demostración y el diseño móvil. Las capturas de inspección están en `.verification/iteracion-2/`.

`python tests/audit_physics.py` compara el modelo con un cálculo independiente por fasores y guarda las diferencias en `.verification/auditoria-final/comparaciones.csv`. Con la compilación de producción servida por `npm run preview`, `python tests/audit_browser.py` compara los datos de las gráficas con el mismo cálculo.

La instalación de dependencias y la compilación se comprobaron desde PowerShell con una caché temporal. El workflow instala en un entorno nuevo a partir del lockfile.
