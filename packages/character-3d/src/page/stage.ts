import * as THREE from "three"

const createEnvironmentScene = () => {
  const scene = new THREE.Scene()
  scene.add(new THREE.Mesh(new THREE.SphereGeometry(10, 32, 16), new THREE.ShaderMaterial({
    fragmentShader: `varying vec3 vDir;
void main() {
  float h = normalize(vDir).y;
  vec3 top = vec3(0.85, 0.87, 1.0);
  vec3 mid = vec3(0.22, 0.22, 0.42);
  vec3 bot = vec3(0.03, 0.03, 0.07);
  vec3 c = h > 0.0 ? mix(mid, top, smoothstep(0.0, 0.9, h)) : mix(mid, bot, smoothstep(0.0, 0.5, -h));
  gl_FragColor = vec4(c, 1.0);
}`,
    side: THREE.BackSide,
    vertexShader: `varying vec3 vDir;
void main() {
  vDir = position;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`,
  })))
  const panel = new THREE.Mesh(new THREE.PlaneGeometry(4, 3), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.2, 2.2, 2.4) }))
  panel.position.set(-5, 6, 5)
  panel.lookAt(0, 0, 0)
  scene.add(panel)
  return scene
}

export const createStage = (canvas: HTMLCanvasElement) => {
  const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true, canvas, preserveDrawingBuffer: true })
  renderer.setPixelRatio(1)
  renderer.toneMapping = THREE.NeutralToneMapping
  renderer.setClearColor(0x000000, 0)
  const scene = new THREE.Scene()
  const pmrem = new THREE.PMREMGenerator(renderer)
  scene.environment = pmrem.fromScene(createEnvironmentScene(), 0.04).texture
  scene.environmentIntensity = 0.6
  pmrem.dispose()
  scene.add(new THREE.HemisphereLight(0xdfe1ff, 0x262650, 1.25))
  const key = new THREE.DirectionalLight(0xfff8f0, 2.3)
  key.position.set(-3, 5, 4)
  scene.add(key)
  const fill = new THREE.DirectionalLight(0x9ca1f8, 0.5)
  fill.position.set(4, 1.5, 2)
  scene.add(fill)
  return { renderer, scene }
}

export const readRendererName = (renderer: THREE.WebGLRenderer) => {
  const gl = renderer.getContext()
  const info = gl.getExtension("WEBGL_debug_renderer_info")
  return String(info ? gl.getParameter(info.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER))
}
