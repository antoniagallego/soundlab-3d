"""Graba una demostración corta con Chromium y un servidor Vite activo."""
import os
from pathlib import Path
from playwright.sync_api import sync_playwright, expect

output = Path(".verification/iteracion-2")
output.mkdir(parents=True, exist_ok=True)
url = os.environ.get("SOUNDLAB_URL", "http://localhost:5173/soundlab-3d/")

with sync_playwright() as playwright:
    browser = playwright.chromium.launch(args=["--enable-webgl", "--enable-unsafe-swiftshader"])
    context = browser.new_context(
        viewport={"width": 1280, "height": 845},
        record_video_dir=output,
        record_video_size={"width": 1280, "height": 845},
    )
    page = context.new_page()
    video = page.video
    page.add_init_script("""
        window.requestAnimationFrame = callback => setTimeout(() => callback(performance.now()), 65);
        window.cancelAnimationFrame = id => clearTimeout(id);
    """)
    page.goto(url)
    expect(page.locator('[data-component="coil"]')).to_be_visible()
    page.locator(".workspace").evaluate("element => element.scrollIntoView({block: 'start', behavior: 'instant'})")
    page.get_by_role("button", name="100 Hz").click()
    page.wait_for_timeout(800)
    page.locator('[data-component="coil"]').click()
    page.wait_for_timeout(1300)
    page.locator("#inspection-back").click()
    page.get_by_role("button", name="10 kHz").click()
    page.locator('[data-component="capacitor"]').click()
    page.locator("#section-view").click()
    page.wait_for_timeout(1800)
    context.close()
    assert video is not None
    Path(video.path()).replace(output / "demostracion.webm")
    browser.close()
