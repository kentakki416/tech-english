import { Response } from "express"

import { getAdminMeResponseSchema } from "@repo/api-schema"
import { logger } from "@repo/logger"

import { parseResponse } from "../../../lib/parse-schema"
import { sendError } from "../../../lib/send-error"
import { AdminAuthRequest } from "../../../middleware/admin-auth"
import { AdminRepository } from "../../../repository"
import * as service from "../../../service"

export class AdminMeGetController {
  constructor(private _adminRepository: AdminRepository) {}

  /**
   * ログイン中の admin の情報（名前・email・アイコン・最後にログインした日時）を返す。`admins` テーブルから消されていれば 401 を返す
   */
  public async execute(req: AdminAuthRequest, res: Response) {
    logger.info("AdminMeGetController: Fetching signed-in admin")

    const result = await service.admin.getAdminById(req.adminId!, { adminRepository: this._adminRepository })

    if (!result.ok) {
      return sendError(req, res, result.error)
    }

    const response = parseResponse(getAdminMeResponseSchema, {
      id: result.value.id,
      avatar_url: result.value.avatarUrl,
      email: result.value.email,
      last_signed_in_at: result.value.lastSignedInAt?.toISOString() ?? null,
      name: result.value.name,
      created_at: result.value.createdAt.toISOString(),
    })

    return res.status(200).json(response)
  }
}
