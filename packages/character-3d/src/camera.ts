import { OrthographicCamera } from "three"

import { CAMERA_ANGLE, type ExportFrame } from "./frame"

/**
 * 原点（足の裏）を見て、上下の幅を原点からの距離で決める。
 * 枠の中心を見ると、斜め上から見下ろす角度の分だけ足の裏の高さがずれるため
 */
export const createExportCamera = (frame: ExportFrame) => {
  const half = frame.size / 2
  const camera = new OrthographicCamera(-half, half, frame.size + frame.bottom, frame.bottom, 0.1, 50)
  const { pitch, yaw } = CAMERA_ANGLE
  camera.position.set(Math.sin(yaw) * Math.cos(pitch) * 10, Math.sin(pitch) * 10, Math.cos(yaw) * Math.cos(pitch) * 10)
  camera.lookAt(0, 0, 0)
  camera.updateMatrixWorld()
  return camera
}
