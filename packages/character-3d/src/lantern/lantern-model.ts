import * as THREE from "three"

import { createRadialTexture, createSoftMaterial, type GlowUniforms } from "../model/materials"

import { LANTERN_BASE_TOP, LANTERN_BODY_HEIGHT, type LanternState } from "./lantern-frames"

const LANTERN_COLORS = {
  base: 0x45469f,
  primary: 0xcbe954,
  primaryBright: 0xe3f887,
  rib: 0xb4b8fb,
  roof: 0x5b5cb7,
  shell: 0xc9ccf7,
} as const

const RIB_COUNT = 10

const createBeamTexture = () => {
  const canvas = document.createElement("canvas")
  canvas.width = 4
  canvas.height = 128
  const g = canvas.getContext("2d")
  if (!g) throw new Error("2d context is not available")
  const gradient = g.createLinearGradient(0, 0, 0, 128)
  gradient.addColorStop(0, "rgba(203,233,84,0)")
  gradient.addColorStop(0.7, "rgba(203,233,84,0.25)")
  gradient.addColorStop(1, "rgba(227,248,135,0.7)")
  g.fillStyle = gradient
  g.fillRect(0, 0, 4, 128)
  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  return texture
}

/**
 * 台の底が原点、1 単位はルミと同じ尺度
 */
export const createLantern = () => {
  const C = LANTERN_COLORS
  const glowTexture = createRadialTexture([[0, "rgba(214,240,106,0.85)"], [0.22, "rgba(203,233,84,0.42)"], [0.55, "rgba(203,233,84,0.1)"], [1, "rgba(203,233,84,0)"]])
  const sparkTexture = createRadialTexture([[0, "rgba(255,255,240,1)"], [0.25, "rgba(227,248,135,0.75)"], [0.6, "rgba(203,233,84,0.15)"], [1, "rgba(203,233,84,0)"]])
  const glow: GlowUniforms = { amount: { value: 0 }, direction: { value: new THREE.Vector3(0, 1, 0) } }
  const M = {
    base: createSoftMaterial(C.base, glow, { rim: 0.25 }),
    core: new THREE.MeshStandardMaterial({ color: C.primaryBright, emissive: C.primary, emissiveIntensity: 0.6 }),
    gem: new THREE.MeshStandardMaterial({ color: C.primaryBright, emissive: C.primary, emissiveIntensity: 1.4 }),
    rib: createSoftMaterial(C.rib, glow, { rim: 0.35, roughness: 0.35 }),
    roof: createSoftMaterial(C.roof, glow, { rim: 0.3 }),
    shell: new THREE.MeshPhysicalMaterial({ color: C.shell, depthWrite: false, emissive: C.primary, emissiveIntensity: 0.05, opacity: 0.16, roughness: 0.5, side: THREE.DoubleSide, transparent: true }),
  }
  const createHalo = (size: number, opacity: number, map: THREE.Texture) => {
    const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ depthWrite: false, map, opacity, toneMapped: false, transparent: true }))
    sprite.scale.setScalar(size)
    sprite.renderOrder = 5
    return sprite
  }
  const createProfile = (points: ReadonlyArray<readonly [number, number]>) => points.map(([x, y]) => new THREE.Vector2(x, y))
  /**
   * 胴の高さの割合 k（0 が台、1 が口）での半径。真ん中が膨らむ
   */
  const calculateShellRadius = (k: number) => 0.5 + 0.12 * Math.sin(Math.PI * k)

  const root = new THREE.Group()
  const body = new THREE.Group()
  root.add(body)
  body.add(new THREE.Mesh(new THREE.LatheGeometry(createProfile([[0, 0], [0.62, 0], [0.7, 0.03], [0.74, 0.1], [0.72, 0.17], [0.64, 0.21], [0.56, 0.22], [0, 0.22]]), 48), M.base))
  const shellPoints: [number, number][] = []
  for (let i = 0; i <= 16; i++) shellPoints.push([calculateShellRadius(i / 16) - 0.035, LANTERN_BASE_TOP + (i / 16) * LANTERN_BODY_HEIGHT])
  const shell = new THREE.Mesh(new THREE.LatheGeometry(createProfile(shellPoints), 40), M.shell)
  shell.renderOrder = 3
  body.add(shell)
  const ribs = Array.from({ length: RIB_COUNT }, (_, i) => {
    const a = (i / RIB_COUNT) * Math.PI * 2
    const pivot = new THREE.Group()
    /**
     * x の傾きを y の向きより先に当てる（YXZ）ので、どの骨も自分の向きのまま籠の外側へ開く
     */
    pivot.rotation.order = "YXZ"
    pivot.position.set(Math.sin(a) * calculateShellRadius(0), LANTERN_BASE_TOP, Math.cos(a) * calculateShellRadius(0))
    pivot.rotation.y = a
    const points: THREE.Vector3[] = []
    for (let j = 0; j <= 12; j++) points.push(new THREE.Vector3(0, (j / 12) * LANTERN_BODY_HEIGHT, calculateShellRadius(j / 12) - calculateShellRadius(0)))
    pivot.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points), 24, 0.032, 6, false), M.rib))
    body.add(pivot)
    return pivot
  })
  const band = new THREE.Mesh(new THREE.TorusGeometry(0.5, 0.045, 10, 48), M.base)
  band.rotation.x = Math.PI / 2
  band.position.y = LANTERN_BASE_TOP + 0.02
  body.add(band)
  const roof = new THREE.Group()
  body.add(roof)
  roof.add(new THREE.Mesh(new THREE.LatheGeometry(createProfile([[0, -0.03], [0.48, -0.03], [0.6, -0.03], [0.67, 0.02], [0.64, 0.07], [0.52, 0.18], [0.34, 0.32], [0.16, 0.4], [0, 0.42]]), 48), M.roof))
  const roofBand = new THREE.Mesh(new THREE.TorusGeometry(0.5, 0.04, 10, 48), M.rib)
  roofBand.rotation.x = Math.PI / 2
  roof.add(roofBand)
  const handle = new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.032, 10, 32), M.rib)
  handle.position.y = 0.56
  roof.add(handle)
  const gem = new THREE.Mesh(new THREE.SphereGeometry(0.06, 24, 16), M.gem)
  gem.position.y = 0.43
  roof.add(gem)
  const gemHalo = createHalo(0.4, 0.5, glowTexture)
  gemHalo.position.y = 0.43
  roof.add(gemHalo)
  const core = new THREE.Mesh(new THREE.SphereGeometry(0.2, 32, 20), M.core)
  body.add(core)
  const coreHalo = createHalo(1.1, 0.35, glowTexture)
  core.add(coreHalo)
  const light = new THREE.PointLight(C.primary, 0.25, 4, 2)
  core.add(light)
  const sparks = [0, 1, 2].map((i) => {
    const halo = createHalo(0.16, 0.75, sparkTexture)
    body.add(halo)
    return { angle: (i * Math.PI * 2) / 3, halo, index: i }
  })
  const beam = new THREE.Mesh(
    new THREE.CylinderGeometry(0.95, 0.42, 2.4, 40, 1, true),
    new THREE.MeshBasicMaterial({ blending: THREE.AdditiveBlending, depthWrite: false, map: createBeamTexture(), opacity: 0, side: THREE.DoubleSide, toneMapped: false, transparent: true }),
  )
  beam.position.y = LANTERN_BASE_TOP + LANTERN_BODY_HEIGHT + 1.15
  beam.renderOrder = 6
  body.add(beam)

  const apply = (state: LanternState) => {
    body.scale.set(state.bodyScaleXZ, state.bodyScaleY, state.bodyScaleXZ)
    body.rotation.z = state.bodyRoll
    roof.position.set(0, LANTERN_BASE_TOP + LANTERN_BODY_HEIGHT + state.roofY, state.roofZ)
    roof.rotation.set(state.roofRx, 0, 0)
    roof.scale.setScalar(Math.max(state.roofScale, 0.0001))
    roof.visible = state.roofScale > 0
    ribs.forEach((pivot) => {
      pivot.rotation.x = state.ribAngle
    })
    core.position.y = state.coreY
    core.scale.setScalar(state.coreScale)
    M.core.emissiveIntensity = state.coreEmissive
    light.intensity = state.lightIntensity
    coreHalo.material.opacity = Math.min(0.9, 0.2 + state.coreEmissive * 0.22)
    beam.material.opacity = state.beamOpacity
    M.shell.emissiveIntensity = state.shellEmissive
    glow.amount.value = Math.min(1, state.lightIntensity / 4)
    sparks.forEach(({ angle, halo, index }) => {
      const radius = 0.28 + 0.47 * state.sparkLift
      const y = LANTERN_BASE_TOP + 0.45 + (LANTERN_BODY_HEIGHT + 0.1) * state.sparkLift + 0.12 * Math.sin(angle * 1.7 + index)
      halo.position.set(Math.sin(angle) * radius, y, Math.cos(angle) * radius)
      halo.material.opacity = state.sparkOpacity
    })
  }

  return { apply, root }
}
