import { Request, Response } from "express"

import { getAdminUserListQueryStringSchema, getAdminUserListResponseSchema } from "@repo/api-schema"

import { parseRequest, parseResponse } from "../../../lib/parse-schema"
import { sendError } from "../../../lib/send-error"
import { UserRepository } from "../../../repository"
import * as service from "../../../service"

import { convertAdminUserToResponse } from "./convert-user-to-response"

export class AdminUserListController {
  constructor(private _userRepository: UserRepository) {}

  /**
   * admin のユーザーの一覧を、ページに区切って全体の件数と合わせて返す。ユーザーごとに解いた挑戦の数も載せる
   */
  public async execute(req: Request, res: Response) {
    const query = parseRequest(getAdminUserListQueryStringSchema, req.query)

    const result = await service.adminUser.getAdminUserList(query, { userRepository: this._userRepository })

    if (!result.ok) {
      return sendError(req, res, result.error)
    }

    const response = parseResponse(getAdminUserListResponseSchema, {
      limit: result.value.limit,
      page: result.value.page,
      total: result.value.total,
      users: result.value.items.map((user) => ({ ...convertAdminUserToResponse(user), solved_attempts: user.solvedAttempts })),
    })
    return res.status(200).json(response)
  }
}
