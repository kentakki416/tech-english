import type { Metadata } from "next"
import { connection } from "next/server"

import { UserTable } from "@/components/features/user/UserTable"
import PageBreadcrumb from "@/components/layout/PageBreadCrumb"
import { userApi } from "@/features/user/user.api"
import { convertSearchParamsToUserListQuery } from "@/features/user/user.params"
import type { SearchParams } from "@/libs/search-params"

export const metadata: Metadata = {
  title: "ユーザー",
}

type Props = {
  searchParams: Promise<SearchParams>
}

/**
 * ユーザー一覧を表示する。URL のクエリの並べ替え・絞り込み（名前・メール）・ページで、ユーザーを表に出す
 */
export default async function UsersPage({ searchParams }: Props) {
  await connection()
  const query = convertSearchParamsToUserListQuery(await searchParams)
  const userList = await userApi.getList(query)

  return (
    <>
      <PageBreadcrumb pageTitle="ユーザー" />
      <UserTable list={userList} query={query} />
    </>
  )
}
