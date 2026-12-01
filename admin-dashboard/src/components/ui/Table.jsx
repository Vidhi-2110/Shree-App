import { useMemo, useState } from 'react'
import { ChevronDown, ChevronUp, Search } from 'lucide-react'
import Loader from './Loader.jsx'
import EmptyState from './EmptyState.jsx'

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
        <table className="w-full text-left text-sm">
          <thead className="border-b border-slate-200 text-slate-500">
            <tr>
              {columns.map((c) => (
                <th key={c.key} className="px-3 py-2 font-medium">
                  {c.sortable ? (
                    <button onClick={() => toggleSort(c.key)} className="flex items-center gap-1 hover:text-slate-900">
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
              <tr key={row.id ?? i} onClick={onRowClick ? () => onRowClick(row) : undefined}
                className={`border-b border-slate-100 last:border-0 ${onRowClick ? 'cursor-pointer hover:bg-slate-50' : ''}`}>
                {columns.map((c) => (
                  <td key={c.key} className="px-3 py-2">{c.render ? c.render(row) : row[c.key]}</td>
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

      {sorted.length > pageSize && (
        <div className="flex items-center justify-between text-sm text-slate-500">
          <span>{sorted.length} results</span>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setPage(current - 1)} disabled={current === 1}
              className="rounded border border-slate-300 px-2 py-1 disabled:opacity-40"
            >Prev</button>
            <span>Page {current} of {pages}</span>
            <button
              onClick={() => setPage(current + 1)} disabled={current === pages}
              className="rounded border border-slate-300 px-2 py-1 disabled:opacity-40"
            >Next</button>
          </div>
        </div>
      )}
    </div>
  )
}
