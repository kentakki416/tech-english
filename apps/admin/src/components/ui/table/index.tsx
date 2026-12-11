import { ReactNode } from "react"

interface TableProps {
  children: ReactNode;
  className?: string;
}

interface TableHeaderProps {
  children: ReactNode;
  className?: string;
}

interface TableBodyProps {
  children: ReactNode;
  className?: string;
}

interface TableRowProps {
  children: ReactNode;
  className?: string;
}

interface TableCellProps {
  children: ReactNode;
  isHeader?: boolean;
  className?: string;
}

/**
 * 表の table 要素。幅いっぱいに広げる
 */
function Table({ children, className }: TableProps) {
  return <table className={`min-w-full  ${className}`}>{children}</table>
}

/**
 * 表の見出しの行をまとめる thead 要素
 */
function TableHeader({ children, className }: TableHeaderProps) {
  return <thead className={className}>{children}</thead>
}

/**
 * 表の本体の行をまとめる tbody 要素
 */
function TableBody({ children, className }: TableBodyProps) {
  return <tbody className={className}>{children}</tbody>
}

/**
 * 表の行（tr 要素）
 */
function TableRow({ children, className }: TableRowProps) {
  return <tr className={className}>{children}</tr>
}

/**
 * 表のセル。isHeader なら th、それ以外は td にする
 */
function TableCell({
  children,
  isHeader = false,
  className,
}: TableCellProps) {
  const CellTag = isHeader ? "th" : "td"
  return <CellTag className={` ${className}`}>{children}</CellTag>
}

export { Table, TableHeader, TableBody, TableRow, TableCell }
export { default as DataTable } from "./DataTable"
export type { Column, FilterConfig } from "./DataTable"
