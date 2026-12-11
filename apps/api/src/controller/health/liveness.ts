import { Request, Response } from "express"

import { healthLivenessResponseSchema } from "@repo/api-schema"

import { parseResponse } from "../../lib/parse-schema"

export class HealthLivenessController {
  /**
   * API のプロセスが動いていることを示す ok を返す。DB・Redis は見ない
   */
  public execute(_req: Request, res: Response) {
    const response = parseResponse(healthLivenessResponseSchema, {
      status: "ok",
    })
    res.status(200).json(response)
  }
}
