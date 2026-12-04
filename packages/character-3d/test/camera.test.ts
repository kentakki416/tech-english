import { Vector3 } from "three"

import { createExportCamera } from "../src/camera"
import { calculateFootRatio, forTesting, SHEET_FRAME, STILL_FRAME, SVG_FRAME_PX } from "../src/frame"

const { SVG_FOOT_Y_PX } = forTesting

const projectToPixelY = (camera: ReturnType<typeof createExportCamera>, point: Vector3, sizePx: number) => ((1 - point.clone().project(camera).y) / 2) * sizePx

describe("createExportCamera", () => {
  describe("正常系", () => {
    it("静止画の枠では足の裏（原点）が SVG と同じ y = 208 に来る", () => {
      const camera = createExportCamera(STILL_FRAME)
      expect(projectToPixelY(camera, new Vector3(0, 0, 0), SVG_FRAME_PX)).toBeCloseTo(SVG_FOOT_Y_PX, 3)
    })

    it("ジャンプのコマの枠では足の裏が上から 87.7%", () => {
      const camera = createExportCamera(SHEET_FRAME)
      expect(projectToPixelY(camera, new Vector3(0, 0, 0), 1)).toBeCloseTo(0.877, 3)
      expect(calculateFootRatio(SHEET_FRAME)).toBeCloseTo(0.877, 3)
    })

    it("ジャンプのコマの枠は静止画の枠の 1.0833 倍", () => {
      expect(SHEET_FRAME.size / STILL_FRAME.size).toBeCloseTo(1.0833, 3)
    })
  })
})
