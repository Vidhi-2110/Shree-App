import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import Card from '../components/ui/Card.jsx'
import Button from '../components/ui/Button.jsx'
import Loader from '../components/ui/Loader.jsx'
import { Input, Textarea } from '../components/ui/Input.jsx'
import {
  getSettings, updateProfile, changePassword, updatePersona, updateDisclaimer,
  updateHelplines, updateLimits, updateFilters,
} from '../services/endpoints.js'

const TABS = ['Persona', 'Disclaimer', 'Helplines', 'Limits', 'Content filters', 'Account']

// Runs a save function, refreshes the audit log, and shows Saved / the error.
function useSave(fn) {
  const qc = useQueryClient()
  return useMutation({ mutationFn: fn, onSuccess: () => qc.invalidateQueries({ queryKey: ['audit-log'] }) })
}

function Status({ mutation }) {
  if (mutation.isError) return <span className="text-sm text-red-600" role="alert">{mutation.error.message}</span>
  if (mutation.isSuccess) return <span className="text-sm text-green-600">Saved</span>
  return null
}

function SaveRow({ mutation }) {
  return (
    <div className="flex items-center gap-3">
      <Button type="submit" disabled={mutation.isPending}>Save</Button>
      <Status mutation={mutation} />
    </div>
  )
}

function PersonaForm({ initial }) {
  const [prompt, setPrompt] = useState(initial.systemPrompt)
  const save = useSave(updatePersona)
  return (
    <Card title="Shree persona (system prompt)" className="max-w-3xl">
      <form className="space-y-3" onSubmit={(e) => { e.preventDefault(); save.mutate({ systemPrompt: prompt }) }}>
        <Textarea
          label="System prompt" rows={10} required value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          hint="Defines how Shree speaks and behaves. Changes apply to new conversations."
        />
        <SaveRow mutation={save} />
      </form>
    </Card>
  )
}

function DisclaimerForm({ initial }) {
  const [text, setText] = useState(initial.text)
  const save = useSave(updateDisclaimer)
  return (
    <Card title="In-app disclaimer" className="max-w-3xl">
      <form className="space-y-3" onSubmit={(e) => { e.preventDefault(); save.mutate({ text }) }}>
        <Textarea
          label="Disclaimer text" rows={5} required value={text}
          onChange={(e) => setText(e.target.value)}
          hint="Shown to users inside the app."
        />
        <SaveRow mutation={save} />
      </form>
    </Card>
  )
}

function HelplinesForm({ initial }) {
  const [rows, setRows] = useState(initial)
  const save = useSave(updateHelplines)
  const edit = (i, key) => (e) => setRows(rows.map((r, idx) => (idx === i ? { ...r, [key]: e.target.value } : r)))

  return (
    <Card title="Emergency helplines" className="max-w-3xl">
      <form className="space-y-3" onSubmit={(e) => { e.preventDefault(); save.mutate(rows) }}>
        {rows.map((r, i) => (
          <div key={i} className="grid gap-2 sm:grid-cols-[1fr_9rem_8rem_auto] sm:items-end">
            <Input label={i === 0 ? 'Name' : undefined} aria-label="Name" required value={r.name} onChange={edit(i, 'name')} />
            <Input label={i === 0 ? 'Number' : undefined} aria-label="Number" required value={r.number} onChange={edit(i, 'number')} />
            <Input label={i === 0 ? 'Region' : undefined} aria-label="Region" value={r.region} onChange={edit(i, 'region')} />
            <Button type="button" variant="secondary" onClick={() => setRows(rows.filter((_, idx) => idx !== i))}>
              Remove
            </Button>
          </div>
        ))}
        <Button type="button" variant="secondary" onClick={() => setRows([...rows, { name: '', number: '', region: '' }])}>
          Add helpline
        </Button>
        <p className="text-xs text-slate-500">Check every number is correct and in service before saving. Users see these in emergencies.</p>
        <SaveRow mutation={save} />
      </form>
    </Card>
  )
}

function LimitsForm({ initial }) {
  const [form, setForm] = useState(initial)
  const save = useSave(updateLimits)
  const set = (k) => (e) => setForm({ ...form, [k]: Number(e.target.value) })
  return (
    <Card title="Message limits" className="max-w-lg">
      <form className="space-y-3" onSubmit={(e) => { e.preventDefault(); save.mutate(form) }}>
        <Input label="Max characters per message" type="number" min="1" required value={form.maxMessageLength} onChange={set('maxMessageLength')} />
        <Input label="Max messages per conversation" type="number" min="1" required value={form.maxMessagesPerConversation} onChange={set('maxMessagesPerConversation')} />
        <Input label="Cooldown between messages (seconds)" type="number" min="0" required value={form.cooldownSeconds} onChange={set('cooldownSeconds')} />
        <p className="text-xs text-slate-500">Daily message limits per plan are set under Plans &amp; Pricing.</p>
        <SaveRow mutation={save} />
      </form>
    </Card>
  )
}

const FILTER_LABELS = {
  selfHarm: 'Self-harm content',
  violence: 'Violence',
  sexualContent: 'Sexual content',
  hateSpeech: 'Hate speech',
  personalData: 'Personal data (phone numbers, addresses)',
}

function FiltersForm({ initial }) {
  const [filters, setFilters] = useState(initial)
  const save = useSave(updateFilters)
  return (
    <Card title="Content filters" className="max-w-lg">
      <form className="space-y-3" onSubmit={(e) => { e.preventDefault(); save.mutate(filters) }}>
        {Object.entries(FILTER_LABELS).map(([key, label]) => (
          <label key={key} className="flex items-center gap-2 text-sm">
            <input
              type="checkbox" checked={!!filters[key]}
              onChange={(e) => setFilters({ ...filters, [key]: e.target.checked })}
            />
            {label}
          </label>
        ))}
        <SaveRow mutation={save} />
      </form>
    </Card>
  )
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
    <div className="grid gap-6 lg:grid-cols-2">
      <Card title="Profile">
        <form className="space-y-3" onSubmit={(e) => { e.preventDefault(); saveProfile.mutate(form) }}>
          <Input label="Name" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          <Input label="Email" type="email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
          <SaveRow mutation={saveProfile} />
        </form>
      </Card>

      <Card title="Change password">
        <form className="space-y-3" onSubmit={submitPw}>
          <Input label="Current password" type="password" required value={pw.current} onChange={setPwField('current')} />
          <Input label="New password" type="password" required value={pw.next} onChange={setPwField('next')} />
          <Input label="Confirm new password" type="password" required value={pw.confirm} onChange={setPwField('confirm')} />
          {pwError && <p className="text-sm text-red-600" role="alert">{pwError}</p>}
          <div className="flex items-center gap-3">
            <Button type="submit" disabled={savePw.isPending}>Update password</Button>
            {!pwError && <Status mutation={savePw} />}
          </div>
        </form>
      </Card>
    </div>
  )
}

export default function Settings() {
  const [tab, setTab] = useState(TABS[0])
  const { data, isLoading } = useQuery({ queryKey: ['settings'], queryFn: getSettings })

  if (isLoading) return <Loader />

  return (
    <div className="space-y-6">
      <div className="flex gap-1 overflow-x-auto border-b border-slate-200">
        {TABS.map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`whitespace-nowrap px-4 py-2 text-sm ${
              tab === t ? 'border-b-2 border-indigo-600 font-medium text-indigo-700' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            {t}
          </button>
        ))}
      </div>

      {tab === 'Persona' && <PersonaForm initial={data.persona} />}
      {tab === 'Disclaimer' && <DisclaimerForm initial={data.disclaimer} />}
      {tab === 'Helplines' && <HelplinesForm initial={data.helplines} />}
      {tab === 'Limits' && <LimitsForm initial={data.limits} />}
      {tab === 'Content filters' && <FiltersForm initial={data.filters} />}
      {tab === 'Account' && <AccountForms profile={data.profile} />}
    </div>
  )
}
