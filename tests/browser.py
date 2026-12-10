"""Prueba de interacción con el servidor Vite en ejecución."""
import os
from pathlib import Path
from playwright.sync_api import sync_playwright, expect

url = os.environ.get("SOUNDLAB_URL", "http://localhost:5173/soundlab-3d/")
screenshots = Path(".verification/iteracion-2")
screenshots.mkdir(exist_ok=True)

with sync_playwright() as playwright:
    browser = playwright.chromium.launch(args=["--enable-webgl", "--enable-unsafe-swiftshader"])
    page = browser.new_page(viewport={"width": 1440, "height": 1000})
    page.set_default_timeout(30000)
    errors = []
    page.on("pageerror", lambda error: errors.append(error.stack or str(error)))
    page.on("console", lambda message: errors.append(message.text) if message.type == "error" else None)
    page.add_init_script("""{
      // Chromium usa WebGL por software en esta prueba. Limita el trabajo por segundo.
      window.requestAnimationFrame = callback => setTimeout(() => callback(performance.now()), 100);
      window.cancelAnimationFrame = id => clearTimeout(id);
      window.labAudioNodes = [];
      const create = AudioContext.prototype.createOscillator;
      AudioContext.prototype.createOscillator = function () {
        const oscillator = create.call(this);
        const stop = oscillator.stop.bind(oscillator);
        const info = { oscillator, stopped: false };
        oscillator.stop = (...args) => { info.stopped = true; return stop(...args); };
        window.labAudioNodes.push(info);
        return oscillator;
      };
    }""")
    page.goto(url)
    expect(page.locator("#viewport canvas")).to_be_visible()
    expect(page.locator("#low-gain")).to_have_text("70,71 %")
    expect(page.locator("#high-gain")).to_have_text("70,71 %")
    expect(page.locator('[data-component="source"]')).to_be_visible()
    page.screenshot(path=screenshots / "soundlab-escritorio.png", timeout=30000)
    print("Vista inicial y mediciones correctas.", flush=True)

    page.get_by_role("button", name="100 Hz").click()
    expect(page.locator("#frequency")).to_have_value("100")
    assert float(page.locator("#low-gain").inner_text().split()[0].replace(",", ".")) > 99
    page.get_by_role("button", name="10 kHz").click()
    expect(page.locator("#frequency")).to_have_value("10000")
    assert float(page.locator("#high-gain").inner_text().split()[0].replace(",", ".")) > 98
    page.locator("#slow").click()
    expect(page.locator("#slow")).to_have_attribute("aria-pressed", "true")
    expect(page.locator("#visual-hz")).to_have_text("0,27")
    page.locator("#pause").click()
    expect(page.locator("#pause")).to_have_text("Reanudar")
    expect(page.locator("#visual-hz")).to_have_text("0,00")
    expect(page.locator("#frequency")).to_have_value("10000")
    page.locator("#pause").click()
    expect(page.locator("#visual-hz")).to_have_text("0,27")
    page.locator("#slow").click()
    for field, value in {"frequency": "420", "voltage": "7", "resistance": "12",
                         "inductance": "2", "capacitance": "20"}.items():
        page.locator("#" + field).fill(value)
        page.locator("#" + field).press("Tab")
        expect(page.locator("#" + field)).to_have_value(value)
    page.locator("#frequency-slider").focus()
    page.keyboard.press("End")
    expect(page.locator("#frequency")).to_have_value("20000")
    for control in ["current", "magnetic", "electric", "waves"]:
        checkbox = page.locator("#" + control)
        checkbox.uncheck()
        checkbox.check()
    page.locator("#speed").focus()
    page.keyboard.press("Home")
    expect(page.locator("#speed-value")).to_have_text("0,1×")
    page.locator("#focus").select_option("capacitor")
    page.locator("#home").click()
    expect(page.locator("#focus")).to_have_value("all")
    if page.evaluate("document.fullscreenEnabled"):
        page.locator("#full").click()
        page.wait_for_function("document.fullscreenElement !== null")
        page.locator("#full").click()
        page.wait_for_function("document.fullscreenElement === null")
    print("Frecuencia, parámetros, cámara y capas verificados.", flush=True)

    page.get_by_text("Audio", exact=True).click()
    expect(page.locator("#sound")).not_to_be_checked()
    assert page.evaluate("window.labAudioNodes.length") == 0
    page.locator("#sound").check()
    page.wait_for_function("window.labAudioNodes.length === 1")
    for mode in ["low", "high", "both", "input"]:
        page.locator("#audio-mode").select_option(mode)
    page.locator("#volume").focus()
    page.keyboard.press("Home")
    expect(page.locator("#volume-value")).to_have_text("0 %")
    page.locator("#power").click()
    expect(page.locator("#total-power")).to_have_text("0,000 W")
    assert page.evaluate("window.labAudioNodes.every(node => node.stopped)")
    page.locator("#reset").click()
    expect(page.locator("#frequency")).to_have_value("2000")
    expect(page.locator("#sound")).not_to_be_checked()

    print("Audio y apagado verificados.", flush=True)
    expect(page.locator("#pause")).to_have_attribute("aria-pressed", "false")
    canvas = page.locator("#viewport canvas")
    source_tag = page.locator('[data-component="source"]')
    tag_box = source_tag.bounding_box()
    canvas_box = canvas.bounding_box()
    canvas.click(position={"x": tag_box["x"] + tag_box["width"] / 2 - canvas_box["x"],
                           "y": tag_box["y"] + tag_box["height"] - canvas_box["y"] + 24})
    expect(page.locator("#focus")).to_have_value("source")
    expect(page.locator("#inspection-title")).to_have_text("Generador de corriente alterna")
    expect(page.locator("#section-view")).to_be_hidden()
    page.wait_for_timeout(1800)
    page.locator(".scene-card").screenshot(path=screenshots / "generador.png", timeout=30000)
    page.locator("#inspection-back").click()
    expect(page.locator("#inspection")).to_be_hidden()
    for component, preset, amount in [
        ("coil", "100 Hz", "0,63662"), ("capacitor", "2 kHz", "3,536"),
        ("woofer", "2 kHz", "0,1715"), ("tweeter", "10 kHz", "0,0343"),
    ]:
        page.get_by_role("button", name=preset).click()
        page.locator(f'[data-component="{component}"]').click()
        expect(page.locator("#focus")).to_have_value(component)
        expect(page.locator("#inspection-values")).to_contain_text(amount)
        page.locator("#section-view").click()
        expect(page.locator("#section-view")).to_have_attribute("aria-pressed", "true")
        page.wait_for_timeout(2000)
        page.locator(".scene-card").screenshot(path=screenshots / f"{component}.png", timeout=30000)
        page.locator("#inspection-back").click()
        expect(page.locator("#inspection")).to_be_hidden()
    print("Selección directa, lecturas y vistas interiores verificadas.", flush=True)
    page.locator("#demo").click()
    for index, focus in enumerate(["source", "all", "coil", "all", "capacitor", "tweeter"], 1):
        expect(page.locator("#tour")).to_contain_text(f"{index} / 6")
        expect(page.locator("#focus")).to_have_value(focus)
        page.locator('[data-tour="next"]').click()
    expect(page.locator("#tour")).to_be_hidden()

    page.set_viewport_size({"width": 390, "height": 844})
    page.locator("#home").click()
    page.evaluate("window.scrollTo({top: 0, behavior: 'instant'})")
    page.evaluate("new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))")
    assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
    expect(page.locator(".formula-group")).to_have_count(6)
    expect(page.locator(".equations math")).to_have_count(15)
    page.screenshot(path=screenshots / "soundlab-movil.png", full_page=True, timeout=30000)
    assert not errors, errors
    print("Recorrido y vista móvil verificados.", flush=True)
    browser.close()

