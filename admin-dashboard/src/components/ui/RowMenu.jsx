import { useEffect, useRef, useState } from 'react'
import { ChevronDown } from 'lucide-react'

// An "Actions ▾" button that opens a small menu of row actions. items: [{ label, hint?, onClick, danger? }]
// hint = one line under the label saying what the action does.
// The menu is fixed-positioned so a table's scroll area never clips it.
export default function RowMenu({ items, label = 'Actions', text = 'Actions' }) {
  const btn = useRef(null)
  const [pos, setPos] = useState(null)

  useEffect(() => {
    if (!pos) return
    const close = () => setPos(null)
    const onKey = (e) => e.key === 'Escape' && close()
    document.addEventListener('mousedown', close)
    document.addEventListener('keydown', onKey)
    window.addEventListener('scroll', close, true)
    window.addEventListener('resize', close)
    return () => {
      document.removeEventListener('mousedown', close)
      document.removeEventListener('keydown', onKey)
      window.removeEventListener('scroll', close, true)
      window.removeEventListener('resize', close)
    }
  }, [pos])

  if (!items.length) return null
  const toggle = () => {
    if (pos) return setPos(null)
    const r = btn.current.getBoundingClientRect()
    const height = items.length * 58 + 8
    setPos({ right: window.innerWidth - r.right, top: r.bottom + height > window.innerHeight ? r.top - height - 4 : r.bottom + 4 })
  }

  return (
    <>
      <button ref={btn} type="button" aria-label={label} aria-haspopup="menu" aria-expanded={!!pos} onClick={toggle}
        className="inline-flex items-center gap-1 whitespace-nowrap rounded-md border border-slate-300 bg-card px-2.5 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50">
        {text} <ChevronDown size={14} />
      </button>
      {pos && (
        <div role="menu" onMouseDown={(e) => e.stopPropagation()} style={{ position: 'fixed', right: pos.right, top: pos.top, zIndex: 40, width: '17rem' }}
          className="rounded-lg border border-slate-200 bg-popover py-1 shadow-lg">
          {items.map((it) => (
            <button key={it.label} role="menuitem" type="button"
              onClick={() => { setPos(null); it.onClick() }}
              className={`block w-full px-3 py-2 text-left text-sm hover:bg-slate-50 ${it.danger ? 'text-red-600 [&>span:last-child:not(:first-child)]:text-red-400' : 'text-slate-700'}`}>
              <span className="block font-medium">{it.label}</span>
              {it.hint && <span className="block text-xs font-normal text-slate-500">{it.hint}</span>}
            </button>
          ))}
        </div>
      )}
    </>
  )
}
