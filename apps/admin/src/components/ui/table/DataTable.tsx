"use client"

import { ReactNode, useEffect, useMemo, useRef, useState } from "react"

import Pagination from "./Pagination"

import { Table, TableBody, TableCell, TableHeader, TableRow } from "./index"

export type Column<T> = {
  className?: string
  header: string
  key?: keyof T
  /**
   * key より優先される
   */
  render?: (row: T) => ReactNode
}

type SearchConfig<T> = {
  filterKeys: (keyof T)[]
  placeholder?: string
}

type PaginationConfig = {
  pageSizeOptions?: number[]
}

export type FilterConfig<T> = {
  key: keyof T
  label: string
  options: { label: string; value: string }[]
}

type DataTableProps<T> = {
  columns: Column<T>[]
  data: T[]
  /**
   * 指定するとフィルタアイコンを表示
   */
  filters?: FilterConfig<T>[]
  getRowKey: (row: T) => string | number
  /**
   * 指定するとページネーションを表示
   */
  pagination?: PaginationConfig
  /**
   * 指定すると検索バーを表示
   */
  search?: SearchConfig<T>
  /**
   * 表示するデータが 0 件のときにテーブルの下に表示する内容
   */
  emptyMessage?: ReactNode
}

const DEFAULT_PAGE_SIZE_OPTIONS = [5, 10, 20]

/**
 * 行の検索・絞り込み（Filter）・ページ送りを画面の中で行う表。search・filters・pagination を渡したときだけ、それぞれの欄を表の上下に出す。
 * 表示する行が 0 件なら emptyMessage を出す
 */
export default function DataTable<T>({
  columns,
  data,
  emptyMessage,
  filters,
  getRowKey,
  pagination,
  search,
}: DataTableProps<T>) {
  const [currentPage, setCurrentPage] = useState(1)
  const [perPage, setPerPage] = useState(
    pagination?.pageSizeOptions?.[0] ?? DEFAULT_PAGE_SIZE_OPTIONS[0]
  )
  const [searchQuery, setSearchQuery] = useState("")
  const [filterValues, setFilterValues] = useState<Record<string, string>>({})
  const [isFilterOpen, setIsFilterOpen] = useState(false)
  const filterPanelRef = useRef<HTMLDivElement>(null)

  const hasToolbar = search || pagination || (filters && filters.length > 0)
  const activeFilterCount = Object.values(filterValues).filter(Boolean).length

  useEffect(() => {
    /**
     * Filter の欄の外を押したら、Filter の欄を閉じる
     */
    const closeFilterOnOutsideClick = (event: MouseEvent) => {
      if (
        filterPanelRef.current &&
        !filterPanelRef.current.contains(event.target as Node)
      ) {
        setIsFilterOpen(false)
      }
    }
    if (isFilterOpen) {
      document.addEventListener("mousedown", closeFilterOnOutsideClick)
    }
    return () => document.removeEventListener("mousedown", closeFilterOnOutsideClick)
  }, [isFilterOpen])

  const filterAppliedData = useMemo(() => {
    if (!filters) return data
    return data.filter((row) =>
      filters.every((filterConfig) => {
        const selected = filterValues[String(filterConfig.key)]
        if (!selected) return true
        return String(row[filterConfig.key]) === selected
      })
    )
  }, [data, filters, filterValues])

  const filteredData = useMemo(() => {
    if (!search || !searchQuery) return filterAppliedData
    const lowerSearchQuery = searchQuery.toLowerCase()
    return filterAppliedData.filter((row) =>
      search.filterKeys.some((key) => {
        const value = row[key]
        return (
          value !== null &&
          value !== undefined &&
          String(value).toLowerCase().includes(lowerSearchQuery)
        )
      })
    )
  }, [filterAppliedData, search, searchQuery])

  const totalPages = pagination
    ? Math.max(1, Math.ceil(filteredData.length / perPage))
    : 1

  const displayData = useMemo(() => {
    if (!pagination) return filteredData
    const start = (currentPage - 1) * perPage
    return filteredData.slice(start, start + perPage)
  }, [filteredData, pagination, currentPage, perPage])

  /**
   * 検索の文字を変え、1 ページ目に戻す
   */
  const changeSearchQuery = (query: string) => {
    setSearchQuery(query)
    setCurrentPage(1)
  }

  /**
   * 1 ページに出す件数を変え、1 ページ目に戻す
   */
  const changePerPage = (size: number) => {
    setPerPage(size)
    setCurrentPage(1)
  }

  /**
   * key の列の絞り込みの値を変え（空ならすべて）、1 ページ目に戻す
   */
  const changeFilterValue = (key: string, value: string) => {
    setFilterValues((prev) => ({ ...prev, [key]: value }))
    setCurrentPage(1)
  }

  /**
   * 絞り込みをすべて外し、1 ページ目に戻す
   */
  const resetFilters = () => {
    setFilterValues({})
    setCurrentPage(1)
  }

  const pageSizeOptions =
    pagination?.pageSizeOptions ?? DEFAULT_PAGE_SIZE_OPTIONS

  return (
    <div className="overflow-hidden rounded-xl border border-gray-200 bg-white dark:border-white/5 dark:bg-white/3">
      {hasToolbar && (
        <div className="flex flex-col items-start justify-between gap-4 border-b border-gray-100 px-5 py-4 sm:flex-row sm:items-center dark:border-white/5">
          {pagination ? (
            <div className="flex items-center gap-2">
              <span className="text-theme-sm text-gray-600 dark:text-gray-400">
                Show
              </span>
              <select
                className="rounded-lg border border-gray-300 bg-white px-2 py-1.5 text-sm text-gray-700 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-400"
                value={perPage}
                onChange={(e) => changePerPage(Number(e.target.value))}
              >
                {pageSizeOptions.map((size) => (
                  <option key={size} value={size}>
                    {size}
                  </option>
                ))}
              </select>
              <span className="text-theme-sm text-gray-600 dark:text-gray-400">
                entries
              </span>
            </div>
          ) : (
            <div />
          )}
          <div className="flex items-center gap-3">
            {search && (
              <div className="relative">
                <svg
                  className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={2}
                  viewBox="0 0 24 24"
                >
                  <path
                    d="m21 21-5.197-5.197m0 0A7.5 7.5 0 1 0 5.196 5.196a7.5 7.5 0 0 0 10.607 10.607Z"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
                <input
                  className="h-10 w-full rounded-lg border border-gray-300 bg-white pl-10 pr-4 text-sm text-gray-700 focus:border-brand-500 focus:outline-none dark:border-gray-700 dark:bg-gray-800 dark:text-gray-400 sm:w-[250px]"
                  placeholder={search.placeholder ?? "検索..."}
                  type="text"
                  value={searchQuery}
                  onChange={(e) => changeSearchQuery(e.target.value)}
                />
              </div>
            )}
            {filters && filters.length > 0 && (
              <div className="relative" ref={filterPanelRef}>
                <button
                  className={`flex h-10 items-center gap-2 rounded-lg border px-3 text-sm ${
                    activeFilterCount > 0
                      ? "border-brand-500 bg-brand-500/10 text-brand-500"
                      : "border-gray-300 bg-white text-gray-700 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-400"
                  }`}
                  onClick={() => setIsFilterOpen(!isFilterOpen)}
                >
                  <svg
                    className="h-4 w-4"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth={2}
                    viewBox="0 0 24 24"
                  >
                    <path
                      d="M12 3c2.755 0 5.455.232 8.083.678.533.09.917.556.917 1.096v1.044a2.25 2.25 0 0 1-.659 1.591l-5.432 5.432a2.25 2.25 0 0 0-.659 1.591v2.927a2.25 2.25 0 0 1-1.244 2.013L9.75 21v-6.568a2.25 2.25 0 0 0-.659-1.591L3.659 7.409A2.25 2.25 0 0 1 3 5.818V4.774c0-.54.384-1.006.917-1.096A48.32 48.32 0 0 1 12 3Z"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                  Filter
                  {activeFilterCount > 0 && (
                    <span className="flex h-5 w-5 items-center justify-center rounded-full bg-brand-500 text-xs text-white">
                      {activeFilterCount}
                    </span>
                  )}
                </button>

                {isFilterOpen && (
                  <div className="absolute right-0 top-12 z-50 w-64 rounded-lg border border-gray-200 bg-white p-4 shadow-lg dark:border-gray-700 dark:bg-gray-800">
                    <div className="mb-3 flex items-center justify-between">
                      <span className="text-sm font-medium text-gray-800 dark:text-white/90">
                        フィルタ
                      </span>
                      {activeFilterCount > 0 && (
                        <button
                          className="text-xs text-brand-500 hover:text-brand-600"
                          onClick={resetFilters}
                        >
                          リセット
                        </button>
                      )}
                    </div>
                    <div className="space-y-3">
                      {filters.map((filterConfig) => (
                        <div key={String(filterConfig.key)}>
                          <label className="mb-1 block text-xs font-medium text-gray-500 dark:text-gray-400">
                            {filterConfig.label}
                          </label>
                          <select
                            className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-700 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-400"
                            value={filterValues[String(filterConfig.key)] ?? ""}
                            onChange={(e) =>
                              changeFilterValue(
                                String(filterConfig.key),
                                e.target.value
                              )
                            }
                          >
                            <option value="">すべて</option>
                            {filterConfig.options.map((option) => (
                              <option key={option.value} value={option.value}>
                                {option.label}
                              </option>
                            ))}
                          </select>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      <div className="overflow-x-auto">
        <Table>
          <TableHeader className="border-b border-gray-100 dark:border-white/5">
            <TableRow>
              {columns.map((col) => (
                <TableCell
                  key={String(col.key ?? col.header)}
                  isHeader
                  className="px-5 py-3 text-start text-theme-xs font-medium whitespace-nowrap text-gray-500 dark:text-gray-400"
                >
                  {col.header}
                </TableCell>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody className="divide-y divide-gray-100 dark:divide-white/5">
            {displayData.map((row) => (
              <TableRow key={getRowKey(row)}>
                {columns.map((col) => (
                  <TableCell
                    key={String(col.key ?? col.header)}
                    className={
                      col.className ??
                      "px-5 py-4 text-theme-sm text-gray-500 dark:text-gray-400"
                    }
                  >
                    {col.render
                      ? col.render(row)
                      : col.key !== null && col.key !== undefined
                        ? String(row[col.key] ?? "")
                        : null}
                  </TableCell>
                ))}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      {displayData.length === 0 && emptyMessage && (
        <div className="px-5 py-12 text-center">{emptyMessage}</div>
      )}

      {pagination && (
        <div className="flex flex-col items-center justify-between gap-4 border-t border-gray-100 px-5 py-4 xl:flex-row dark:border-white/5">
          <span className="text-theme-sm text-gray-500 dark:text-gray-400">
            Showing{" "}
            {filteredData.length === 0
              ? 0
              : (currentPage - 1) * perPage + 1}{" "}
            to {Math.min(currentPage * perPage, filteredData.length)} of{" "}
            {filteredData.length} entries
          </span>
          <Pagination
            currentPage={currentPage}
            totalPages={totalPages}
            onPageChange={setCurrentPage}
          />
        </div>
      )}
    </div>
  )
}
