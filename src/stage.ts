import * as T from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'
import { TAU, type Reading, type Settings } from './physics'
import { acousticScale, currentArrows, type CircuitPath } from './motion'
import { components } from './inspection'

type Point = [number, number, number]
const v = (p: Point) => new T.Vector3(...p)
const metal = (color: number, roughness = .32, metalness = .72) => new T.MeshStandardMaterial({ color, roughness, metalness })
const black = metal(0x1c2430, .72, .22)
const steel = metal(0x838b91)
const copper = metal(0xca6b36, .26, .85)
copper.transparent = true
copper.opacity = .86
copper.depthWrite = false
const brass = metal(0xbe9a55)
const rubber = metal(0x10141a, .89, .02)
const blue = 0x42baff
const orange = 0xff8b46

function mesh(parent: T.Object3D, geometry: T.BufferGeometry, material: T.Material, point: Point) {
  const object = new T.Mesh(geometry, material)
  object.position.set(...point)
  object.castShadow = object.receiveShadow = true
  parent.add(object)
  return object
}
function box(parent: T.Object3D, size: Point, material: T.Material, point: Point) {
  return mesh(parent, new T.BoxGeometry(...size), material, point)
}
function cylinder(parent: T.Object3D, top: number, bottom: number, height: number, material: T.Material, point: Point) {
  return mesh(parent, new T.CylinderGeometry(top, bottom, height, 40), material, point)
}
function torus(parent: T.Object3D, radius: number, tube: number, material: T.Material, point: Point) {
  const ring = mesh(parent, new T.TorusGeometry(radius, tube, 10, 56), material, point)
  ring.rotation.x = -Math.PI / 2
  return ring
}
function curve(points: Point[]) {
  return new T.CatmullRomCurve3(points.map(v), false, 'centripetal')
}
function tube(parent: T.Object3D, path: T.Curve<T.Vector3>, material: T.Material, radius: number, segments: number) {
  return mesh(parent, new T.TubeGeometry(path, segments, radius, 7, false), material, [0, 0, 0])
}
function torx(parent: T.Object3D, x: number, y: number, z: number) {
  cylinder(parent, .07, .07, .027, steel, [x, y, z])
  box(parent, [.088, .004, .018], rubber, [x, y + .016, z])
  box(parent, [.018, .004, .088], rubber, [x, y + .017, z])
}
function brushedMetal() {
  const pixels = new Uint8Array(128 * 128 * 4)
  let seed = 65
  for (let y = 0; y < 128; y++) {
    seed = (1664525 * seed + 1013904223) >>> 0
    const grain = 128 + (seed % 84)
    for (let x = 0; x < 128; x++) {
      const k = (y * 128 + x) * 4
      pixels.set([grain, grain, grain, 255], k)
    }
  }
  const texture = new T.DataTexture(pixels, 128, 128)
  texture.wrapS = texture.wrapT = T.RepeatWrapping
  texture.magFilter = T.LinearFilter
  texture.minFilter = T.LinearMipmapLinearFilter
  texture.generateMipmaps = true
  texture.repeat.set(1, 3)
  texture.needsUpdate = true
  return texture
}
function textSurface(parent: T.Object3D, width: number, height: number, p: Point, rotation = 0) {
  const canvas = document.createElement('canvas')
  canvas.width = 512
  canvas.height = Math.round(512 * height / width)
  const ctx = canvas.getContext('2d')!
  const texture = new T.CanvasTexture(canvas)
  texture.colorSpace = T.SRGBColorSpace
  const plate = mesh(parent, new T.PlaneGeometry(width, height), new T.MeshBasicMaterial({ map: texture, alphaTest: .5 }), p)
  plate.castShadow = false
  plate.rotation.x = rotation
  return (draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void) => {
    draw(ctx, canvas.width, canvas.height)
    texture.needsUpdate = true
  }
}
function label(parent: T.Object3D, p: Point, name: string, color = '#e4edf7', width = 2.0) {
  textSurface(parent, width, .32, p, -Math.PI / 2)((ctx, w, h) => {
    ctx.fillStyle = '#141c26'; ctx.fillRect(0, 0, w, h)
    ctx.fillStyle = color; ctx.font = 'bold 36px monospace'
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(name, w / 2, h / 2)
  })
}
function post(parent: T.Object3D, p: Point, color: number) {
  cylinder(parent, .135, .145, .14, rubber, [p[0], p[1] - .11, p[2]])
  cylinder(parent, .11, .115, .12, metal(color, .48, .28), p)
  torus(parent, .107, .011, steel, [p[0], p[1] - .048, p[2]])
  torus(parent, .106, .009, brass, [p[0], p[1] + .048, p[2]])
  cylinder(parent, .052, .052, .025, brass, [p[0], p[1] + .064, p[2]])
  cylinder(parent, .024, .024, .006, rubber, [p[0], p[1] + .08, p[2]])
}
function speaker(root: T.Group, r: number, accent: number, tweeter: boolean) {
  const plinth = metal(0x303742, .47)
  box(root, [2.3 * r, .16, 2.34 * r], plinth, [0, .13, 0])
  cylinder(root, r * .54, r * .54, .26, black, [0, .36, 0])
  cylinder(root, r * .56, r * .56, .08, steel, [0, .49, 0])
  torus(root, r * .53, .034, steel, [0, .244, 0])
  const shield = mesh(root, new T.CylinderGeometry(r * .91, r * .6, .38, 56, 1, true, Math.PI * .42, Math.PI * 1.1),
    metal(0x25313c, .38, .68), [0, .659, 0])
  for (let i = 0; i < 8; i++) {
    const a = i * TAU / 8
    tube(root, curve([[r * .45 * Math.cos(a), .43, r * .45 * Math.sin(a)],
      [r * .78 * Math.cos(a), .59, r * .78 * Math.sin(a)],
      [r * .93 * Math.cos(a), .86, r * .93 * Math.sin(a)]]), steel, .05, 14)
    torx(root, r * Math.cos(a), .94, r * Math.sin(a))
  }
  torus(root, r * .99, .077, black, [0, .88, 0])
  torus(root, r * .93, .021, metal(accent, .34, .43), [0, .935, 0])
  for (const x of [-1, 1]) post(root, [x * r * .68, .27, -r * .99], x < 0 ? accent : 0x30343b)
  const moving = new T.Group()
  root.add(moving)
  const cone = tweeter ? [[0, .91], [.25, .9], [.47, .84], [.64, .78], [.82, .85]]
    : [[0, .75], [.11, .744], [.19, .725], [.25, .69], [.28, .64], [.39, .625], [.56, .66], [.75, .77], [.83, .84]]
  const membrane = new T.LatheGeometry(cone.map(([x, y]) => new T.Vector2(x * r, y)), 56)
  const rest = Float32Array.from(membrane.attributes.position.array)
  const diaphragm = metal(tweeter ? 0x858b93 : 0x323b47, .51, .37)
  diaphragm.side = T.DoubleSide
  mesh(moving, membrane, diaphragm, [0, 0, 0])
  torus(root, r * .86, .069, rubber, [0, .86, 0])
  label(root, [0, .02, r + .26], tweeter ? 'AGUDOS' : 'GRAVES', tweeter ? '#ffb078' : '#8bceff')
  const flex = Array.from({ length: membrane.attributes.position.count }, (_, i) =>
    Math.max(0, 1 - (Math.hypot(rest[3 * i], rest[3 * i + 2]) / (r * .83)) ** 2))
  function move(displacement: number) {
    const position = membrane.attributes.position
    for (let i = 0; i < position.count; i++) {
      position.setY(i, rest[3 * i + 1] + displacement * flex[i])
    }
    position.needsUpdate = true
    membrane.computeVertexNormals()
  }
  return { move, section: (open: boolean) => { shield.visible = !open } }
}

export type Visibility = { current: boolean; magnetic: boolean; electric: boolean; waves: boolean }
export type Focus = 'all' | 'source' | 'coil' | 'capacitor' | 'woofer' | 'tweeter'
export function buildStage(host: HTMLElement, onPick: (focus: Focus) => void) {
  const renderer = new T.WebGLRenderer({ antialias: true, alpha: false })
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5))
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = T.PCFShadowMap
  renderer.toneMapping = T.ACESFilmicToneMapping
  renderer.toneMappingExposure = 1.24
  host.prepend(renderer.domElement)
  const scene = new T.Scene()
  scene.background = new T.Color(0x101824)
  scene.fog = new T.FogExp2(0x101824, .035)
  const environment = new RoomEnvironment()
  const pmrem = new T.PMREMGenerator(renderer)
  scene.environment = pmrem.fromScene(environment, .08).texture
  scene.environmentIntensity = .82
  environment.dispose()
  pmrem.dispose()
  const camera = new T.PerspectiveCamera(37, 1, .1, 130)
  const controls = new OrbitControls(camera, renderer.domElement)
  controls.enableDamping = true
  controls.minDistance = 2.25
  controls.maxDistance = 34
  controls.maxPolarAngle = Math.PI * .495
  const brushed = brushedMetal()
  steel.roughnessMap = brushed
  const light = new T.DirectionalLight(0xffead5, 3.05)
  light.position.set(-6, 11, 6)
  light.castShadow = true
  Object.assign(light.shadow.camera, { left: -9, right: 9, top: 9, bottom: -9, far: 35 })
  light.shadow.mapSize.set(1536, 1536)
  light.shadow.radius = 3.5
  light.shadow.normalBias = .035
  light.shadow.autoUpdate = false
  light.shadow.needsUpdate = true
  scene.add(light, new T.HemisphereLight(0xc6ddff, 0x413935, 1.5))
  const rim = new T.DirectionalLight(0x91c4ff, 1.70)
  rim.position.set(6, 5, -6)
  const fill = new T.DirectionalLight(0xe5eeff, .64)
  fill.position.set(5, 3.5, 8)
  scene.add(rim, fill)
  box(scene, [11.8, .34, 7.9], metal(0x3b4652, .72, .42), [0, -.19, 0])
  box(scene, [12, .13, 8.02], steel, [0, -.40, 0])
  box(scene, [11.7, .44, 7.75], black, [0, -.65, 0])
  box(scene, [11.35, .045, 7.32], metal(0x2a3037, .93, .06), [0, .002, -.09])
  box(scene, [10.52, .12, .25], steel, [0, -.69, 3.84])
  for (const x of [-5.17, 5.17]) for (const z of [-3.25, 3.25]) {
    box(scene, [.35, 2.5, .35], black, [x, -1.9, z])
    box(scene, [.54, .11, .54], rubber, [x, -3.16, z])
    torx(scene, x, 0, z)
  }
  box(scene, [90, .1, 90], metal(0x202d3c, .89, .17), [0, -3.24, 0])
  const grid = new T.GridHelper(48, 48, 0x3a4b62, 0x334252)
  grid.position.y = -3.185
  scene.add(grid)
  const benchGrid = new T.GridHelper(7, 14, 0x414b58, 0x3c4652)
  benchGrid.scale.x = 1.62
  benchGrid.position.y = .026
  scene.add(benchGrid)

  const source = new T.Group()
  source.position.set(-3.3, 0, -.1)
  scene.add(source)
  box(source, [2.78, 1.62, 1.72], black, [0, .87, 0])
  const face = metal(0x596473, .52)
  face.roughnessMap = brushed
  box(source, [2.63, 1.44, .075], face, [0, .88, .89])
  for (const x of [-1.47, 1.47]) {
    box(source, [.15, 1.7, 1.85], rubber, [x, .87, 0])
    for (let i = 0; i < 8; i++) box(source, [.22, .025, .075], rubber, [x * .69, 1.69, -.6 + i * .16])
  }
  const screen = textSurface(source, 1.56, .63, [-.4, 1.12, .936])
  box(source, [1.68, .73, .05], rubber, [-.4, 1.12, .903])
  for (const x of [-1.21, 1.21]) for (const y of [.27, 1.5]) {
    const screw = cylinder(source, .045, .045, .03, steel, [x, y, .941])
    screw.rotation.x = Math.PI / 2
    box(source, [.05, .009, .01], rubber, [x, y, .958])
  }
  for (const x of [.64, 1.06]) {
    const knob = cylinder(source, .15, .17, .16, rubber, [x, 1.12, .99])
    knob.rotation.x = Math.PI / 2
    for (let i = 0; i < 12; i++) {
      const a = i * TAU / 12
      const tooth = box(source, [.035, .053, .14], black, [x + .151 * Math.sin(a), 1.12 + .151 * Math.cos(a), .99])
      tooth.rotation.z = -a
    }
    box(source, [.026, .083, .008], steel, [x, 1.19, 1.075])
  }
  for (let i = 0; i < 5; i++) box(source, [.16, .12, .10], i === 0 ? metal(0x4a9d87) : rubber, [-1.03 + .37 * i, .52, .94])
  label(source, [0, .01, 1.56], 'GENERADOR CA', '#d4e6fa', 2.56)
  const out: Point = [-1.93, .35, -.65]
  const ret: Point = [-1.93, .35, .52]
  post(scene, out, 0xd65444)
  post(scene, ret, 0x344254)
  // Binding posts are mounted on the instrument's side extension.
  box(scene, [.44, .22, 1.62], black, [-1.89, .145, -.07])

  const coil = new T.Group()
  coil.position.set(.1, .56, -1.71)
  scene.add(coil)
  box(coil, [2.38, .16, 1.48], black, [0, -.45, 0])
  const flanges = new T.Group()
  coil.add(flanges)
  for (const x of [-.79, .79]) {
    const flange = torus(flanges, .46, .086, black, [x, 0, 0])
    flange.rotation.set(0, Math.PI / 2, 0)
    const shoulder = torus(flanges, .375, .028, brass, [x, 0, 0])
    shoulder.rotation.set(0, Math.PI / 2, 0)
  }
  const former = mesh(flanges, new T.CylinderGeometry(.37, .37, 1.64, 48, 1, true),
    new T.MeshStandardMaterial({ color: 0x373323, roughness: .87, side: T.DoubleSide }), [0, 0, 0])
  former.rotation.z = Math.PI / 2
  const windingPoints: Point[] = []
  for (let i = 0; i <= 448; i++) {
    const t = i / 448
    windingPoints.push([- .76 + 1.52 * t, .44 * Math.sin(t * TAU * 14), .44 * Math.cos(t * TAU * 14)])
  }
  const windingLocal = curve(windingPoints)
  tube(coil, windingLocal, copper, .040, 448)
  label(coil, [0, -.54, .95], 'BOBINA · L', '#ffc09b')

  const cap = new T.Group()
  cap.position.set(.1, .59, 1.64)
  scene.add(cap)
  box(cap, [2.25, .14, 1.43], black, [0, -.48, 0])
  const shell = mesh(cap, new T.CylinderGeometry(.54, .54, 1.54, 48, 1, true, Math.PI * .58, Math.PI * 1.26),
    new T.MeshStandardMaterial({ color: 0x87aece, metalness: .32, roughness: .32, transparent: true, opacity: .26, side: T.DoubleSide, depthWrite: false }), [0, 0, 0])
  shell.rotation.z = -Math.PI / 2
  for (const x of [-.74, .74]) {
    const collar = torus(cap, .513, .042, steel, [x, 0, 0])
    collar.rotation.set(0, Math.PI / 2, 0)
  }
  const jacket = textSurface(cap, 1.29, .245, [0, .485, .252], -Math.PI / 3.2)
  const drawJacket = (ctx: CanvasRenderingContext2D, w: number, h: number) => {
    ctx.fillStyle = '#243142'; ctx.fillRect(0, 0, w, h)
    ctx.fillStyle = '#e3edfb'; ctx.font = 'bold 33px monospace'; ctx.fillText('CAPACITOR CA · NP', 22, 42)
    ctx.font = '23px monospace'; ctx.fillText('DIELÉCTRICO DE PELÍCULA', 22, 75)
  }
  jacket(drawJacket)
  const plates = [metal(0xbac4cd), metal(0xbac4cd)]
  const exposedLead = brass.clone()
  exposedLead.transparent = true
  exposedLead.opacity = .8
  exposedLead.depthWrite = false
  for (const [i, x] of [-.39, .39].entries()) {
    const plate = cylinder(cap, .45, .45, .052, plates[i], [x, 0, 0])
    plate.rotation.z = Math.PI / 2
    const lead = cylinder(cap, .056, .056, .51, exposedLead, [x + Math.sign(x) * .27, 0, 0])
    lead.rotation.z = Math.PI / 2
  }
  const dielectric = cylinder(cap, .43, .43, .72,
    new T.MeshPhysicalMaterial({ color: 0x75a6cd, roughness: .34, transparent: true, opacity: .17, depthWrite: false }),
    [0, 0, 0])
  dielectric.rotation.z = Math.PI / 2
  label(cap, [0, -.57, .96], 'CAPACITOR · C', '#ffc597')

  const woofer = new T.Group()
  woofer.position.set(3.63, 0, -1.63)
  const tweeter = new T.Group()
  tweeter.position.set(3.63, 0, 1.63)
  scene.add(woofer, tweeter)
  const lowSpeaker = speaker(woofer, 1.13, blue, false)
  const highSpeaker = speaker(tweeter, .86, orange, true)

  // Rotationally symmetric solid arrow, with its tip along local +Y.
  const arrowGeometry = new T.LatheGeometry([
    [0, -.5], [.09, -.5], [.09, -.045], [.24, -.045], [0, .5],
  ].map(([radius, height]) => new T.Vector2(radius, height)), 12)
  const arrowMaterials = {
    low: new T.MeshBasicMaterial({ color: 0x76d2ff, transparent: true, depthWrite: false, toneMapped: false }),
    high: new T.MeshBasicMaterial({ color: 0xffab65, transparent: true, depthWrite: false, toneMapped: false }),
    total: new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, depthWrite: false, toneMapped: false }),
  }
  const tracks: {
    path: T.Curve<T.Vector3>; arrows: T.InstancedMesh; branch: CircuitPath
    size: number; lift: number; travel: number; margin: number
  }[] = []
  function track(path: T.Curve<T.Vector3>, branch: CircuitPath, jacket = true) {
    const color = branch === 'low' ? blue : branch === 'high' ? orange : 0xd0e3ff
    if (jacket) {
      tube(scene, path, new T.MeshStandardMaterial({ color, roughness: .62, metalness: .24, transparent: true, opacity: .24, depthWrite: false }), .074, 48)
      tube(scene, path, metal(new T.Color(color).multiplyScalar(.50).getHex(), .64, .28), .023, 48)
    }
    const length = path.getLength()
    const winding = !jacket && branch === 'low'
    const size = Math.min(winding ? .29 : .44, length * .48)
    const travel = Math.min(winding ? .29 : .55, length * .23)
    // Leave space for the arrow tip and its complete excursion at both ends.
    const margin = .52 * size / length + travel / length
    const span = length * Math.max(0, 1 - 2 * margin)
    const count = Math.min(winding ? 8 : 10, 1 + Math.floor(span / (winding ? 1.6 : .85)))
    const arrows = new T.InstancedMesh(arrowGeometry, arrowMaterials[branch], count)
    arrows.frustumCulled = false
    arrows.renderOrder = 3
    scene.add(arrows)
    tracks.push({ path, arrows, branch, size, travel: travel / length, margin, lift: winding ? .04 : .113 })
  }
  const nodeOut: Point = [-1.53, .18, -.56]
  const nodeRet: Point = [-1.48, .15, .68]
  const wire = (branch: 'low' | 'high' | 'total', ...points: Point[]) => track(curve(points), branch)
  wire('total', out, [-1.72, .24, -.62], nodeOut)
  wire('total', nodeRet, [-1.71, .21, .60], ret)
  wire('low', nodeOut, [-1.25, .18, -1.15], [-1.05, .34, -1.45], [-.66, .56, -1.27])
  track(curve(windingPoints.map(([x,y,z]) => [x + .1, y + .56, z - 1.71])), 'low', false)
  wire('low', [.86, .56, -1.27], [1.2, .18, -1.52], [1.61, .14, -2.94], [2.35, .17, -3.07], [2.86, .27, -2.75])
  wire('low', [4.40, .27, -2.75], [5.04, .14, -3.43], [2.3, .14, -3.53], [-.83, .14, -3.52], [-1.49, .14, -2.52], [-1.45, .14, .38], nodeRet)
  wire('high', nodeOut, [-1.21, .16, -.24], [-1.12, .17, 1.35], [-.80, .59, 1.64])
  track(curve([[-.80, .59, 1.64], [-.31, .59, 1.64]]), 'high', false)
  track(curve([[.51, .59, 1.64], [1.00, .59, 1.64]]), 'high', false)
  wire('high', [1, .59, 1.64], [1.28, .18, 1.57], [1.57, .14, .65], [2.44, .14, .55], [3.045, .27, .78])
  wire('high', [4.215, .27, .78], [5.28, .15, 1.05], [5.29, .15, 3.23], [2.8, .15, 3.52], [-1.6, .15, 3.45], [-1.73, .15, 1.58], nodeRet)
  for (const node of [nodeOut,nodeRet]) cylinder(scene,.084,.084,.083,brass,node)

  function fieldLine(parent: T.Group, points: Point[], color: number) {
    const material = new T.MeshBasicMaterial({ color, transparent: true, depthWrite: false, toneMapped: false })
    const trace = tube(parent, curve(points), material, .011, points.length)
    trace.castShadow = false
    const arrow = new T.ArrowHelper(new T.Vector3(1, 0, 0), new T.Vector3(), .24, color, .17, .13)
    parent.add(arrow)
    const middle = Math.floor(points.length / 2)
    const forward = v(points[middle + 1]).sub(v(points[middle])).normalize()
    const direction = new T.Vector3()
    arrow.position.copy(v(points[middle]))
    return (signed: number) => {
      const intensity = Math.abs(signed)
      material.opacity = Math.min(.86, intensity * .96)
      arrow.visible = intensity > .038
      arrow.setLength(.15 + .195 * Math.min(1, intensity), .14, .101)
      arrow.setDirection(direction.copy(forward).multiplyScalar(Math.sign(signed) || 1))
    }
  }
  const magnetic = new T.Group()
  coil.add(magnetic)
  const magneticUpdates = Array.from({ length: 8 }, (_, i) => {
    const inclination = -.12 + TAU * i / 8
    const points: Point[] = []
    for (let j = 0; j <= 64; j++) {
      const t = j * TAU / 64
      const radius = .12 + .83 * (1 + Math.cos(t)) / 2
      points.push([1.25 * Math.sin(t), radius * Math.cos(inclination), radius * Math.sin(inclination)])
    }
    return fieldLine(magnetic, points, 0xc1a0ff)
  })
  const electric = new T.Group()
  cap.add(electric)
  const electricUpdates = Array.from({ length: 7 }, (_, i) => {
    const a = i * TAU / 6
    const r = i === 6 ? 0 : .29
    return fieldLine(electric, [-.34, -.18, 0, .18, .34].map(x => [x, r * Math.cos(a), r * Math.sin(a)]), 0x6eebba)
  })

  function chargeGrid(x: number) {
    const material = new T.MeshBasicMaterial({ color: 0xffa35f, transparent: true, depthWrite: false, toneMapped: false })
    const group = new T.Group()
    const positive = new T.Group()
    for (let i = 0; i < 8; i++) {
      const a = i * TAU / 8
      const point: Point = [x, .375 * Math.cos(a), .375 * Math.sin(a)]
      box(group, [.018, .015, .076], material, point).castShadow = false
      box(positive, [.018, .076, .015], material, point).castShadow = false
    }
    group.add(positive)
    cap.add(group)
    return { material, group, positive }
  }
  const charges = [chargeGrid(-.354), chargeGrid(.354)]
  const waveGeometry = new T.SphereGeometry(1, 36, 14, 0, TAU, 0, Math.PI / 2)
  const waveRim = new T.TorusGeometry(.86, .010, 5, 54)
  function wavesAt(parent: T.Group, color: number) {
    return Array.from({ length: 8 }, () => {
      const material = new T.MeshBasicMaterial({ color, transparent: true, opacity: .1, depthWrite: false, side: T.DoubleSide, toneMapped: false })
      const wave = mesh(parent, waveGeometry, material, [0, .89, 0])
      wave.castShadow = wave.receiveShadow = false
      const rim = mesh(wave, waveRim, material.clone(), [0, .51, 0])
      rim.rotation.x = -Math.PI / 2
      rim.castShadow = rim.receiveShadow = false
      return { wave, rim }
    })
  }
  const lowWaves = wavesAt(woofer, blue), highWaves = wavesAt(tweeter, orange)
  const goals: Record<Focus, [Point, Point]> = {
    all: [[.03, -.06, 0], [1.23, 9.86, 12.98]],
    source: [[-3.2, .8, .15], [-2.32, 2.95, 4.45]],
    coil: [[.1, .64, -1.71], [1.92, 2.92, 1.2]],
    capacitor: [[.1, .59, 1.64], [1.20, 2.35, 4.99]],
    woofer: [[3.63, .55, -1.63], [5.00, 3.2, 1.6]],
    tweeter: [[3.63, .6, 1.63], [4.9, 2.75, 4.5]],
  }
  let destination: { target: T.Vector3; position: T.Vector3 } | undefined
  let activeFocus: Focus = 'all'
  const sectionViews = {
    coil: (open: boolean) => { flanges.visible = !open },
    capacitor: (open: boolean) => {
      shell.visible = !open
      jacket(open ? (ctx, w, h) => ctx.clearRect(0, 0, w, h) : drawJacket)
    },
    woofer: lowSpeaker.section,
    tweeter: highSpeaker.section,
  }
  const sectionGoals: Partial<Record<Focus, [Point, Point]>> = {
    coil: [[.1, .53, -1.71], [-2.36, 1.92, 1.1]],
    capacitor: [[.1, .57, 1.64], [1.34, 1.75, 4.43]],
    woofer: [[3.63, .50, -1.63], [6.55, 1.82, .72]],
    tweeter: [[3.63, .47, 1.63], [6.2, 1.68, 3.77]],
  }
  function setSection(open: boolean) {
    if (activeFocus !== 'all' && activeFocus !== 'source') sectionViews[activeFocus](open)
    light.shadow.needsUpdate = true
    const goal = open ? sectionGoals[activeFocus] : goals[activeFocus]
    if (goal && activeFocus !== 'all') destination = { target: v(goal[0]), position: v(goal[1]) }
  }
  function focus(key: Focus, immediate = false) {
    if (key !== activeFocus) setSection(false)
    activeFocus = key
    const [target, position] = goals[key].map(v)
    const aspect = host.clientWidth / Math.max(1, host.clientHeight)
    if (key === 'all' && aspect < 1.23) position.sub(target).multiplyScalar(1.23 / Math.max(.65, aspect)).add(target)
    if (immediate) {
      controls.target.copy(target)
      camera.position.copy(position)
      controls.update()
    } else destination = { target, position }
  }
  const rootByKey = { source, coil, capacitor: cap, woofer, tweeter }
  const bounds = {
    source: [[3.04, 1.69, 1.85], [0, .85, 0]],
    coil: [[2.38, 1.12, 1.24], [0, -.08, 0]],
    capacitor: [[2.02, 1.04, 1.12], [0, -.03, 0]],
    woofer: [[2.45, .97, 2.45], [0, .48, 0]],
    tweeter: [[1.97, .97, 1.97], [0, .48, 0]],
  } satisfies Record<keyof typeof rootByKey, [Point, Point]>
  const tagLayer = document.createElement('div')
  tagLayer.className = 'scene-tags'
  host.append(tagLayer)
  const pickMaterial = new T.MeshBasicMaterial()
  const items = (Object.keys(rootByKey) as (keyof typeof rootByKey)[]).map(key => {
    const root = rootByKey[key]
    const [size, center] = bounds[key]
    const hit = new T.Mesh(new T.BoxGeometry(...size), pickMaterial)
    hit.position.copy(root.position).add(v(center))
    hit.updateMatrixWorld()
    const tag = document.createElement('button')
    tag.className = 'scene-tag'
    tag.type = 'button'
    tag.dataset.component = key
    tag.textContent = components[key].label
    tag.setAttribute('aria-label', 'Inspeccionar ' + components[key].title.toLocaleLowerCase('es'))
    tag.addEventListener('click', () => onPick(key))
    tagLayer.append(tag)
    const anchor = root.position.clone()
    anchor.y += key === 'source' ? 1.75 : key === 'coil' || key === 'capacitor' ? .66 : 1.04
    return { key, hit, tag, anchor }
  })
  const ray = new T.Raycaster()
  const pointer = new T.Vector2()
  let down: { x: number; y: number; id: number } | undefined
  renderer.domElement.addEventListener('pointerdown', event => {
    down = event.button === 0 ? { x: event.clientX, y: event.clientY, id: event.pointerId } : undefined
  })
  renderer.domElement.addEventListener('pointercancel', () => { down = undefined })
  renderer.domElement.addEventListener('pointerup', event => {
    if (!down || down.id !== event.pointerId) return
    const travel = Math.hypot(down.x - event.clientX, down.y - event.clientY)
    down = undefined
    if (travel > 5) return
    const rect = renderer.domElement.getBoundingClientRect()
    pointer.set((event.clientX - rect.left) / rect.width * 2 - 1, 1 - (event.clientY - rect.top) / rect.height * 2)
    ray.setFromCamera(pointer, camera)
    const first = ray.intersectObjects(items.map(item => item.hit), false)[0]
    const item = items.find(item => item.hit === first?.object)
    if (item) onPick(item.key)
  })
  const projected = new T.Vector3()
  function layoutTags() {
    for (const { tag, anchor } of items) {
      projected.copy(anchor).project(camera)
      tag.hidden = activeFocus !== 'all' || projected.z < -1 || projected.z > 1
        || Math.abs(projected.x) > .87 || Math.abs(projected.y) > .88
      if (!tag.hidden) {
        tag.style.left = (50 + 50 * projected.x).toFixed(2) + '%'
        tag.style.top = (50 - 50 * projected.y).toFixed(2) + '%'
      }
    }
  }
  controls.addEventListener('start', () => { destination = undefined })
  let previousAspect = 0
  new ResizeObserver(() => {
    const width = Math.max(1, host.clientWidth), height = Math.max(1, host.clientHeight)
    const aspect = width / height
    camera.aspect = aspect
    camera.updateProjectionMatrix()
    renderer.setSize(width, height, false)
    if (Math.abs(aspect - previousAspect) > .26 && activeFocus === 'all') focus('all')
    previousAspect = aspect
    renderer.render(scene, camera)
  }).observe(host)
  focus('all', true)

  const transform = new T.Object3D()
  const forward = new T.Vector3(0, 1, 0)
  const tangent = new T.Vector3()
  function animateWave(waves: typeof lowWaves, phase: number, output: number, wavelength: number) {
    const fraction = ((phase / TAU) % 1 + 1) % 1
    waves.forEach(({ wave, rim }, i) => {
      const radius = (i + fraction) * wavelength
      wave.visible = output > 0 && radius < 3.05 && radius > .035
      wave.scale.setScalar(radius)
      const envelope = Math.min(1, radius / .28) * Math.max(0, 1 - radius / 3.05)
      wave.material.opacity = .13 * output * envelope
      rim.material.opacity = .70 * output * envelope
    })
  }
  let screenKey = ''
  function render(angle: number, s: Settings, reading: Reading, show: Visibility) {
    if (destination) {
      camera.position.lerp(destination.position, .14)
      controls.target.lerp(destination.target, .14)
      if (camera.position.distanceToSquared(destination.position) < .00002) destination = undefined
    }
    controls.update()
    camera.updateMatrixWorld()
    layoutTags()
    const nextKey = [s.frequency, s.voltage, s.powered].join('/')
    if (nextKey !== screenKey) {
      screenKey = nextKey
      screen((ctx, w, h) => {
        ctx.fillStyle = '#101e29'; ctx.fillRect(0, 0, w, h)
        ctx.fillStyle = '#61d6bb'; ctx.font = '26px monospace'; ctx.fillText('SALIDA SINUSOIDAL', 23, 42)
        ctx.fillStyle = '#c4f6eb'; ctx.font = 'bold 65px monospace'
        ctx.fillText(s.powered ? s.frequency.toLocaleString('es-CO') + ' Hz' : 'APAGADO', 23, 110)
        ctx.fillStyle = '#8bbcaf'; ctx.font = '28px monospace'; ctx.fillText((s.powered ? s.voltage : 0) + ' V RMS', 23, 161)
        ctx.beginPath(); ctx.strokeStyle = '#61d6bb'; ctx.lineWidth = 4
        for (let i = 0; i <= 104; i++) {
          const y = 160 - (reading.vin > 0 ? 16 * Math.sin(i * TAU / 52) : 0)
          if (i === 0) ctx.moveTo(375, y); else ctx.lineTo(375 + i, y)
        }
        ctx.stroke()
      })
    }
    const currentScale = .55 + .55 * Math.SQRT2 * Math.max(reading.totalCurrent, reading.low.current, reading.high.current)
    const live = reading.vin > 0
    const voltageScale = 5 + .36 * reading.vin
    if (show.current && live) {
      const low = currentArrows(reading, 'low', angle)
      const high = currentArrows(reading, 'high', angle)
      const total = currentArrows(reading, 'total', angle)
      const flow = { low, high, total }
      for (const branch of ['low', 'high', 'total'] as const) arrowMaterials[branch].opacity = flow[branch].brightness
      for (const { path, arrows, branch, size, lift, travel, margin } of tracks) {
        const { direction, shift, brightness } = flow[branch]
        arrows.visible = brightness > .003
        if (!arrows.visible) continue
        transform.scale.setScalar(size)
        for (let i = 0; i < arrows.count; i++) {
          const along = margin + (i + .5) / arrows.count * (1 - 2 * margin) + travel * shift
          path.getPointAt(along, transform.position)
          transform.position.y += lift
          path.getTangentAt(along, tangent)
          transform.quaternion.setFromUnitVectors(forward, tangent.multiplyScalar(direction))
          transform.updateMatrix()
          arrows.setMatrixAt(i, transform.matrix)
        }
        arrows.instanceMatrix.needsUpdate = true
      }
    } else {
      for (const { arrows } of tracks) arrows.visible = false
    }
    const b = reading.low.currentAt(angle) / currentScale
    magnetic.visible = show.magnetic && live
    if (magnetic.visible) magneticUpdates.forEach(update => update(b))
    const capacitorVoltage = reading.high.reactiveAt(angle)
    const e = capacitorVoltage / voltageScale
    const charge = s.capacitance * capacitorVoltage
    const chargeLevel = Math.abs(charge) / (30e-6 + .36 * Math.abs(charge))
    electric.visible = show.electric && live
    if (electric.visible) electricUpdates.forEach(update => update(e))
    charges.forEach(({ material, group, positive: positiveMark }, i) => {
      const positive = e * (i === 0 ? 1 : -1) > 0
      group.visible = electric.visible
      positiveMark.visible = positive
      material.color.setHex(positive ? 0xffb66e : 0x8acfff)
      material.opacity = Math.min(1, chargeLevel)
      plates[i].emissive.copy(material.color).multiplyScalar(electric.visible ? Math.min(1, chargeLevel) * .25 : 0)
    })
    lowSpeaker.move(.23 * reading.low.outputAt(angle) / voltageScale)
    highSpeaker.move(.14 * reading.high.outputAt(angle) / voltageScale)
    const wavelength = acousticScale(s.frequency).scene
    animateWave(lowWaves, angle + reading.low.phase, show.waves ? reading.low.output / voltageScale : 0, wavelength)
    animateWave(highWaves, angle + reading.high.phase, show.waves ? reading.high.output / voltageScale : 0, wavelength)
    renderer.render(scene, camera)
  }
  return { focus, render, setSection }
}

