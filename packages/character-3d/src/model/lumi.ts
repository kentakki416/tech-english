import * as THREE from "three"

import type { LumiPoseValues } from "../poses"

import { createRadialTexture, createSoftMaterial, createWingMaterial, type GlowUniforms } from "./materials"
import { LUMI_COLORS as C } from "./palette"

type LumiApplyInput = {
  camera: THREE.Camera
  pose: LumiPoseValues
  squash: readonly [number, number]
  wingFlap: number
}

/**
 * 原点は足の裏、1 単位 = SVG の 100px
 */
export const createLumi = () => {
  const sphere = new THREE.SphereGeometry(1, 48, 32)
  const glowTexture = createRadialTexture([[0, "rgba(214,240,106,0.85)"], [0.22, "rgba(203,233,84,0.42)"], [0.55, "rgba(203,233,84,0.1)"], [1, "rgba(203,233,84,0)"]])
  const glow: GlowUniforms = { amount: { value: 0.85 }, direction: { value: new THREE.Vector3(0.8, -0.5, -0.3).normalize() } }
  const M = {
    body: createSoftMaterial(C.body, glow, { patch: { color: C.belly, direction: new THREE.Vector3(-0.12, -0.3, 0.95), edge: 0.8 } }),
    cheek: new THREE.MeshBasicMaterial({ color: C.cheek, depthWrite: false, opacity: 0.5, transparent: true }),
    dark: createSoftMaterial(C.dark, glow, { rim: 0.18, roughness: 0.5 }),
    eye: new THREE.MeshPhysicalMaterial({ clearcoat: 1, clearcoatRoughness: 0.2, color: 0xffffff, roughness: 0.3 }),
    head: createSoftMaterial(C.head, glow),
    lantern: new THREE.MeshPhysicalMaterial({ clearcoat: 1, clearcoatRoughness: 0.15, color: C.lantern, emissive: C.lanternEmissive, emissiveIntensity: 1.5, roughness: 0.35 }),
    limb: createSoftMaterial(C.limb, glow, { rim: 0.22 }),
    line: new THREE.MeshBasicMaterial({ color: C.line }),
    mouth: new THREE.MeshBasicMaterial({ color: C.mouth, side: THREE.DoubleSide }),
    pupil: new THREE.MeshBasicMaterial({ color: C.line }),
    shine: new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false }),
    stripe: new THREE.MeshBasicMaterial({ color: C.stripe, opacity: 0.45, transparent: true }),
    tip: new THREE.MeshStandardMaterial({ color: C.primaryBright, emissive: C.primaryBright, emissiveIntensity: 1.6 }),
    tongue: new THREE.MeshBasicMaterial({ color: C.tongue, side: THREE.DoubleSide }),
    wing: createWingMaterial(),
  }
  const createEllipsoid = (material: THREE.Material, sx: number, sy: number, sz: number, x = 0, y = 0, z = 0) => {
    const mesh = new THREE.Mesh(sphere, material)
    mesh.scale.set(sx, sy, sz)
    mesh.position.set(x, y, z)
    return mesh
  }
  const createHalo = (size: number, opacity: number) => {
    const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ depthWrite: false, map: glowTexture, opacity, toneMapped: false, transparent: true }))
    sprite.scale.setScalar(size)
    sprite.renderOrder = 5
    return sprite
  }

  const root = new THREE.Group()
  const squash = new THREE.Group()
  const spin = new THREE.Group()
  root.add(squash)
  squash.add(spin)

  const feet = [createEllipsoid(M.dark, 0.13, 0.075, 0.16, -0.16, 0.075, 0.07), createEllipsoid(M.dark, 0.13, 0.075, 0.16, 0.15, 0.072, 0.07)]
  spin.add(...feet)

  const torso = new THREE.Group()
  torso.position.set(-0.02, 0.37, 0)
  spin.add(torso)
  const torsoShell = createEllipsoid(M.body, 0.37, 0.34, 0.34)
  torso.add(torsoShell)

  const lantern = new THREE.Group()
  lantern.position.set(0.4, -0.12, -0.17)
  torso.add(lantern)
  lantern.add(createEllipsoid(M.lantern, 0.29, 0.29, 0.29))
  const stripeAxis = new THREE.Group()
  stripeAxis.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), new THREE.Vector3(-0.35, 1, 0.5).normalize())
  lantern.add(stripeAxis)
  for (const d of [-0.05, 0.1]) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(Math.sqrt(0.29 ** 2 - d ** 2) + 0.004, 0.012, 6, 48), M.stripe)
    ring.position.z = d
    stripeAxis.add(ring)
  }
  const lanternLight = new THREE.PointLight(C.primary, 0.35, 2.2, 2)
  lanternLight.position.set(0, 0.18, 0.3)
  lantern.add(lanternLight)
  const lanternHalo = createHalo(1.15, 0.42)
  lantern.add(lanternHalo)

  const wings = ([-1, 1] as const).map((side) => {
    const pivot = new THREE.Group()
    pivot.position.set(side * 0.14, 0.22, -0.2)
    torso.add(pivot)
    const mesh = createEllipsoid(M.wing, 0.22, 0.36, 0.022)
    mesh.renderOrder = 2
    pivot.add(mesh)
    return { mesh, pivot, side }
  })

  const arms = ([-1, 1] as const).map((side) => {
    const pivot = new THREE.Group()
    pivot.position.set(side * 0.29, 0.07, 0.07)
    torso.add(pivot)
    const mesh = createEllipsoid(M.limb, 0.09, 0.145, 0.09, 0, -0.11, 0)
    pivot.add(mesh)
    return { mesh, pivot, side }
  })

  const neck = new THREE.Group()
  neck.position.set(0, 0.6, 0)
  spin.add(neck)
  const head = new THREE.Group()
  head.position.set(0, 0.46, 0)
  neck.add(head)
  head.add(createEllipsoid(M.head, 0.64, 0.56, 0.54))

  const eyesOpen = new THREE.Group()
  head.add(eyesOpen)
  const pupils = ([-1, 1] as const).map((side) => {
    const eye = new THREE.Group()
    eye.position.set(side * 0.225, -0.04, 0.445)
    eye.rotation.set(0.04, side * 0.27, 0)
    eye.add(createEllipsoid(M.eye, 0.15, 0.18, 0.075))
    const pupil = new THREE.Group()
    eye.add(pupil)
    pupil.add(createEllipsoid(M.pupil, 0.106, 0.132, 0.06, 0.02, -0.03, 0.035))
    pupil.add(createEllipsoid(M.shine, 0.045, 0.045, 0.02, -0.022, 0.034, 0.095))
    pupil.add(createEllipsoid(M.shine, 0.02, 0.02, 0.01, 0.048, -0.09, 0.09))
    eyesOpen.add(eye)
    return pupil
  })
  const eyesHappy = new THREE.Group()
  head.add(eyesHappy)
  const happyArc = new THREE.TorusGeometry(0.08, 0.024, 10, 28, Math.PI)
  for (const side of [-1, 1] as const) {
    const arc = new THREE.Mesh(happyArc, M.line)
    arc.position.set(side * 0.22, -0.07, 0.49)
    arc.rotation.set(0.05, side * 0.32, 0)
    eyesHappy.add(arc)
  }

  const smile = new THREE.Mesh(new THREE.TorusGeometry(0.07, 0.019, 10, 28, Math.PI), M.line)
  smile.rotation.set(0.5, 0, Math.PI)
  smile.position.set(0, -0.255, 0.475)
  head.add(smile)
  const mouthOpen = new THREE.Group()
  mouthOpen.position.set(0, -0.255, 0.49)
  mouthOpen.rotation.x = 0.48
  head.add(mouthOpen)
  const mouthShape = new THREE.Shape()
  mouthShape.moveTo(-0.085, 0)
  mouthShape.absellipse(0, 0, 0.085, 0.072, Math.PI, Math.PI * 2, false)
  mouthOpen.add(new THREE.Mesh(new THREE.ShapeGeometry(mouthShape, 16), M.mouth))
  const tongueShape = new THREE.Shape()
  tongueShape.absellipse(0, -0.05, 0.045, 0.022, 0, Math.PI * 2, false)
  const tongue = new THREE.Mesh(new THREE.ShapeGeometry(tongueShape, 16), M.tongue)
  tongue.position.z = 0.002
  mouthOpen.add(tongue)
  for (const side of [-1, 1] as const) {
    const cheek = createEllipsoid(M.cheek, 0.1, 0.056, 0.02, side * 0.37, -0.235, 0.38)
    cheek.rotation.set(0.4, side * 0.62, 0)
    head.add(cheek)
  }

  for (const side of [-1, 1] as const) {
    const group = new THREE.Group()
    group.position.set(side * 0.17, 0.44, 0.03)
    head.add(group)
    const points = [new THREE.Vector3(0, 0, 0), new THREE.Vector3(side * 0.025, 0.17, 0.02), new THREE.Vector3(side * 0.1, 0.31, 0.04), new THREE.Vector3(side * 0.24, 0.38, 0.05)]
    group.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points), 20, 0.023, 8, false), M.dark))
    group.add(createEllipsoid(M.tip, 0.066, 0.066, 0.066, points[3].x, points[3].y, points[3].z))
    const halo = createHalo(0.38, 0.6)
    halo.position.copy(points[3])
    group.add(halo)
  }

  const lanternWorld = new THREE.Vector3()
  const headWorld = new THREE.Vector3()
  const viewInverse = new THREE.Matrix4()

  const apply = ({ camera, pose, squash: [sx, sy], wingFlap }: LumiApplyInput) => {
    root.rotation.z = pose.bodyRoll
    squash.scale.set(sx, sy, sx)
    spin.rotation.y = pose.bodyYaw
    torsoShell.scale.set(0.37 * pose.chest, 0.34 * pose.chest, 0.34 * pose.chest)
    for (const { mesh, pivot, side } of wings) {
      pivot.rotation.set(0, side * (0.5 + wingFlap), 0)
      mesh.position.set(side * (0.27 + 0.07 * pose.wing), 0.24 + 0.12 * pose.wing, 0)
      mesh.rotation.z = -side * (0.62 + 0.43 * pose.wing)
    }
    for (const { mesh, pivot, side } of arms) {
      const reach = side < 0 ? pose.armReachL : pose.armReachR
      pivot.rotation.set(-(side < 0 ? pose.armFwdL : pose.armFwdR), 0, side < 0 ? pose.armL : pose.armR)
      mesh.scale.set(0.09, 0.145 * reach, 0.09)
      mesh.position.set(0, -0.11 * reach, 0)
    }
    feet.forEach((foot, i) => {
      foot.position.y = 0.075 + pose.tuck * 0.07
      foot.position.z = 0.07 + pose.tuck * 0.03
      foot.rotation.x = pose.tuck * 0.6
      foot.rotation.z = (i ? 1 : -1) * pose.tuck * 0.25
    })
    eyesOpen.visible = pose.eyes === "open"
    eyesHappy.visible = pose.eyes === "happy"
    pupils.forEach((pupil) => pupil.position.set(pose.gazeX, pose.gazeY, 0))
    smile.visible = pose.mouth === "smile"
    mouthOpen.visible = pose.mouth === "open"
    neck.rotation.set(-pose.headPitch, 0, pose.headRoll)
    M.lantern.emissiveIntensity = pose.glow
    lanternLight.intensity = 0.35 * pose.glow
    lanternHalo.material.opacity = Math.min(0.75, 0.42 * pose.glow)
    lanternHalo.scale.setScalar(1.15 * (0.9 + 0.1 * pose.glow))
    root.updateMatrixWorld(true)
    lantern.getWorldPosition(lanternWorld)
    head.getWorldPosition(headWorld)
    /**
     * シェーダーは照り返しの向きをビュー空間の法線と比べるので、頭から提灯への向きをビュー空間に直して渡す
     */
    viewInverse.copy(camera.matrixWorld).invert()
    glow.direction.value.copy(lanternWorld.sub(headWorld).normalize().transformDirection(viewInverse))
  }

  return { apply, root }
}
