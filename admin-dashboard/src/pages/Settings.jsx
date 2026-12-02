import { useRef, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import Card from '../components/ui/Card.jsx'
import Button from '../components/ui/Button.jsx'
import Modal from '../components/ui/Modal.jsx'
import Loader from '../components/ui/Loader.jsx'
import { Input, Textarea } from '../components/ui/Input.jsx'
import { changePassword, getSettings, publishTerms, saveSetting, updateProfile } from '../services/endpoints.js'
import { markdownToHtml } from '../utils/markdown.js'
import { dateTime, num } from '../utils/format.js'
import { canChange } from '../utils/roles.js'
import { useAuth } from '../context/AuthContext.jsx'

const same = (a, b) => JSON.stringify(a) === JSON.stringify(b)

function Section({ title, children }) {
  return (
    <section className="space-y-3">
      <h2 className="text-lg font-semibold">{title}</h2>
      <div className="grid items-start gap-4 lg:grid-cols-2">{children}</div>
    </section>
  )
}

// One setting card. It saves on its own, needs a reason, and shows who changed it last.
// fields(draft, set) renders the inputs; set(patch) merges into the draft.
function SettingCard({ cardKey, title, desc, data, wide = false, fields, extraInvalidate = [], readOnly = false }) {
  const qc = useQueryClient()
  const [draft, setDraft] = useState(data.value)
  const [reason, setReason] = useState('')
  const dirty = !same(draft, data.value)
  const save = useMutation({
    mutationFn: () => saveSetting(cardKey, draft, reason),
    onSuccess: (saved) => {
      for (const k of ['settings', 'audit-log', ...extraInvalidate]) qc.invalidateQueries({ queryKey: [k] })
      setDraft(saved.value) // what the backend kept (trimmed, checked)
      setReason('')
    },
  })
  const set = (patch) => { save.reset(); setDraft({ ...draft, ...patch }) }
  const validReason = reason.trim().length >= 5 && reason.trim().length <= 500

  return (
    <Card className={wide ? 'lg:col-span-2' : ''}>
      <form className="space-y-3" onSubmit={(e) => { e.preventDefault(); if (dirty && validReason) save.mutate() }}>
        <div className="flex flex-wrap items-start justify-between gap-x-4">
          <div>
            <h3 className="text-sm font-semibold text-slate-800">{title}</h3>
            {desc && <p className="text-xs text-slate-500">{desc}</p>}
          </div>
          <p className="text-xs text-slate-400">Last changed by {data.by} · {dateTime(data.at)}</p>
        </div>
        <fieldset disabled={readOnly} className="min-w-0 space-y-3 border-0 p-0">{fields(draft, set)}</fieldset>
        {dirty && !readOnly && (
          <Textarea label="Reason (5–500 characters, kept in the audit log)" required rows={2} minLength={5} maxLength={500}
            value={reason} onChange={(e) => setReason(e.target.value)} />
        )}
        {readOnly ? <p className="text-xs text-slate-500">View only. You can't change this.</p> : (
        <div className="flex items-center gap-3">
          <Button type="submit" disabled={!dirty || !validReason || save.isPending}>Save</Button>
          {save.isError && <span role="alert" className="text-sm text-red-600">{save.error.message}</span>}
          {save.isSuccess && !dirty && <span className="text-sm text-green-600">Saved. It is live in the app.</span>}
        </div>)}
      </form>
    </Card>
  )
}

const Toggle = ({ checked, onChange, label, hint }) => (
  <label className="flex cursor-pointer items-start gap-3">
    <input type="checkbox" className="mt-1 h-4 w-4" checked={checked} onChange={(e) => onChange(e.target.checked)} />
    <span><span className="block text-sm font-medium">{label}</span>{hint && <span className="block text-xs text-slate-500">{hint}</span>}</span>
  </label>
)

const Hint = ({ children }) => <p className="text-xs text-slate-500">{children}</p>

// ---- picture upload: square JPEG, PNG or WebP, minimum size, up to 2 MB, checked before it is used ----
function Picture({ label, min, value, onChange, round }) {
  const input = useRef(null)
  const [error, setError] = useState('')
  const pick = async (e) => {
    const file = e.target.files[0]
    e.target.value = ''
    if (!file) return
    setError('')
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) return setError('Use a JPEG, PNG or WebP picture.')
    if (file.size > 2 * 1024 * 1024) return setError('The picture is bigger than 2 MB.')
    const url = await new Promise((res) => { const r = new FileReader(); r.onload = () => res(r.result); r.readAsDataURL(file) })
    const img = new Image()
    img.onload = () => {
      if (img.width !== img.height) return setError(`The picture must be square (this one is ${img.width} × ${img.height}).`)
      if (img.width < min) return setError(`The picture must be at least ${min} × ${min} pixels (this one is ${img.width}).`)
      onChange(url)
    }
    img.onerror = () => setError('That file could not be read as a picture.')
    img.src = url
  }
  return (
    <div className="space-y-1.5">
      <p className="text-sm font-medium text-slate-700">{label}</p>
      {value
        ? <img src={value} alt={label} className={`h-20 w-20 object-cover ${round ? 'rounded-full' : 'rounded-lg'}`} />
        : <div className={`flex h-20 w-20 items-center justify-center bg-slate-100 text-xs text-slate-400 ${round ? 'rounded-full' : 'rounded-lg'}`}>none yet</div>}
      <input ref={input} type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={pick} />
      <Button type="button" variant="secondary" onClick={() => input.current.click()}>Upload new picture…</Button>
      <Hint>Square JPEG, PNG or WebP, at least {min} × {min} pixels, up to 2 MB. It is checked first, then live in the app after you save.</Hint>
      {error && <p role="alert" className="text-xs text-red-600">{error}</p>}
    </div>
  )
}

// ---- Terms and Privacy ----
function TermsCard({ terms, readOnly }) {
  const qc = useQueryClient()
  const cur = terms.current
  const [text, setText] = useState({ terms: cur.terms, privacy: cur.privacy })
  const [preview, setPreview] = useState(null) // 'terms' | 'privacy'
  const [publishing, setPublishing] = useState(false)
  const [form, setForm] = useState({ reason: '', sure: false, emailUsers: false })
  const changed = text.terms !== cur.terms || text.privacy !== cur.privacy
  const job = terms.emailJob

  const publish = useMutation({
    mutationFn: () => publishTerms({ ...text, reason: form.reason, emailUsers: form.emailUsers }),
    onSuccess: () => { for (const k of ['settings', 'audit-log']) qc.invalidateQueries({ queryKey: [k] }); setPublishing(false) },
  })

  return (
    <Card className="lg:col-span-2">
      <div className="mb-3 flex flex-wrap items-start justify-between gap-x-4">
        <div>
          <h3 className="text-sm font-semibold text-slate-800">Terms and Privacy</h3>
          <p className="text-xs text-slate-500">The text on the consent screen and on the app's Terms and Privacy pages. Markdown: # heading, - list, **bold**. Publishing makes a new version.</p>
        </div>
        <p className="text-xs text-slate-400">Version {cur.version} · published by {cur.publishedBy} · {dateTime(cur.at)}</p>
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        {[['terms', 'Terms of Service', '/legal/terms on the app API'], ['privacy', 'Privacy Policy', '/legal/privacy on the app API']].map(([k, label, path]) => (
          <div key={k}>
            <div className="mb-1 flex items-center justify-between">
              <span className="text-sm font-medium text-slate-700">{label}</span>
              <span className="flex items-center gap-2 text-xs text-slate-400">{path}<Button type="button" variant="secondary" onClick={() => setPreview(k)}>Preview</Button></span>
            </div>
            <textarea aria-label={label} rows={14} value={text[k]} onChange={(e) => setText({ ...text, [k]: e.target.value })}
              readOnly={readOnly} className="w-full rounded-md border border-slate-300 px-3 py-2 font-mono text-xs" />
          </div>
        ))}
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-3">
        <Button type="button" disabled={!changed || readOnly} onClick={() => { setForm({ reason: '', sure: false, emailUsers: false }); publish.reset(); setPublishing(true) }}>Publish new version…</Button>
        {!changed && <span className="text-xs text-slate-500">Edit a text to publish a new version. A published version is never changed.</span>}
      </div>

      {job && (
        <div className="mt-4 rounded-lg border border-slate-200 p-3 text-sm">
          <p className="font-medium">Emailing "What's changed" for version {job.version}</p>
          <div className="mt-2 h-2 overflow-hidden rounded-full bg-slate-100">
            <div className="h-full bg-indigo-500" style={{ width: `${(job.sent / job.total) * 100}%` }} />
          </div>
          <p className="mt-1 text-xs text-slate-500">
            {num(job.sent)} of {num(job.total)} sent · 1,500 a day
            {job.sent < job.total ? ` · about ${Math.ceil((job.total - job.sent) / 1500)} more day${job.total - job.sent > 1500 ? 's' : ''}` : ' · done'}
          </p>
        </div>
      )}
      {terms.history.length > 0 && (
        <details className="mt-4 text-sm">
          <summary className="cursor-pointer text-slate-600">Earlier versions ({terms.history.length})</summary>
          <ul className="mt-2 space-y-1 text-xs text-slate-500">
            {terms.history.map((h) => <li key={h.version}>{h.version} · published by {h.publishedBy} · {dateTime(h.at)}</li>)}
          </ul>
        </details>
      )}

      <Modal open={!!preview} onClose={() => setPreview(null)} title={preview === 'terms' ? 'Terms of Service' : 'Privacy Policy'}>
        {preview && <div className="max-h-96 space-y-2 overflow-y-auto text-sm [&_blockquote]:border-l-4 [&_blockquote]:border-amber-400 [&_blockquote]:bg-amber-50 [&_blockquote]:px-3 [&_blockquote]:py-1 [&_h1]:text-lg [&_h1]:font-semibold [&_h2]:font-semibold [&_ul]:list-disc [&_ul]:pl-5"
          dangerouslySetInnerHTML={{ __html: markdownToHtml(text[preview]) }} />}
      </Modal>

      <Modal open={publishing} onClose={() => setPublishing(false)} title="Publish a new version">
        <form className="space-y-3" onSubmit={(e) => { e.preventDefault(); publish.mutate() }}>
          <Textarea label="Reason (kept in the audit log)" required rows={2} minLength={5} value={form.reason} onChange={(e) => setForm({ ...form, reason: e.target.value })} />
          <Toggle checked={form.emailUsers} onChange={(v) => setForm({ ...form, emailUsers: v })} label="Email every user “What's changed”"
            hint="Sent 1,500 a day, so a large user base takes several days. Progress shows here." />
          <Toggle checked={form.sure} onChange={(v) => setForm({ ...form, sure: v })} label="I understand a published version is never changed afterwards" />
          {publish.isError && <p role="alert" className="text-sm text-red-600">{publish.error.message}</p>}
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="secondary" onClick={() => setPublishing(false)}>Cancel</Button>
            <Button type="submit" disabled={publish.isPending || !form.sure || form.reason.trim().length < 5}>Publish</Button>
          </div>
        </form>
      </Modal>
    </Card>
  )
}

// ---- your own admin account ----
function useSave(fn) {
  const qc = useQueryClient()
  return useMutation({ mutationFn: fn, onSuccess: () => qc.invalidateQueries({ queryKey: ['audit-log'] }) })
}
function SaveStatus({ m }) {
  if (m.isError) return <span className="text-sm text-red-600" role="alert">{m.error.message}</span>
  return m.isSuccess ? <span className="text-sm text-green-600">Saved</span> : null
}
function AccountForms({ profile }) {
  const [form, setForm] = useState(profile)
  const saveProfile = useSave(updateProfile)
  const [pw, setPw] = useState({ current: '', next: '', confirm: '' })
  const [pwError, setPwError] = useState('')
  const savePw = useSave(() => changePassword({ currentPassword: pw.current, newPassword: pw.next }))
  const setPwField = (k) => (e) => setPw({ ...pw, [k]: e.target.value })
  const submitPw = (e) => {
    e.preventDefault()
    if (pw.next.length < 8) return setPwError('New password must be at least 8 characters.')
    if (pw.next !== pw.confirm) return setPwError('Passwords do not match.')
    setPwError('')
    savePw.mutate(undefined, { onSuccess: () => setPw({ current: '', next: '', confirm: '' }) })
  }
  return (
    <>
      <Card title="Profile">
        <form className="space-y-3" onSubmit={(e) => { e.preventDefault(); saveProfile.mutate(form) }}>
          <Input label="Name" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          <Input label="Email" type="email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
          <div className="flex items-center gap-3"><Button type="submit" disabled={saveProfile.isPending}>Save</Button><SaveStatus m={saveProfile} /></div>
        </form>
      </Card>
      <Card title="Change password">
        <form className="space-y-3" onSubmit={submitPw}>
          <Input label="Current password" type="password" required value={pw.current} onChange={setPwField('current')} />
          <Input label="New password" type="password" required value={pw.next} onChange={setPwField('next')} />
          <Input label="Confirm new password" type="password" required value={pw.confirm} onChange={setPwField('confirm')} />
          {pwError && <p className="text-sm text-red-600" role="alert">{pwError}</p>}
          <div className="flex items-center gap-3"><Button type="submit" disabled={savePw.isPending}>Update password</Button>{!pwError && <SaveStatus m={savePw} />}</div>
        </form>
      </Card>
    </>
  )
}

export default function Settings() {
  const { user } = useAuth()
  const readOnly = !canChange(user, 'settings') // Settings: view only
  const { data, isLoading } = useQuery({ queryKey: ['settings'], queryFn: getSettings })
  if (isLoading) return <Loader />
  const c = data.cards
  const card = (cardKey, props) => <SettingCard key={cardKey} cardKey={cardKey} data={c[cardKey]} readOnly={readOnly} {...props} />

  return (
    <div className="space-y-8">
      <div role="note" className="rounded-lg border border-yellow-200 bg-yellow-50 px-4 py-3 text-sm text-yellow-800">
        A change reaches the app at once. Turning maintenance on closes every open chat. Each card saves on its own, with a reason.
      </div>

      <Section title="The app">
        {card('appVersion', {
          title: 'App version', wide: true,
          desc: "Per platform: the oldest allowed version (older apps must update; older than the newest may be asked, not forced) and the newest. It is checked when the app starts.",
          fields: (d, set) => (
            <div className="grid gap-3 sm:grid-cols-2">
              {[['android', 'Android'], ['ios', 'iPhone']].map(([k, label]) => (
                <div key={k} className="space-y-3">
                  <Input label={`${label}: newest version`} value={d[k].newest} onChange={(e) => set({ [k]: { ...d[k], newest: e.target.value } })} />
                  <Input label={`${label}: oldest version allowed`} value={d[k].oldest} onChange={(e) => set({ [k]: { ...d[k], oldest: e.target.value } })} />
                  <Hint>Older apps must update before they can be used.</Hint>
                  <Input label={`${label}: store link`} placeholder="optional" value={d[k].storeLink} onChange={(e) => set({ [k]: { ...d[k], storeLink: e.target.value } })} />
                  <Hint>https://… Where the update button sends people.</Hint>
                </div>
              ))}
            </div>
          ),
        })}
        {card('features', {
          title: 'App features', desc: 'Switches in the app: report a message, voice input.',
          fields: (d, set) => (
            <div className="space-y-3">
              <Toggle checked={d.reportMessage} onChange={(v) => set({ reportMessage: v })} label="Report a message" hint="Users can report one of Shree's messages." />
              <Toggle checked={d.voiceInput} onChange={(v) => set({ voiceInput: v })} label="Voice input" hint="The microphone in the message box." />
            </div>
          ),
        })}
        {card('maintenance', {
          title: 'Maintenance', desc: "On every app call it answers 'back soon', the app shows its maintenance screen, and open chats close at once.",
          fields: (d, set) => <Toggle checked={d.on} onChange={(v) => set({ on: v })} label="Maintenance on" hint="The app shows its own maintenance screen." />,
        })}
        {card('shareText', {
          title: 'Share text', desc: 'The text when a user shares the app.',
          fields: (d, set) => (
            <>
              <Textarea label="Share text" rows={3} value={d.text} onChange={(e) => set({ text: e.target.value })} />
              <Hint>Must contain {'{link}'}, which becomes the store link.</Hint>
            </>
          ),
        })}
        {card('supportEmail', {
          title: 'Support email', desc: "'Contact support' in Settings and on the suspended-account message.",
          fields: (d, set) => (
            <>
              <Input label="Support email" type="email" value={d.email} onChange={(e) => set({ email: e.target.value })} />
              <Hint>Left empty: no 'Contact support' button.</Hint>
            </>
          ),
        })}
      </Section>

      <Section title="Shree">
        {card('shreeProfile', {
          title: "Shree's profile", wide: true, desc: "Shree's name, label, bio and pictures in the app (display only: her replies come from the persona).",
          fields: (d, set) => (
            <div className="space-y-4">
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                <Input label="Name" value={d.name} onChange={(e) => set({ name: e.target.value })} />
                <Input label="Label under the name" value={d.label} onChange={(e) => set({ label: e.target.value })} />
                <Input label="About her" value={d.about} onChange={(e) => set({ about: e.target.value })} />
                <Input label="Hometown" value={d.hometown} onChange={(e) => set({ hometown: e.target.value })} />
              </div>
              <div className="grid gap-6 sm:grid-cols-2">
                <Picture label="Small round picture" min={192} round value={d.smallPicture} onChange={(v) => set({ smallPicture: v })} />
                <Picture label="Profile photo" min={720} value={d.profilePhoto} onChange={(v) => set({ profilePhoto: v })} />
              </div>
            </div>
          ),
        })}
      </Section>

      <Section title="Chat and limits">
        {card('messagesPerMinute', {
          title: 'Messages per minute', desc: 'Most messages one user may send per minute.',
          fields: (d, set) => (
            <>
              <Input label="Messages per minute" type="number" min="1" max="120" value={d.value} onChange={(e) => set({ value: e.target.value })} />
              <Hint>1–120 per minute.</Hint>
            </>
          ),
        })}
        {card('longestWait', {
          title: 'Longest reply wait', desc: 'The longest Shree waits while the user keeps typing (at least the reply wait).',
          fields: (d, set) => (
            <>
              <Input label="Longest wait while typing" type="number" min="1000" max="30000" value={d.ms} onChange={(e) => set({ ms: e.target.value })} />
              <Hint>1000 = 1 second · 1000–30000 milliseconds.</Hint>
            </>
          ),
        })}
        {card('replyWait', {
          title: 'Reply wait', desc: 'How long Shree waits after the user\'s last message before answering them together.',
          fields: (d, set) => (
            <>
              <Input label="Wait after the last message" type="number" min="400" max="10000" value={d.ms} onChange={(e) => set({ ms: e.target.value })} />
              <Hint>1000 = 1 second · 400–10000 milliseconds.</Hint>
            </>
          ),
        })}
      </Section>

      <Section title="Money">
        {card('awsBudget', {
          title: 'AWS budget', desc: "The most AWS should cost in a month (admin panel only, not the app). The AWS cost screen warns when the month's forecast passes the alert level.",
          extraInvalidate: ['aws-cost'],
          fields: (d, set) => (
            <div className="grid gap-3 sm:grid-cols-2">
              <Input label="Production: monthly budget" type="number" min="1" value={d.production} onChange={(e) => set({ production: e.target.value })} />
              <Input label="Staging: monthly budget" type="number" min="1" value={d.staging} onChange={(e) => set({ staging: e.target.value })} />
              <Hint>Whole US dollars · 1–100000 US dollars a month.</Hint><span />
              <Input label="Alert at" type="number" min="1" max="100" value={d.alertPct} onChange={(e) => set({ alertPct: e.target.value })} />
              <Hint>Warn when the forecast passes this share of the budget · 1–100 %. The same budget is on AWS Cost.</Hint>
            </div>
          ),
        })}
        {card('payments', {
          title: 'Payments', desc: 'How people pay on Android (iPhones always use Apple\'s in-app purchase).',
          fields: (d, set) => (
            <Toggle checked={d.razorpayOnAndroid} onChange={(v) => set({ razorpayOnAndroid: v })} label="Our checkout (Razorpay) on Android"
              hint="On: Google's choice screen offers Google Play or our checkout (UPI, cards). Off: Google Play only. Takes effect at once, no app update." />
          ),
        })}
      </Section>

      <section className="space-y-3">
        <h2 className="text-lg font-semibold">Terms and Privacy</h2>
        <div className="grid gap-4 lg:grid-cols-2"><TermsCard terms={data.terms} readOnly={readOnly} /></div>
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-semibold">Your account</h2>
        <div className="grid items-start gap-4 lg:grid-cols-2"><AccountForms profile={data.account.profile} /></div>
      </section>

      <p className="text-xs text-slate-500">Not here: the reply model is per plan (Plans &amp; Passes); the fallback and memory models are server settings.</p>
    </div>
  )
}
