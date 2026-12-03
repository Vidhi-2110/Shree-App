import { useState } from 'react'
import Card from '@/components/ui/Card'
import Button from '@/components/ui/Button'
import { dateTime } from '@/lib/format'
import TermsPublishDialog from '@/features/settings/components/TermsPublishDialog'
import TermsPreviewDialog from '@/features/settings/components/TermsPreviewDialog'
import TermsEmailProgress from '@/features/settings/components/TermsEmailProgress'

const TEXTS = [['terms', 'Terms of Service', '/legal/terms on the app API'], ['privacy', 'Privacy Policy', '/legal/privacy on the app API']]

// Terms and Privacy: edit both texts, preview them, publish a new version (owners only). Published versions are never
// changed, so every consent points at the exact text agreed to.
export default function TermsCard({ terms, canPublish }) {
  const cur = terms.current
  const [text, setText] = useState({ terms: cur.terms, privacy: cur.privacy })
  const [preview, setPreview] = useState(null) // 'terms' | 'privacy'
  const [publishing, setPublishing] = useState(false)
  const changed = text.terms.trim() !== cur.terms.trim() || text.privacy.trim() !== cur.privacy.trim()

  return (
    <Card className="lg:col-span-2">
      <div className="mb-3 flex flex-wrap items-start justify-between gap-x-4">
        <div>
          <h3 className="text-sm font-semibold text-slate-800">Terms and Privacy</h3>
          <p className="text-xs text-slate-500">The text on the consent screen and on the app&apos;s Terms and Privacy pages. Markdown: # heading, - list, **bold**. Publishing makes a new version.</p>
        </div>
        <p className="text-xs text-slate-400">Version {cur.version} · published by {cur.publishedBy} · {dateTime(cur.at)}</p>
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        {TEXTS.map(([k, label, path]) => (
          <div key={k}>
            <div className="mb-1 flex items-center justify-between">
              <span className="text-sm font-medium text-slate-700">{label}</span>
              <span className="flex items-center gap-2 text-xs text-slate-400">{path}<Button type="button" variant="secondary" onClick={() => setPreview(k)}>Preview</Button></span>
            </div>
            <textarea aria-label={label} rows={14} maxLength={25000} value={text[k]} onChange={(e) => setText({ ...text, [k]: e.target.value })}
              readOnly={!canPublish} className="w-full rounded-md border border-slate-300 px-3 py-2 font-mono text-xs" />
          </div>
        ))}
      </div>
      {canPublish ? (
        <div className="mt-3 flex flex-wrap items-center gap-3">
          <Button type="button" disabled={!changed} onClick={() => setPublishing(true)}>Publish new version…</Button>
          {!changed && <span className="text-xs text-slate-500">Edit a text to publish a new version. A published version is never changed.</span>}
        </div>
      ) : <p className="mt-3 text-xs text-slate-500">Only an owner can publish a new version.</p>}

      {terms.notice && <TermsEmailProgress version={cur.version} notice={terms.notice} />}
      {terms.history.length > 0 && (
        <details className="mt-4 text-sm">
          <summary className="cursor-pointer text-slate-600">Earlier versions ({terms.history.length})</summary>
          <ul className="mt-2 space-y-1 text-xs text-slate-500">
            {terms.history.map((h) => <li key={h.version}>{h.version} · published by {h.publishedBy} · {dateTime(h.at)}</li>)}
          </ul>
        </details>
      )}

      <TermsPreviewDialog which={preview} text={text} onClose={() => setPreview(null)} />
      {publishing && <TermsPublishDialog text={text} accounts={terms.accounts} onClose={() => setPublishing(false)} />}
    </Card>
  )
}
