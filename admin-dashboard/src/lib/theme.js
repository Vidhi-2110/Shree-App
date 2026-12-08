import { useSyncExternalStore } from 'react'

// Light or dark: the "dark" class on <html> (index.css keys every dark colour off it). The choice is kept in this
// browser; index.html applies it before the first paint so the page never flashes the other theme.
const KEY = 'shree-theme'
const listeners = new Set()

const isDark = () => document.documentElement.classList.contains('dark')

export function setDark(dark) {
  document.documentElement.classList.toggle('dark', dark)
  try { localStorage.setItem(KEY, dark ? 'dark' : 'light') } catch { /* private mode: the choice lasts this visit */ }
  listeners.forEach((l) => l())
}

const subscribe = (l) => { listeners.add(l); return () => listeners.delete(l) }

// const [dark, setDark] = useDarkMode()
export function useDarkMode() {
  return [useSyncExternalStore(subscribe, isDark), setDark]
}
