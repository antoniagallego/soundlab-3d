"""Comprueba los datos de Chart.js en la compilación de producción."""

import cmath
import math
import os

from playwright.sync_api import expect, sync_playwright

from audit_physics import BASE, FREQUENCIES, predicted

CASES = (
    BASE,
    BASE | {"resistance": 16},
    BASE | {"inductance": .003},
    BASE | {"capacitance": 22e-6},
    BASE | {"voltage": 12},
    BASE | {"resistance": 12, "inductance": .0007, "capacitance": 33e-6, "voltage": 7},
    BASE | {"voltage": 0},
)


def near(actual, expected):
    assert math.isclose(actual, expected, rel_tol=2e-9, abs_tol=2e-9), (actual, expected)


with sync_playwright() as playwright:
    chromium = playwright.chromium.launch(args=["--enable-webgl", "--enable-unsafe-swiftshader"])
    page = chromium.new_page(viewport={"width": 1280, "height": 900}, device_scale_factor=.7)
    page.add_init_script("""
        requestAnimationFrame = callback => setTimeout(() => callback(performance.now()), 120)
        cancelAnimationFrame = id => clearTimeout(id)
    """)
    errors = []
    page.on("pageerror", lambda error: errors.append(error.stack or str(error)))
    page.on("console", lambda message: errors.append(message.text) if message.type == "error" else None)
    page.goto(os.getenv("SOUNDLAB_URL", "http://127.0.0.1:4173/soundlab-3d/"))
    expect(page.locator("#viewport canvas")).to_be_visible()
    page.evaluate("""async () => {
        const entry = performance.getEntriesByType('resource').find(e => e.name.includes('/assets/charts-'))
        const module = await import(entry.name)
        const Chart = Object.values(module).find(value => typeof value?.getChart === 'function')
        window.auditCharts = () => {
            const response = Chart.getChart('response')
            const signals = Chart.getChart('signals')
            const power = Chart.getChart('distribution')
            const raw = power.data.datasets[0].data
            const tooltip = power.options.plugins.tooltip.callbacks.label
            return {
                response: response.data.datasets.map(set => set.data),
                scale: response.scales.x.type,
                signals: signals.data.datasets.map(set => set.data),
                power: raw,
                powerLabels: raw.map((x, dataIndex) => tooltip({parsed: {x}, dataIndex})),
            }
        }
    }""")
    def check(config, frequency):
        page.locator("#frequency").fill(str(frequency))
        actual = page.evaluate("auditCharts()")
        case = config | {"frequency": frequency}
        vin = config["voltage"] if config["powered"] else 0
        branches = [predicted(case, key, vin) for key in ("low", "high")]
        assert actual["scale"] == "logarithmic"
        for i, key in enumerate(("low", "high")):
            *_, b = branches[i]
            marker = actual["response"][2][i]
            near(marker["x"], frequency)
            near(marker["y"], b["gain"] * 100)
            near(actual["power"][i], b["power"])
            expect(page.locator(f"#{key}-reading")).to_contain_text("Hz")
            for point in actual["response"][i]:
                curve_case = case | {"frequency": point["x"]}
                near(point["y"], predicted(curve_case, key, vin)[-1]["gain"] * 100)
        for phase_index in (0, 13, 16, 32, 57, 64, 99, 128):
            a = math.tau * phase_index / 64
            phasors = (vin, branches[0][1], branches[1][1])
            for i, phasor in enumerate(phasors):
                point = actual["signals"][i][phase_index]
                near(point["x"], 1000 * phase_index / (64 * frequency))
                near(point["y"], (math.sqrt(2) * cmath.exp(1j * a) * phasor).imag)
        if not vin:
            assert actual["powerLabels"] == ["0 W", "0 W"]
        if config == BASE and frequency == 20:
            assert actual["powerLabels"][1].startswith("0,000312")

    for config in CASES:
        for field, val in {
            "voltage": config["voltage"], "resistance": config["resistance"],
            "inductance": config["inductance"] * 1000, "capacitance": config["capacitance"] * 1e6,
        }.items():
            page.locator("#" + field).fill(str(val))
        for frequency in FREQUENCIES if config == BASE else (20, 2000, 20000):
            check(config, frequency)
    page.locator("#reset").click()
    page.locator("#power").click()
    check(BASE | {"powered": False}, 2000)
    expect(page.locator("#total-power")).to_have_text("0,000 W")
    page.locator("#power").click()
    page.locator("#focus").select_option("capacitor")
    expect(page.locator("#inspection-values")).to_contain_text("3,536 V RMS")
    assert not errors, errors
    chromium.close()
print("26 estados de interfaz y sus gráficas coinciden con el oráculo.")
