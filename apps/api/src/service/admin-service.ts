import { Admin } from "@repo/domain"
import { err, ok, Result, createUnauthorizedError } from "@repo/errors"
import { logger } from "@repo/logger"

import { AdminRepository } from "../repository"

/**
 * ID の admin を返す。admins に居なければ 401
 */
export const getAdminById = async (
  adminId: number,
  repo: { adminRepository: AdminRepository },
): Promise<Result<Admin>> => {
  const admin = await repo.adminRepository.findById(adminId)
  /**
   * admins から消された admin のトークンは署名が正しくても使えないものとして扱うので、404 ではなく 401 を返す
   */
  if (!admin) {
    logger.debug("AdminService: Admin not found", { adminId })
    return err(createUnauthorizedError("Admin no longer exists"))
  }
  return ok(admin)
}
