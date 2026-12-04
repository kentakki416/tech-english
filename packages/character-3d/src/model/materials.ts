import * as THREE from "three"

import { LUMI_COLORS } from "./palette"

export type GlowUniforms = {
  amount: { value: number }
  direction: { value: THREE.Vector3 }
}

type BellyPatch = {
  color: number
  direction: THREE.Vector3
  edge: number
}

export const createRadialTexture = (stops: ReadonlyArray<readonly [number, string]>, size = 128) => {
  const canvas = document.createElement("canvas")
  canvas.width = size
  canvas.height = size
  const g = canvas.getContext("2d")
  if (!g) throw new Error("2d context is not available")
  const gradient = g.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2)
  stops.forEach(([offset, color]) => gradient.addColorStop(offset, color))
  g.fillStyle = gradient
  g.fillRect(0, 0, size, size)
  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  return texture
}

/**
 * three の版で目印の名前が変わると、置き換えが何もせずに絵だけが変わるので、目印が無ければ止める
 */
const replaceShaderChunks = (source: string, replacements: ReadonlyArray<readonly [string, string]>) => replacements.reduce((out, [chunk, replacement]) => {
  if (!out.includes(chunk)) throw new Error(`シェーダーに ${chunk} が無い`)
  return out.replace(chunk, replacement)
}, source)

/**
 * 標準の質感に、お腹の塗り分け（`patch` の向きの側だけ色を替える）・縁の光・提灯の側の照り返し（`glow`）をシェーダーで足す
 */
export const createSoftMaterial = (color: number, glow: GlowUniforms, { clearcoat = 0.5, patch, rim = 0.28, roughness = 0.45 }: { clearcoat?: number, patch?: BellyPatch, rim?: number, roughness?: number } = {}) => {
  const material = new THREE.MeshPhysicalMaterial({
    clearcoat,
    clearcoatRoughness: 0.3,
    color,
    metalness: 0,
    roughness,
    sheen: 0.5,
    sheenColor: new THREE.Color(LUMI_COLORS.sheen),
    sheenRoughness: 0.6,
  })
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uPatchDir = { value: patch ? patch.direction.clone().normalize() : new THREE.Vector3(0, 0, 1) }
    shader.uniforms.uPatchColor = { value: new THREE.Color(patch ? patch.color : 0xffffff) }
    shader.uniforms.uPatchAmt = { value: patch ? 1 : 0 }
    shader.uniforms.uPatchEdge = { value: new THREE.Vector2(patch ? patch.edge : 0.8, patch ? patch.edge + 0.05 : 0.85) }
    shader.uniforms.uRimColor = { value: new THREE.Color(LUMI_COLORS.rim) }
    shader.uniforms.uRim = { value: rim }
    shader.uniforms.uGlowDir = glow.direction
    shader.uniforms.uGlowColor = { value: new THREE.Color(LUMI_COLORS.primaryBright) }
    shader.uniforms.uGlow = glow.amount
    shader.vertexShader = replaceShaderChunks(shader.vertexShader, [
      ["#include <common>", "#include <common>\nvarying vec3 vLocalPos;"],
      ["#include <begin_vertex>", "#include <begin_vertex>\nvLocalPos = position;"],
    ])
    shader.fragmentShader = replaceShaderChunks(shader.fragmentShader, [
      ["#include <common>", `#include <common>
varying vec3 vLocalPos;
uniform vec3 uPatchDir; uniform vec3 uPatchColor; uniform float uPatchAmt; uniform vec2 uPatchEdge;
uniform vec3 uRimColor; uniform float uRim; uniform vec3 uGlowDir; uniform vec3 uGlowColor; uniform float uGlow;`],
      ["#include <color_fragment>", `#include <color_fragment>
float patchM = uPatchAmt * smoothstep(uPatchEdge.x, uPatchEdge.y, dot(normalize(vLocalPos), uPatchDir));
diffuseColor.rgb = mix(diffuseColor.rgb, uPatchColor, patchM);`],
      ["#include <emissivemap_fragment>", `#include <emissivemap_fragment>
float fres = pow(1.0 - clamp(dot(normal, normalize(vViewPosition)), 0.0, 1.0), 2.2);
totalEmissiveRadiance += uRimColor * fres * uRim;
totalEmissiveRadiance += uGlowColor * pow(fres, 0.7) * uGlow * smoothstep(0.05, 0.75, dot(normal, uGlowDir));`],
    ])
  }
  return material
}

/**
 * 正面から見る所ほど透かし、縁を濃くして薄い膜に見せる
 */
export const createWingMaterial = () => {
  const material = new THREE.MeshPhysicalMaterial({ clearcoat: 1, color: LUMI_COLORS.wing, depthWrite: false, opacity: 1, roughness: 0.15, side: THREE.DoubleSide, transparent: true })
  material.onBeforeCompile = (shader) => {
    shader.fragmentShader = replaceShaderChunks(shader.fragmentShader, [
      ["#include <opaque_fragment>", `float wingF = pow(1.0 - abs(dot(normal, normalize(vViewPosition))), 1.4);
diffuseColor.a *= mix(0.32, 0.9, wingF);
#include <opaque_fragment>`],
    ])
  }
  return material
}
