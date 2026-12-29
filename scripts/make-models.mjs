// Builds the SAMPLE product models in code (real size in metres, Draco compressed) into public/models.
// Method from github.com/Motionsites-AI/claude-skill, 3d-website-builder: outlines turned on a lathe,
// bevelled boxes, tubes along curves, soft-square rings. Replace them with real models when you have them.
import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { mergeGeometries, mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { Document, NodeIO } from '@gltf-transform/core'
import { KHRDracoMeshCompression, KHRMaterialsClearcoat } from '@gltf-transform/extensions'
import { draco } from '@gltf-transform/functions'
import draco3d from 'draco3dgltf'

const { PI, sin, cos, abs, sign } = Math
const V = (x, y, z = 0) => new THREE.Vector3(x, y, z)
const box = (w, h, d, r = 0.004) => new RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 2.01, h / 2.01, d / 2.01))
const cyl = (r1, r2, h, n = 48) => new THREE.CylinderGeometry(r1, r2, h, n)
const lathe = (pts, n = 72) => new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), n)
const tube = (pts, r, n = 64, closed = false) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => V(...p)), closed, 'centripetal'), n, r, 12, closed)
const extrude = (shape, depth, bevel = 0.002) => new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 3, curveSegments: 32 }).translate(0, 0, -depth / 2)
const circle = (r, x = 0, y = 0) => new THREE.Path().absarc(x, y, r, 0, PI * 2, true)

/** A swept surface: point(u, v) for u along and v around. */
function sweep(nu, nv, point) {
  const pos = [], idx = []
  for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) pos.push(...point(i / nu, j / nv))
  for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const a = i * (nv + 1) + j, b = a + nv + 1; idx.push(a, b, a + 1, b, b + 1, a + 1) }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)).setIndex(idx)
  const m = mergeVertices(g, 1e-6); m.computeVertexNormals(); return m
}
/** Ring with a soft-square (superellipse) cross-section. */
const softRing = (R, a, b, from = 0, arc = PI * 2, n = 2.7) => sweep(Math.ceil(arc * 24), 40, (u, v) => {
  const t = -v * PI * 2, A = from + u * arc, p = 2 / n, x = R + a * sign(cos(t)) * abs(cos(t)) ** p
  return [cos(A) * x, sin(A) * x, b * sign(sin(t)) * abs(sin(t)) ** p]
})

const MAT = { // hex, metalness, roughness, clearcoat
  Orange: ['#f05f2b', 0, 0.38, 0.5], Red: ['#c4161c', 0, 0.32, 0.8], White: ['#eef1f2', 0, 0.4, 0.3], Steel: ['#cdd6dc', 0.72, 0.36, 0], Dark: ['#4b545d', 0, 0.42, 0.25],
  Reflect: ['#dfe6ea', 0.5, 0.25, 0], Rope: ['#d9c08c', 0, 0.85, 0], Cream: ['#e9dcc0', 0, 0.8, 0], Paper: ['#d9b979', 0, 0.85, 0], Brass: ['#c99a4e', 1, 0.3, 0],
  Sea: ['#4a5663', 0.15, 0.45, 0.3], Glow: ['#fff1cf', 0, 0.3, 0], Glass: ['#cfe3ee', 0.1, 0.08, 1], Fibre: ['#2f7a63', 0, 0.75, 0], Gauge: ['#3f9b56', 0, 0.4, 0], Webbing: ['#2b323a', 0, 0.8, 0], Hull: ['#dfe5e8', 0.05, 0.38, 0.6], Tray: ['#20262d', 0, 0.9, 0],
}

const io = new NodeIO().registerExtensions([KHRDracoMeshCompression, KHRMaterialsClearcoat])
  .registerDependencies({ 'draco3d.encoder': await draco3d.createEncoderModule(), 'draco3d.decoder': await draco3d.createDecoderModule() })

/** parts: { NodeName: [[material, geometry], ...] }. `body` is exported as the material "Body", the one the shop recolours. */
async function save(name, parts, body) {
  const doc = new Document(), buffer = doc.createBuffer(), scene = doc.createScene('Scene'), made = {}
  const coat = doc.createExtension(KHRMaterialsClearcoat)
  const material = (key) => made[key] ??= (() => {
    const [hex, metal, rough, cc] = MAT[key], c = new THREE.Color(hex)
    const m = doc.createMaterial(key === body ? 'Body' : key).setBaseColorFactor([c.r, c.g, c.b, 1]).setMetallicFactor(metal).setRoughnessFactor(rough).setDoubleSided(true)
    if (cc) m.setExtension('KHR_materials_clearcoat', coat.createClearcoat().setClearcoatFactor(cc).setClearcoatRoughnessFactor(0.2))
    if (key === 'Glow') m.setEmissiveFactor([1, 0.85, 0.55])
    return m
  })()
  for (const [node, list] of Object.entries(parts)) {
    const byMat = Map.groupBy(list, ([m]) => m), mesh = doc.createMesh(node)
    for (const [m, items] of byMat) {
      const geo = mergeVertices(mergeGeometries(items.map(([, g]) => { const c = g.index ? g.toNonIndexed() : g.clone(); for (const k of Object.keys(c.attributes)) if (!['position', 'normal'].includes(k)) c.deleteAttribute(k); return c })), 1e-5)
      const acc = (a) => doc.createAccessor().setType('VEC3').setArray(new Float32Array(a.array)).setBuffer(buffer)
      mesh.addPrimitive(doc.createPrimitive().setMaterial(material(m)).setAttribute('POSITION', acc(geo.attributes.position)).setAttribute('NORMAL', acc(geo.attributes.normal))
        .setIndices(doc.createAccessor().setType('SCALAR').setArray(new Uint32Array(geo.index.array)).setBuffer(buffer)))
    }
    scene.addChild(doc.createNode(node).setMesh(mesh))
  }
  await doc.transform(draco({ quantizePosition: 14 }))
  await io.write(`public/models/${name}.glb`, doc)
}

// ---- Lifebuoy, 750 mm
{
  const R = 0.295, a = 0.08, b = 0.054, bands = [0.25, 0.75, 1.25, 1.75].map((k) => k * PI)
  const parts = [['Orange', softRing(R, a, b)]]
  for (const c of bands) {
    parts.push(['Reflect', softRing(R, a + 0.0025, b + 0.0025, c - 0.15, 0.3)], ['Webbing', softRing(R, a + 0.0045, b + 0.0045, c - 0.035, 0.07)])
    const pts = Array.from({ length: 15 }, (_, i) => { const t = i / 14, A = c + t * PI / 2, r = R + a + 0.008 + 0.034 * sin(PI * t) ** 0.8; return [cos(A) * r, sin(A) * r, 0.012 * sin(PI * 2 * t)] })
    parts.push(['Cream', tube(pts, 0.0062, 70)])
  }
  await save('lifebuoy-safety-line', { Lifebuoy: parts.map(([m, g]) => [m, g.translate(0, R + a + 0.045, 0)]) }, 'Orange')
}

// ---- Life jacket
{
  const p = [], chest = (x) => 0.02 * cos(x * 7)
  for (const s of [-1, 1]) {
    for (let i = 0; i < 4; i++) p.push(['Orange', box(0.165, 0.112, 0.07, 0.028).translate(s * 0.098, 0.08 + i * 0.116, 0.085 + chest(0.1))])
    p.push(['Orange', box(0.1, 0.17, 0.066, 0.03).rotateZ(s * 0.16).translate(s * 0.118, 0.56, 0.062)])
    p.push(['Orange', new THREE.TorusGeometry(0.066, 0.03, 20, 32, PI).rotateY(-PI / 2).scale(1.55, 1, 1).translate(s * 0.115, 0.585, -0.004)])
    p.push(['Reflect', box(0.168, 0.034, 0.004, 0.002).translate(s * 0.098, 0.432, 0.136)])
    p.push(['Webbing', box(0.168, 0.026, 0.006, 0.002).translate(s * 0.098, 0.255, 0.137)], ['Webbing', box(0.168, 0.026, 0.006, 0.002).translate(s * 0.098, 0.12, 0.137)])
    p.push(['Webbing', box(0.006, 0.026, 0.19, 0.002).translate(s * 0.186, 0.255, 0.03)], ['Webbing', box(0.006, 0.026, 0.19, 0.002).translate(s * 0.186, 0.12, 0.03)])
  }
  for (let i = 0; i < 5; i++) p.push(['Orange', box(0.35, 0.112, 0.055, 0.024).translate(0, 0.08 + i * 0.116, -0.07)])
  for (const y of [0.255, 0.12]) p.push(['Dark', box(0.052, 0.038, 0.016, 0.005).translate(0, y, 0.142)])
  p.push(['Reflect', box(0.35, 0.034, 0.004, 0.002).translate(0, 0.48, -0.099)], ['Dark', cyl(0.007, 0.007, 0.045, 20).rotateZ(PI / 2).translate(0.12, 0.35, 0.146)], ['Cream', tube([[0.14, 0.35, 0.146], [0.165, 0.37, 0.142], [0.16, 0.43, 0.139]], 0.0016, 20)])
  await save('foam-life-jacket', { Jacket: p }, 'Orange')
}

// ---- Mooring rope coil: one laid rope, wound in layers
{
  const layers = 4, turns = 3.0, r = 0.02
  const path = (u) => { const t = u * layers, k = Math.min(Math.floor(t), layers - 1), f = t - k, f2 = k % 2 ? 1 - f : f, A = t * turns * PI * 2
    return V(cos(A) * (0.17 + f2 * (turns - 1) * r * 2.05), r + (k + Math.min(1, Math.max(0, (f - 0.93) / 0.07)) * (k < layers - 1 ? 1 : 0)) * r * 1.85, sin(A) * (0.17 + f2 * (turns - 1) * r * 2.05)) }
  const up = V(0, 1, 0), n = 1500, len = 2 * PI * 0.21 * layers * turns
  const g = sweep(n, 20, (u, v) => {
    const c = path(u), d = path(Math.min(1, u + 1e-4)).sub(path(Math.max(0, u - 1e-4))).normalize(), side = d.clone().cross(up).normalize(), nor = side.clone().cross(d), t = v * PI * 2
    const rr = r * (0.84 + 0.18 * abs(cos(1.5 * (t - (u * len / 0.17) * PI * 2 / 1)))); return c.addScaledVector(side, cos(t) * rr).addScaledVector(nor, sin(t) * rr).toArray()
  })
  const ring = (A) => new THREE.TorusGeometry(0.068, 0.0065, 12, 48).scale(1, 1.22, 1.6).translate(0.211, 0.078, 0).rotateY(A)
  await save('mooring-rope-8-strand', { Rope: [['Rope', g], ['Webbing', ring(0.6)], ['Webbing', ring(2.7)], ['Webbing', ring(4.8)]] })
}

// ---- Bow shackle, 22 mm
{
  const r = 0.011, pts = [[-0.021, 0.018], [-0.022, 0.045], [-0.037, 0.075], [-0.037, 0.106], [-0.021, 0.128], [0, 0.135], [0.021, 0.128], [0.037, 0.106], [0.037, 0.075], [0.022, 0.045], [0.021, 0.018]].map(([x, y]) => [x, y, 0])
  const eye = (x) => cyl(0.0195, 0.0195, 0.022, 48).rotateZ(PI / 2).translate(x, 0.0195, 0)
  await save('bow-shackle-screw-pin', { Bow: [['Steel', tube(pts, r, 120)], ['Steel', eye(-0.029)], ['Steel', eye(0.029)]], Pin: [['Orange', cyl(0.0115, 0.0115, 0.108, 40).rotateZ(PI / 2).translate(0.004, 0.0195, 0)], ['Orange', cyl(0.018, 0.018, 0.007, 40).rotateZ(PI / 2).translate(0.045, 0.0195, 0)], ['Orange', new THREE.TorusGeometry(0.0115, 0.0045, 16, 40).translate(0.066, 0.0195, 0)]] })
}

// ---- Fuel filter element
{
  const star = new THREE.Shape(), k = 38
  for (let i = 0; i <= k * 2; i++) { const A = i / k * PI, r = i % 2 ? 0.0335 : 0.043; star[i ? 'lineTo' : 'moveTo'](cos(A) * r, sin(A) * r) }
  const cap = [[0.016, 0], [0.044, 0], [0.047, 0.002], [0.047, 0.013], [0.044, 0.015], [0.016, 0.015]]
  await save('fuel-filter-element', { Filter: [['Paper', extrude(star, 0.152, 0).rotateX(PI / 2).translate(0, 0.09, 0)], ['Steel', lathe(cap)], ['Steel', lathe(cap).translate(0, 0.165, 0)], ['Dark', new THREE.TorusGeometry(0.02, 0.0045, 16, 48).rotateX(PI / 2).translate(0, 0.182, 0)], ['Steel', cyl(0.0437, 0.0437, 0.002).translate(0, 0.06, 0)], ['Steel', cyl(0.0437, 0.0437, 0.002).translate(0, 0.12, 0)]] })
}

// ---- Gasket sheet: a sheet with two gaskets cut from it
{
  const flange = (r1, r2, r3, n, d) => { const s = new THREE.Shape(); s.absarc(0, 0, r1, 0, PI * 2); s.holes.push(circle(r2)); for (let i = 0; i < n; i++) s.holes.push(circle(d, cos(i / n * PI * 2) * r3, sin(i / n * PI * 2) * r3)); return extrude(s, 0.004, 0.0006) }
  await save('gasket-sheet-non-asbestos', { Sheet: [['Fibre', box(0.42, 0.42, 0.006, 0.002).rotateX(-0.12).translate(0, 0.213, -0.03)]], Gaskets: [['Dark', flange(0.13, 0.075, 0.103, 8, 0.0095).rotateX(-0.12).translate(-0.055, 0.17, 0.002)], ['Paper', flange(0.075, 0.04, 0.058, 6, 0.006).rotateX(-0.12).translate(0.11, 0.095, 0.03)]] })
}

// ---- Deck lamp: LED flood light on a bracket
{
  const p = [['Sea', box(0.24, 0.19, 0.045, 0.014)], ['Glass', box(0.2, 0.15, 0.006, 0.003).translate(0, 0, 0.022)], ['Dark', box(0.215, 0.165, 0.004, 0.002).translate(0, 0, 0.0215)]]
  for (let i = 0; i < 6; i++) for (let j = 0; j < 4; j++) p.push(['Glow', box(0.021, 0.021, 0.005, 0.002).translate(-0.078 + i * 0.0312, -0.05 + j * 0.0333, 0.0245)])
  for (let i = 0; i < 11; i++) p.push(['Sea', box(0.005, 0.16, 0.032, 0.002).translate(-0.1 + i * 0.02, 0, -0.035)])
  const arm = [['Steel', box(0.006, 0.17, 0.034, 0.002).translate(-0.131, 0.085, 0)], ['Steel', box(0.006, 0.17, 0.034, 0.002).translate(0.131, 0.085, 0)], ['Steel', box(0.268, 0.006, 0.034, 0.002).translate(0, 0.003, 0)]]
  for (const s of [-1, 1]) arm.push(['Dark', cyl(0.014, 0.014, 0.012, 6).rotateZ(PI / 2).translate(s * 0.139, 0.15, 0)])
  await save('led-deck-floodlight', { Lamp: p.map(([m, g]) => [m, g.rotateX(-0.12).translate(0, 0.15, 0)]), Bracket: arm })
}

// ---- Fire extinguisher, 6 kg. Three nodes, so the home page can take it apart: Body, Head, Core.
{
  const pr = [[0, 0.016], [0.066, 0.016], [0.076, 0.022], [0.08, 0.034], [0.08, 0.335]]
  for (let i = 1; i <= 14; i++) { const a = i / 14 * PI / 2; pr.push([0.026 + 0.054 * cos(a), 0.335 + 0.06 * sin(a)]) }
  pr.push([0.026, 0.418], [0.0215, 0.418], [0.0215, 0.39])
  const wrap = (r, h, y, m) => [m, new THREE.CylinderGeometry(r, r, h, 64, 1, true, -1.25, 2.5).translate(0, y, 0)]
  const body = [['Red', lathe(pr, 96)], ['Dark', lathe([[0, 0], [0.079, 0], [0.083, 0.004], [0.083, 0.036], [0.08, 0.04]], 96)], ['Steel', new THREE.TorusGeometry(0.026, 0.0035, 12, 48).rotateX(PI / 2).translate(0, 0.416, 0)],
    wrap(0.0805, 0.135, 0.215, 'White'), wrap(0.0809, 0.03, 0.262, 'Sea'), wrap(0.0809, 0.012, 0.165, 'Orange')]
  for (let i = 0; i < 3; i++) body.push(['Sea', new THREE.CylinderGeometry(0.0809, 0.0809, 0.007, 32, 1, true, -0.85, i === 2 ? 0.9 : 1.6).translate(0, 0.226 - i * 0.017, 0)])
  const lever = (len, a, y) => box(len, 0.008, 0.027, 0.0035).translate(-len / 2 + 0.022, 0, 0).rotateZ(a).translate(0, y, 0)
  const head = [['Steel', cyl(0.025, 0.025, 0.018, 6).translate(0, 0.428, 0)], ['Brass', cyl(0.017, 0.02, 0.05, 40).translate(0, 0.455, 0)], ['Brass', box(0.044, 0.034, 0.036, 0.007).translate(0, 0.482, 0)],
    ['Steel', lever(0.15, -0.05, 0.503)], ['Red', lever(0.155, -0.3, 0.524)],
    ['Steel', cyl(0.0175, 0.0175, 0.014, 40).rotateX(PI / 2).translate(0, 0.482, 0.024)], ['White', cyl(0.0152, 0.0152, 0.002, 40).rotateX(PI / 2).translate(0, 0.482, 0.0318)],
    ['Gauge', new THREE.RingGeometry(0.0085, 0.0135, 32, 1, PI * 0.28, PI * 0.44).translate(0, 0.482, 0.0332)], ['Red', new THREE.RingGeometry(0.0085, 0.0135, 32, 1, PI * 0.78, PI * 0.35).translate(0, 0.482, 0.0332)], ['Dark', box(0.0013, 0.0115, 0.001, 0.0004).translate(0, 0.0045, 0).rotateZ(-0.1).translate(0, 0.482, 0.0338)],
    ['Steel', cyl(0.0016, 0.0016, 0.06, 12).rotateX(PI / 2).translate(-0.004, 0.514, 0.012)], ['Steel', new THREE.TorusGeometry(0.013, 0.0017, 12, 40).translate(-0.004, 0.514, 0.044)],
    ['Dark', tube([[0.02, 0.478, 0], [0.06, 0.484, 0], [0.1, 0.455, 0], [0.116, 0.38, 0], [0.112, 0.27, 0], [0.103, 0.17, 0]], 0.0088, 90)], ['Steel', cyl(0.011, 0.011, 0.016, 24).rotateZ(PI / 2).translate(0.026, 0.479, 0)], ['Dark', lathe([[0.009, 0], [0.017, -0.07], [0.015, -0.07], [0.006, 0]], 32).rotateZ(-0.08).translate(0.102, 0.17, 0)]]
  const core = [['Steel', cyl(0.0065, 0.0065, 0.36, 32).translate(0, 0.24, 0)], ['Orange', cyl(0.0098, 0.0098, 0.02, 32).translate(0, 0.405, 0)], ['Orange', cyl(0.0095, 0.0075, 0.028, 32).translate(0, 0.062, 0)], ['Dark', new THREE.TorusGeometry(0.018, 0.003, 12, 40).rotateX(PI / 2).translate(0, 0.415, 0)]]
  await save('dry-powder-extinguisher-6kg', { Body: body, Head: head, Core: core }, 'Red')
}

// ---- Fire hose, rolled flat, with two couplings
{
  const w = 0.066, turns = 9, pitch = 0.0105, r0 = 0.035, end = turns * PI * 2, rad = (A) => r0 + pitch * A / (PI * 2)
  const strip = sweep(turns * 60, 4 * 6, (u, v) => { const A = u * end, t = v * PI * 2, th = 0.0043, r = rad(A) + th * sign(sin(t)) * abs(sin(t)) ** 0.7; return [cos(A) * r, sin(A) * r, (w / 2) * sign(cos(t)) * abs(cos(t)) ** 0.35] })
  const coupling = () => [['Brass', lathe([[0.02, 0], [0.027, 0], [0.027, 0.03], [0.034, 0.034], [0.034, 0.05], [0.029, 0.054], [0.02, 0.054], [0.02, 0]], 48)], ['Steel', new THREE.TorusGeometry(0.0275, 0.002, 10, 40).rotateX(PI / 2).translate(0, 0.008, 0)], ['Steel', new THREE.TorusGeometry(0.0275, 0.002, 10, 40).rotateX(PI / 2).translate(0, 0.02, 0)]]
  const R = rad(end)
  await save('fire-hose-20m', { Hose: [['Red', strip], ...coupling().map(([m, g]) => [m, g.translate(R, 0, 0)])].map(([m, g]) => [m, g.translate(0, R + 0.005, 0)]) })
}

// ---- Paint pail, 20 L. The label is the part that takes the paint colour.
{
  const at = (y) => 0.135 + 0.016 * (y / 0.36), handle = Array.from({ length: 13 }, (_, i) => { const A = PI * i / 12; return [cos(A) * 0.163, 0.3 + sin(A) * 0.02, sin(A) * 0.165] })
  const band = (y0, y1, off, m) => [m, lathe([[at(y0) + off, y0], [at(y1) + off, y1]], 96)]
  await save('deck-paint-20l', { Pail: [['White', lathe([[0, 0.004], [0.128, 0.004], [0.134, 0], [at(0.01), 0.01], [at(0.3), 0.3], [at(0.3) + 0.006, 0.303], [at(0.3) + 0.006, 0.309], [at(0.32), 0.312], [at(0.36), 0.36]], 96)], band(0.06, 0.245, 0.0008, 'Fibre'), band(0.075, 0.09, 0.0014, 'White'), ['White', new THREE.CylinderGeometry(at(0.17) + 0.0017, at(0.14) + 0.0017, 0.05, 48, 1, true, -0.8, 1.6).translate(0, 0.165, 0)],
    ['Steel', tube(handle, 0.0022, 60)], ['Dark', cyl(0.0085, 0.0085, 0.085, 24).rotateZ(PI / 2).translate(0, 0.32, 0.166)], ['Steel', cyl(0.009, 0.009, 0.012, 24).rotateZ(PI / 2).translate(0.158, 0.3, 0)], ['Steel', cyl(0.009, 0.009, 0.012, 24).rotateZ(PI / 2).translate(-0.158, 0.3, 0)]],
    Lid: [['White', lathe([[0, 0.366], [0.12, 0.366], [0.128, 0.372], [0.153, 0.374], [0.158, 0.37], [0.158, 0.348], [0.153, 0.346]], 96)]] }, 'Fibre')
}

// ---- Stock pot, 50 L
{
  const loop = (s) => tube([[s * 0.198, 0.29, -0.055], [s * 0.225, 0.295, -0.052], [s * 0.243, 0.3, -0.03], [s * 0.247, 0.301, 0], [s * 0.243, 0.3, 0.03], [s * 0.225, 0.295, 0.052], [s * 0.198, 0.29, 0.055]], 0.0065, 60)
  await save('galley-stock-pot', { Pot: [['Steel', lathe([[0, 0.002], [0.19, 0.002], [0.198, 0.006], [0.2, 0.014], [0.2, 0.384], [0.206, 0.388], [0.206, 0.394], [0.197, 0.394], [0.197, 0.016], [0, 0.014]], 128)], ['Steel', lathe([[0.2005, 0], [0.203, 0.002], [0.203, 0.026], [0.2005, 0.028]], 128)], ['Steel', loop(1)], ['Steel', loop(-1)]],
    Lid: [['Steel', lathe([[0, 0.432], [0.06, 0.429], [0.13, 0.418], [0.18, 0.403], [0.196, 0.398], [0.21, 0.398], [0.21, 0.395], [0.19, 0.395]], 128)], ['Dark', lathe([[0, 0.47], [0.02, 0.469], [0.027, 0.462], [0.022, 0.452], [0.011, 0.447], [0.011, 0.43]], 48)]] })
}

// ---- Combination spanners in an open pouch
{
  const spanner = (L, w) => {
    const head = new THREE.Shape(), a = 0.42, R = w * 0.98
    head.absarc(0, 0, R, PI / 2 + a * 1.15, PI / 2 - a * 1.15 + PI * 2, false); head.lineTo(w * 0.48, w * 0.02); head.lineTo(w * 0.2, -w * 0.3); head.lineTo(-w * 0.2, -w * 0.3); head.lineTo(-w * 0.48, w * 0.02)
    const ring = new THREE.Shape(); ring.absarc(0, 0, w * 0.8, 0, PI * 2); const hole = new THREE.Path(); for (let i = 0; i <= 12; i++) { const A = -i / 12 * PI * 2, r = w * 0.47; hole[i ? 'lineTo' : 'moveTo'](cos(A) * r, sin(A) * r) } ring.holes.push(hole)
    return [['Steel', extrude(head, w * 0.34, 0.0008).rotateZ(-0.26).translate(0, L, 0)], ['Steel', extrude(ring, w * 0.42, 0.0008)], ['Steel', box(w * 0.62, L - w * 1.55, w * 0.26, w * 0.1).translate(0, L / 2 - w * 0.03, 0)]]
  }
  const tools = [], n = 7
  for (let i = 0; i < n; i++) { const L = 0.13 + i * 0.017, w = 0.0125 + i * 0.0021; tools.push(...spanner(L, w).map(([m, g]) => [m, g.translate(-0.142 + i * 0.044 + i * i * 0.0008, 0.05 + i * 0.002, 0.008)])) }
  const pouch = [['Sea', box(0.37, 0.3, 0.008, 0.004).translate(0, 0.15, -0.004)], ['Sea', box(0.37, 0.12, 0.007, 0.003).translate(0, 0.062, 0.019)], ['Orange', box(0.37, 0.006, 0.0085, 0.002).translate(0, 0.122, 0.019)]]
  for (let i = 0; i < n + 1; i++) pouch.push(['Orange', box(0.0014, 0.114, 0.0016, 0.0005).translate(-0.165 + i * 0.0445 + i * i * 0.0004, 0.062, 0.0228)])
  await save('combination-spanner-set', { Pouch: pouch, Spanners: tools })
}

// ---- Supply chest for the home page story (scene units, not metres). Lid turns around its own origin, the hinge.
{
  const W = 3.3, H = 2.3, D = 1.5, n = 5.5, out = (k, t) => [W * k * sign(cos(t)) * abs(cos(t)) ** (2 / n), H * k * sign(sin(t)) * abs(sin(t)) ** (2 / n)]
  const shell = (rows, y = 0) => sweep(rows.length - 1, 160, (u, v) => { const [k, z] = rows[Math.round(u * (rows.length - 1))]; const [a, b] = out(k, v * PI * 2); return [a, b + y, z] })
  const base = [['Hull', shell([[1, 0], [1, -0.5], [1, -1.2], [0.985, -1.38], [0.95, -D], [0.6, -D], [0, -D]])], ['Steel', shell([[0.93, 0.05], [0.94, 0.09], [1.005, 0.09], [1.02, 0.05], [1.02, -0.1], [1, -0.13]])], ['Tray', shell([[0, -0.42], [0.55, -0.42], [0.9, -0.42], [0.93, -0.36], [0.935, 0.06]])], ['Orange', shell([[1.004, -0.62], [1.008, -0.64], [1.008, -0.8], [1.004, -0.82]])]]
  for (const s of [-1, 1]) base.push(['Steel', box(0.5, 0.34, 0.12, 0.05).translate(s * 1.5, -H - 0.04, -0.12)])
  const lid = [['Hull', shell([[1.02, 0.02], [1.02, 0.3], [1, 0.46], [0.95, 0.56], [0.6, 0.62], [0, 0.64]], -H)], ['Steel', shell([[1.03, 0.14], [1.035, 0.08], [1.03, 0], [0.96, 0]], -H)], ['Sea', shell([[0.96, 0.01], [0.94, 0.3], [0.9, 0.4], [0.5, 0.42], [0, 0.42]].reverse(), -H)]]
  for (const x of [-1.6, 0, 1.6]) lid.push(['Steel', cyl(0.1, 0.1, 0.7, 32).rotateZ(PI / 2).translate(x, 0.06, 0.02)])
  await save('story-chest', { Base: base, Lid: lid })
}
