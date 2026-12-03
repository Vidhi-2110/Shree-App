// Tiny Markdown to HTML for the Terms / Privacy preview: # headings, - lists, **bold**, paragraphs.
// Everything is escaped first, so the result is safe to render.
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
const inline = (s) => esc(s).replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')

export function markdownToHtml(md) {
  const out = []
  let list = false
  const close = () => { if (list) { out.push('</ul>'); list = false } }
  for (const raw of md.split('\n')) {
    const line = raw.trim()
    const h = /^(#{1,3})\s+(.*)$/.exec(line)
    const li = /^[-*]\s+(.*)$/.exec(line)
    if (h) { close(); out.push(`<h${h[1].length}>${inline(h[2])}</h${h[1].length}>`) }
    else if (li) { if (!list) { out.push('<ul>'); list = true } out.push(`<li>${inline(li[1])}</li>`) }
    else if (line.startsWith('>')) { close(); out.push(`<blockquote>${inline(line.replace(/^>\s?/, ''))}</blockquote>`) }
    else if (!line) close()
    else { close(); out.push(`<p>${inline(line)}</p>`) }
  }
  close()
  return out.join('')
}
