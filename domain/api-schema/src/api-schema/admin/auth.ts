import { z } from "zod"

import {
  authDevLoginRequestSchema,
  authGoogleRequestSchema,
  authLogoutRequestSchema,
  authLogoutResponseSchema,
  authRefreshRequestSchema,
  authRefreshResponseSchema,
} from "../auth"

// POST /api/admin/auth/google - admin の Google OAuth 認証

export const adminAuthGoogleRequestSchema = authGoogleRequestSchema

export type AdminAuthGoogleRequest = z.infer<typeof adminAuthGoogleRequestSchema>

export const adminAuthGoogleResponseSchema = z.object({
  access_token: z.string(),
  admin: z.object({
    id: z.number(),
    avatar_url: z.string().nullable(),
    email: z.string(),
    name: z.string().nullable(),
  }),
  refresh_token: z.string(),
})

export type AdminAuthGoogleResponse = z.infer<typeof adminAuthGoogleResponseSchema>

// POST /api/admin/auth/dev-login - 開発環境専用の admin ログイン

export const adminAuthDevLoginRequestSchema = authDevLoginRequestSchema

export type AdminAuthDevLoginRequest = z.infer<typeof adminAuthDevLoginRequestSchema>

export const adminAuthDevLoginResponseSchema = z.object({
  access_token: z.string(),
  admin: z.object({
    id: z.number(),
    avatar_url: z.string().nullable(),
    email: z.string(),
    name: z.string().nullable(),
  }),
  refresh_token: z.string(),
})

export type AdminAuthDevLoginResponse = z.infer<typeof adminAuthDevLoginResponseSchema>

// POST /api/admin/auth/refresh - admin の Access/Refresh Token のローテーション

export const adminAuthRefreshRequestSchema = authRefreshRequestSchema

export type AdminAuthRefreshRequest = z.infer<typeof adminAuthRefreshRequestSchema>

export const adminAuthRefreshResponseSchema = authRefreshResponseSchema

export type AdminAuthRefreshResponse = z.infer<typeof adminAuthRefreshResponseSchema>

// POST /api/admin/auth/logout - admin の Refresh Token を無効化

export const adminAuthLogoutRequestSchema = authLogoutRequestSchema

export type AdminAuthLogoutRequest = z.infer<typeof adminAuthLogoutRequestSchema>

export const adminAuthLogoutResponseSchema = authLogoutResponseSchema

export type AdminAuthLogoutResponse = z.infer<typeof adminAuthLogoutResponseSchema>
