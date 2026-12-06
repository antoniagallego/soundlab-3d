"""Compara el modelo TypeScript con un oráculo fasorial en Python."""

import cmath
import csv
import json
import math
import subprocess
from pathlib import Path

FREQUENCIES = (20, 100, 1000, 2000, 4000, 10000, 20000)
R0 = 8
W0 = math.tau * 2000
BASE = dict(voltage=5, resistance=R0, inductance=R0 / W0,
            capacitance=1 / (W0 * R0), powered=True)
CONFIGURATIONS = {
    "inicial": {},
    "resistencia": {"resistance": 16},
    "inductancia": {"inductance": .003},
    "capacitancia": {"capacitance": 22e-6},
    "voltaje": {"voltage": 12},
    "cortes separados y solapados": {"resistance": 12, "inductance": .0007, "capacitance": 33e-6, "voltage": 7},
    "voltaje cero": {"voltage": 0},
    "apagado": {"powered": False},
}
ANGLES = [0, .3, 1.57, 2.8, 3.14159, 4.7, 6, 7.3]
JS = """
import fs from 'node:fs';
import { initial, solve } from './src/physics.ts';
const { requests, angles } = JSON.parse(fs.readFileSync(0, 'utf8'));
const at = (branch, angle) => [branch.currentAt(angle), branch.outputAt(angle), branch.reactiveAt(angle)];
const records = requests.map(settings => {
  const r = solve(settings);
  return { ...r, samples: angles.map(a => [r.inputAt(a), r.currentAt(a), ...at(r.low, a), ...at(r.high, a)]) };
});
console.log(JSON.stringify({ initial, records }));
"""


def impedance(s, name, frequency):
    jw = 1j * math.tau * frequency
    z_reactive = jw * s["inductance"] if name == "low" else 1 / (jw * s["capacitance"])
    return s["resistance"] + z_reactive, z_reactive


def cutoff(s, name):
    lower, upper = .0001, 1e9
    for _ in range(100):
        middle = math.sqrt(lower * upper)
        z, _ = impedance(s, name, middle)
        if (abs(s["resistance"] / z) > math.sqrt(.5)) == (name == "low"):
            lower = middle
        else:
            upper = middle
    return math.sqrt(lower * upper)


def predicted(s, name, source):
    z, reactive = impedance(s, name, s["frequency"])
    conductance = 1 / z
    i = source * conductance
    out = i * s["resistance"]
    h = conductance * s["resistance"]
    return i, out, i * reactive, {
        "impedance.re": z.real, "impedance.im": z.imag, "impedance.magnitude": abs(z),
        "transfer.re": h.real, "transfer.im": h.imag, "gain": abs(h), "phase": cmath.phase(h),
        "current": abs(i), "output": abs(out), "power": (out * i.conjugate()).real,
        "relativePower": abs(h) ** 2, "cutoff": cutoff(s, name),
    }


def run():
    entries = [(name, BASE | changes | {"frequency": frequency})
               for name, changes in CONFIGURATIONS.items() for frequency in FREQUENCIES]
    result = json.loads(subprocess.run(
        ["node", "--input-type=module", "-e", JS],
        input=json.dumps({"requests": [s for _, s in entries], "angles": ANGLES}),
        check=True, capture_output=True, text=True, encoding="utf-8",
    ).stdout)
    comparisons = []

    def check(config, frequency, branch, field, expected, actual):
        difference = abs(actual - expected)
        comparisons.append((config, frequency, branch, field, expected, actual, difference))
        assert math.isclose(expected, actual, rel_tol=2e-12, abs_tol=2e-12), comparisons[-1]

    for key, value in BASE.items():
        check("configuración inicial", 2000, "fuente", key, value, result["initial"][key])
    check("configuración inicial", 2000, "fuente", "frequency", 2000, result["initial"]["frequency"])
    for (config, s), actual in zip(entries, result["records"], strict=True):
        freq = s["frequency"]
        source = s["voltage"] if s["powered"] else 0
        branches = {key: predicted(s, key, source) for key in ("low", "high")}
        total = sum(branch[0] for branch in branches.values())
        check(config, freq, "fuente", "vin", source, actual["vin"])
        check(config, freq, "fuente", "totalCurrent", abs(total), actual["totalCurrent"])
        for name, (_, _, _, values) in branches.items():
            for field, value in values.items():
                parent, _, child = field.partition(".")
                check(config, freq, name, field, value, actual[name][parent][child] if child else actual[name][parent])
        labels = ["vEntrada", "iComún", "iGraves", "vGraves", "vBobina", "iAgudos", "vAgudos", "vCapacitor"]
        for a, samples in zip(ANGLES, actual["samples"], strict=True):
            phasors = [source, total, *branches["low"][:3], *branches["high"][:3]]
            rotation = math.sqrt(2) * cmath.exp(1j * a)
            for field, phasor, measured in zip(labels, phasors, samples, strict=True):
                check(config, freq, f"ángulo {a} rad", field, (phasor * rotation).imag, measured)

    output = Path(".verification/auditoria-final")
    output.mkdir(parents=True, exist_ok=True)
    with (output / "comparaciones.csv").open("w", newline="", encoding="utf-8-sig") as file:
        writer = csv.writer(file)
        writer.writerow(["configuración", "frecuencia_Hz", "rama_o_ángulo", "magnitud", "esperado", "obtenido", "error_absoluto"])
        writer.writerows(comparisons)
    print(f"{len(entries)} casos, {len(comparisons)} comparaciones aprobadas.")
    maximum = max(comparisons, key=lambda item: item[-1])
    print(f"Diferencia absoluta máxima: {maximum[-1]:.3e} ({maximum[3]}).")
    for frequency in FREQUENCIES:
        r = result["records"][FREQUENCIES.index(frequency)]
        print(f"{frequency:5}: " + " | ".join(
            f"{b['output']:.6f} V RMS, {b['power']:.6f} W, {math.degrees(b['phase']):.6f}°"
            for b in (r["low"], r["high"])))
    for i, name in enumerate(CONFIGURATIONS):
        r = result["records"][i * len(FREQUENCIES) + 3]
        print(f"{name}: cortes {r['low']['cutoff']:.6f}/{r['high']['cutoff']:.6f} Hz, "
              f"suma relativa {100 * (r['low']['relativePower'] + r['high']['relativePower']):.6f} %")


if __name__ == "__main__":
    run()
