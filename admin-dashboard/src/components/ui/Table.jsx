import { useMemo, useState } from 'react'
import { ChevronDown, ChevronUp, Search } from 'lucide-react'
import Loader from '@/components/ui/Loader'
import EmptyState from '@/components/ui/EmptyState'

// columns: [{ key, label, sortable?, render?(row) }]  (search covers every column's raw value)
export default function Table({
  columns, rows = [], loading = false,
  searchable = true, pageSize = 10, emptyTitle, emptyMessage, onRowClick,
}) {
  const [query, setQuery] = useState('')
  const [sort, setSort] = useState({ key: null, dir: 'asc' })
  const [page, setPage] = useState(1)

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return rows
    return rows.filter((r) => columns.some((c) => String(r[c.key] ?? '').toLowerCase().includes(q)))
  }, [rows, columns, query])

  const sorted = useMemo(() => {
    if (!sort.key) return filtered
    const factor = sort.dir === 'asc' ? 1 : -1
    return [...filtered].sort((a, b) => {
      const x = a[sort.key], y = b[sort.key]
      if (x == null) return 1
      if (y == null) return -1
      return (typeof x === 'number' && typeof y === 'number'
        ? x - y
        : String(x).localeCompare(String(y), undefined, { numeric: true })) * factor
    })
  }, [filtered, sort])

  const pages = Math.max(1, Math.ceil(sorted.length / pageSize))
  const current = Math.min(page, pages)
  const visible = sorted.slice((current - 1) * pageSize, current * pageSize)

  const toggleSort = (key) => {
    setSort((s) => (s.key === key ? { key, dir: s.dir === 'asc' ? 'desc' : 'asc' } : { key, dir: 'asc' }))
    setPage(1)
  }

  return (
    <div className="space-y-3">
      {searchable && (
        <div className="relative max-w-xs">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="search" placeholder="Search..." value={query}
            onChange={(e) => { setQuery(e.target.value); setPage(1) }}
            className="w-full rounded-md border border-slate-300 py-1.5 pl-9 pr-3 text-sm"
          />
        </div>
      )}

      <div className="overflow-x-auto">
        <table className="w-full border-separate border-spacing-y-2 text-left text-sm">
          <thead className="text-slate-400 dark:text-night-th">
            <tr>
              {columns.map((c) => (
                <th key={c.key} className="bg-table-head px-2.5 py-3 text-[11px] font-semibold uppercase tracking-wide first:rounded-l-2xl last:rounded-r-2xl">
                  {c.sortable ? (
                    <button onClick={() => toggleSort(c.key)} className="flex items-center gap-1 uppercase hover:text-slate-700 dark:hover:text-night-heading">
                      {c.label}
                      {sort.key === c.key && (sort.dir === 'asc' ? <ChevronUp size={14} /> : <ChevronDown size={14} />)}
                    </button>
                  ) : c.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {visible.map((row, i) => (
              <tr key={row.id ?? i} onClick={onRowClick ? () => onRowClick(row) : undefined} className={`group ${onRowClick ? 'cursor-pointer' : ''}`}>
                {columns.map((c) => (
                  <td key={c.key}
                    className={`border-y border-line bg-card px-2.5 py-3.5 transition-colors first:rounded-l-2xl first:border-l last:rounded-r-2xl last:border-r ${onRowClick ? 'group-hover:border-row-hover-line group-hover:bg-row-hover' : 'group-hover:bg-row-hover-soft'}`}>
                    {c.render ? c.render(row) : row[c.key]}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
        {loading && <Loader />}
        {!loading && visible.length === 0 && (
          <EmptyState
            title={emptyTitle}
            message={emptyMessage ?? (query ? 'No results match your search.' : undefined)}
          />
        )}
      </div>

      {sorted.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
          <span>Showing {(current - 1) * pageSize + 1}–{Math.min(current * pageSize, sorted.length)} of {sorted.length}</span>
          {pages > 1 && (
            <div className="flex items-center gap-1">
              <button onClick={() => setPage(current - 1)} disabled={current === 1} aria-label="Previous page"
                className="flex h-7 w-7 items-center justify-center rounded-full hover:bg-slate-100 disabled:opacity-30">‹</button>
              {Array.from({ length: pages }, (_, n) => n + 1)
                .filter((n) => n === 1 || n === pages || Math.abs(n - current) <= 1)
                .flatMap((n, idx, arr) => (idx > 0 && n - arr[idx - 1] > 1 ? ['…', n] : [n]))
                .map((n, idx) => (n === '…'
                  ? <span key={`gap${idx}`} className="px-1">…</span>
                  : (
                    <button key={n} onClick={() => setPage(n)} aria-current={n === current ? 'page' : undefined}
                      className={`flex h-7 w-7 items-center justify-center rounded-full ${n === current ? 'bg-brand-navy font-semibold text-on-navy' : 'hover:bg-slate-100'}`}>{n}</button>
                  )))}
              <button onClick={() => setPage(current + 1)} disabled={current === pages} aria-label="Next page"
                className="flex h-7 w-7 items-center justify-center rounded-full hover:bg-slate-100 disabled:opacity-30">›</button>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
