'use client'

import React, { useMemo, useState } from 'react'
import { ArrowDown, ArrowUp, ChevronLeft, ChevronRight, Search } from 'lucide-react'
import { twMerge } from 'tailwind-merge'

import { EmptyState, Skeleton } from './Feedback'
import { IconButton } from './IconButton'
import { Input } from './Input'

export function Table({ className, children }: { className?: string; children: React.ReactNode }) {
  return (
    <div className="w-full overflow-x-auto rounded-lg border border-ink/10 bg-surface">
      <table className={twMerge('w-full border-collapse text-left text-sm text-ink', className)}>{children}</table>
    </div>
  )
}

export const TableHead = ({ children }: { children: React.ReactNode }) => (
  <thead className="border-b border-ink/10 bg-surface-muted/70 text-xs font-semibold uppercase tracking-wide text-text-secondary">
    {children}
  </thead>
)

export const TableBody = ({ children }: { children: React.ReactNode }) => (
  <tbody className="divide-y divide-ink/8">{children}</tbody>
)

export const TableRow = ({ className, children }: { className?: string; children: React.ReactNode }) => (
  <tr className={twMerge('transition-colors hover:bg-canvas', className)}>{children}</tr>
)

export const TableHeaderCell = ({ className, children }: { className?: string; children: React.ReactNode }) => (
  <th scope="col" className={twMerge('px-4 py-3 whitespace-nowrap', className)}>
    {children}
  </th>
)

export const TableCell = ({ className, children }: { className?: string; children: React.ReactNode }) => (
  <td className={twMerge('px-4 py-3 align-middle', className)}>{children}</td>
)

export function Pagination({
  page,
  totalPages,
  totalItems,
  onChange,
}: {
  page: number
  totalPages: number
  totalItems: number
  onChange: (next: number) => void
}) {
  return (
    <div className="flex items-center justify-between gap-4 pt-3 text-xs text-text-secondary tabular-nums">
      <span>
        Page <strong className="text-ink">{page}</strong> of <strong className="text-ink">{Math.max(1, totalPages)}</strong> ({totalItems} records)
      </span>
      <div className="flex items-center gap-1.5">
        <IconButton
          variant="neutral"
          aria-label="Previous page"
          disabled={page <= 1}
          onClick={() => onChange(page - 1)}
          className="size-9"
        >
          <ChevronLeft aria-hidden="true" size={16} />
        </IconButton>
        <IconButton
          variant="neutral"
          aria-label="Next page"
          disabled={page >= totalPages}
          onClick={() => onChange(page + 1)}
          className="size-9"
        >
          <ChevronRight aria-hidden="true" size={16} />
        </IconButton>
      </div>
    </div>
  )
}

export type ColumnDef<T> = {
  id: string
  header: string
  sortValue?: (row: T) => string | number
  cell: (row: T) => React.ReactNode
  className?: string
}

export function DataTable<T extends { id: string }>({
  rows,
  columns,
  searchPlaceholder = 'Search records…',
  searchFilter,
  filterSlot,
  pageSize = 6,
  loading = false,
  emptyTitle = 'No matching records',
  emptyDescription = 'Adjust your search or filters to see results.',
}: {
  rows: T[]
  columns: ColumnDef<T>[]
  searchPlaceholder?: string
  searchFilter?: (row: T, query: string) => boolean
  filterSlot?: React.ReactNode
  pageSize?: number
  loading?: boolean
  emptyTitle?: string
  emptyDescription?: string
}) {
  const [query, setQuery] = useState('')
  const [sort, setSort] = useState<{ id: string; dir: 'asc' | 'desc' } | null>(null)
  const [page, setPage] = useState(1)

  const processed = useMemo(() => {
    const q = query.trim().toLowerCase()
    const filtered = q && searchFilter ? rows.filter((r) => searchFilter(r, q)) : rows
    if (!sort) return filtered
    const col = columns.find((c) => c.id === sort.id)
    if (!col?.sortValue) return filtered
    return [...filtered].sort((a, b) => {
      const av = col.sortValue!(a)
      const bv = col.sortValue!(b)
      const cmp = typeof av === 'number' && typeof bv === 'number' ? av - bv : String(av).localeCompare(String(bv))
      return sort.dir === 'asc' ? cmp : -cmp
    })
  }, [rows, query, searchFilter, sort, columns])

  const totalPages = Math.max(1, Math.ceil(processed.length / pageSize))
  const safePage = Math.min(page, totalPages)
  const slice = processed.slice((safePage - 1) * pageSize, safePage * pageSize)

  const toggleSort = (id: string) => {
    setSort((prev) =>
      prev?.id === id ? { id, dir: prev.dir === 'asc' ? 'desc' : 'asc' } : { id, dir: 'asc' },
    )
    setPage(1)
  }

  return (
    <div className="flex flex-col gap-3">
      {(searchFilter || filterSlot) && (
        <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
          {searchFilter ? (
            <div className="relative w-full sm:max-w-xs">
              <Search aria-hidden="true" size={16} className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-text-muted" />
              <Input
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value)
                  setPage(1)
                }}
                placeholder={searchPlaceholder}
                className="pl-9"
              />
            </div>
          ) : (
            <div />
          )}
          {filterSlot && <div className="flex flex-wrap items-center gap-2">{filterSlot}</div>}
        </div>
      )}

      {loading ? (
        <div className="space-y-2 rounded-lg border border-ink/10 bg-surface p-4">
          {[0, 1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-10 w-full" />
          ))}
        </div>
      ) : slice.length === 0 ? (
        <EmptyState title={emptyTitle} description={emptyDescription} />
      ) : (
        <Table>
          <TableHead>
            <tr>
              {columns.map((col) => (
                <TableHeaderCell key={col.id} className={col.className}>
                  {col.sortValue ? (
                    <button
                      type="button"
                      onClick={() => toggleSort(col.id)}
                      className="inline-flex cursor-pointer items-center gap-1 font-semibold uppercase hover:text-ink"
                    >
                      {col.header}
                      {sort?.id === col.id &&
                        (sort.dir === 'asc' ? (
                          <ArrowUp aria-hidden="true" size={13} />
                        ) : (
                          <ArrowDown aria-hidden="true" size={13} />
                        ))}
                    </button>
                  ) : (
                    col.header
                  )}
                </TableHeaderCell>
              ))}
            </tr>
          </TableHead>
          <TableBody>
            {slice.map((row) => (
              <TableRow key={row.id}>
                {columns.map((col) => (
                  <TableCell key={col.id} className={col.className}>
                    {col.cell(row)}
                  </TableCell>
                ))}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}

      {!loading && processed.length > 0 && (
        <Pagination page={safePage} totalPages={totalPages} totalItems={processed.length} onChange={setPage} />
      )}
    </div>
  )
}
