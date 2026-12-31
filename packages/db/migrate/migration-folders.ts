import { readdir, readFile } from "node:fs/promises"
import path from "node:path"

export const MIGRATION_FILE_NAME = "migration.sql"

export const ONLINE_FILE_NAME = "online.sql"

export type MigrationFolder = {
  migrationSql: string
  name: string
  onlineSql: string | undefined
}

/**
 * ファイルを読む。無ければ undefined を返し、それ以外の失敗は throw する
 */
const readFileIfExists = async (filePath: string): Promise<string | undefined> =>
  readFile(filePath, "utf8").catch((error: NodeJS.ErrnoException) => {
    if (error.code === "ENOENT") return undefined
    throw error
  })

/**
 * migrationsDir の直下のフォルダの名前を、名前順に並べる
 */
const readFolderNames = async (migrationsDir: string): Promise<string[]> => {
  const entries = await readdir(migrationsDir, { withFileTypes: true })
  return entries
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name)
    .sort()
}

/**
 * マイグレーションのフォルダを、drizzle-kit が適用するのと同じ名前順で読み、フォルダごとに migration.sql と online.sql（無ければ undefined）の中身を返す
 */
export const readMigrationFolders = async (migrationsDir: string): Promise<MigrationFolder[]> => {
  const folderNames = await readFolderNames(migrationsDir)
  return Promise.all(
    folderNames.map(async (folderName) => ({
      migrationSql: await readFile(path.join(migrationsDir, folderName, MIGRATION_FILE_NAME), "utf8"),
      name: folderName,
      onlineSql: await readFileIfExists(path.join(migrationsDir, folderName, ONLINE_FILE_NAME)),
    })),
  )
}

/**
 * 名前順で lastFolderName までのフォルダを返す
 */
export const selectFoldersThrough = (folders: MigrationFolder[], lastFolderName: string): MigrationFolder[] =>
  // フォルダ名の先頭は生成した日時なので、名前順が適用順になる
  folders.filter((folder) => folder.name <= lastFolderName)
