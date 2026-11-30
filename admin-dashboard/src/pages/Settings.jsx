import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import Card from '../components/ui/Card.jsx'
import Table from '../components/ui/Table.jsx'
import Button from '../components/ui/Button.jsx'
import Loader from '../components/ui/Loader.jsx'
import Modal from '../components/ui/Modal.jsx'
import ConfirmModal from '../components/ui/ConfirmModal.jsx'
import { Input } from '../components/ui/Input.jsx'
import {
  getSettings, updateProfile, changePassword, updateConfig, updateNotifications,
  getApiKeys, createApiKey, revokeApiKey,
} from '../services/endpoints.js'
import { dateTime } from '../utils/format.js'

const TABS = ['Profile', 'Password', 'App config', 'API keys', 'Notifications']

function Status({ mutation }) {
  if (mutation.isError) return <span className="text-sm text-red-600" role="alert">{mutation.error.message}</span>
  if (mutation.isSuccess) return <span className="text-sm text-green-600">Saved</span>
  return null
}

function ProfileForm({ initial }) {
  const [form, setForm] = useState(initial)
  const save = useMutation({ mutationFn: updateProfile })
  return (
    <Card title="Profile" className="max-w-lg">
      <form className="space-y-3" onSubmit={(e) => { e.preventDefault(); save.mutate(form) }}>
        <Input label="Name" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
        <Input label="Email" type="email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
        <div className="flex items-center gap-3"><Button type="submit" disabled={save.isPending}>Save</Button><Status mutation={save} /></div>
      </form>
    </Card>
  )
}

function PasswordForm() {
  const [form, setForm] = useState({ current: '', next: '', confirm: '' })
  const [error, setError] = useState('')
  const save = useMutation({
    mutationFn: () => changePassword({ currentPassword: form.current, newPassword: form.next }),
    onSuccess: () => setForm({ current: '', next: '', confirm: '' }),
  })
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value })

  const submit = (e) => {
    e.preventDefault()
    if (form.next.length < 8) return setError('New password must be at least 8 characters.')
    if (form.next !== form.confirm) return setError('Passwords do not match.')
    setError('')
    save.mutate()
  }

  return (
    <Card title="Change password" className="max-w-lg">
      <form className="space-y-3" onSubmit={submit}>
        <Input label="Current password" type="password" required value={form.current} onChange={set('current')} />
        <Input label="New password" type="password" required value={form.next} onChange={set('next')} />
        <Input label="Confirm new password" type="password" required value={form.confirm} onChange={set('confirm')} />
        {error && <p className="text-sm text-red-600" role="alert">{error}</p>}
        <div className="flex items-center gap-3">
          <Button type="submit" disabled={save.isPending}>Update password</Button>
          {!error && <Status mutation={save} />}
        </div>
      </form>
    </Card>
  )
}

function ConfigForm({ initial }) {
  const [form, setForm] = useState(initial)
  const save = useMutation({ mutationFn: updateConfig })
  return (
    <Card title="App config" className="max-w-lg">
      <form className="space-y-3" onSubmit={(e) => { e.preventDefault(); save.mutate(form) }}>
        <Input label="App name" required value={form.appName} onChange={(e) => setForm({ ...form, appName: e.target.value })} />
        <Input label="Support email" type="email" required value={form.supportEmail} onChange={(e) => setForm({ ...form, supportEmail: e.target.value })} />
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={form.maintenanceMode}
            onChange={(e) => setForm({ ...form, maintenanceMode: e.target.checked })} />
          Maintenance mode
        </label>
        <div className="flex items-center gap-3"><Button type="submit" disabled={save.isPending}>Save</Button><Status mutation={save} /></div>
      </form>
    </Card>
  )
}

const NOTIFICATION_LABELS = {
  email: 'Email notifications',
  reportedMessages: 'New reported messages',
  budgetAlerts: 'AI budget alerts',
  weeklyDigest: 'Weekly digest',
}

function NotificationForm({ initial }) {
  const [prefs, setPrefs] = useState(initial)
  const save = useMutation({ mutationFn: updateNotifications })
  const toggle = (key) => (e) => {
    const next = { ...prefs, [key]: e.target.checked }
    setPrefs(next)
    save.mutate(next) // saves on every change
  }
  return (
    <Card title="Notifications" className="max-w-lg">
      <div className="space-y-3">
        {Object.entries(NOTIFICATION_LABELS).map(([key, label]) => (
          <label key={key} className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={prefs[key]} onChange={toggle(key)} />
            {label}
          </label>
        ))}
        <Status mutation={save} />
      </div>
    </Card>
  )
}

function ApiKeys() {
  const qc = useQueryClient()
  const refresh = () => qc.invalidateQueries({ queryKey: ['api-keys'] })
  const [name, setName] = useState('')
  const [created, setCreated] = useState(null) // new key, with its secret
  const [toRevoke, setToRevoke] = useState(null)

  const { data, isLoading } = useQuery({ queryKey: ['api-keys'], queryFn: getApiKeys })
  const create = useMutation({
    mutationFn: createApiKey,
    onSuccess: (key) => { setCreated(key); setName(''); refresh() },
  })
  const revoke = useMutation({
    mutationFn: revokeApiKey,
    onSuccess: () => { setToRevoke(null); refresh() },
  })

  const columns = [
    { key: 'name', label: 'Name' },
    { key: 'prefix', label: 'Key', render: (r) => <code>{r.prefix}…</code> },
    { key: 'created', label: 'Created', render: (r) => dateTime(r.created) },
    { key: 'lastUsed', label: 'Last used', render: (r) => (r.lastUsed ? dateTime(r.lastUsed) : 'Never') },
    { key: 'revoke', label: '', render: (r) => <Button variant="secondary" onClick={() => setToRevoke(r)}>Revoke</Button> },
  ]

  return (
    <div className="space-y-6">
      <Card title="Create API key" className="max-w-lg">
        <form className="flex items-end gap-3" onSubmit={(e) => { e.preventDefault(); create.mutate({ name }) }}>
          <Input label="Name" required className="flex-1" value={name} onChange={(e) => setName(e.target.value)} />
          <Button type="submit" disabled={create.isPending}>Create</Button>
        </form>
      </Card>

      <Card title="Keys">
        <Table columns={columns} rows={data} loading={isLoading} searchable={false} emptyTitle="No API keys" />
      </Card>

      <Modal open={!!created} onClose={() => setCreated(null)} title="API key created"
        footer={<Button onClick={() => setCreated(null)}>Done</Button>}>
        <p className="mb-2 text-sm text-slate-600">Copy this key now. It will not be shown again.</p>
        <code className="block break-all rounded-md bg-slate-100 p-3 text-sm">{created?.secret}</code>
      </Modal>

      <ConfirmModal
        open={!!toRevoke} onClose={() => setToRevoke(null)}
        onConfirm={() => revoke.mutate(toRevoke.id)} loading={revoke.isPending}
        danger title="Revoke API key" confirmLabel="Revoke"
        message={`Anything using "${toRevoke?.name}" will stop working immediately.`}
      />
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

      {tab === 'Profile' && <ProfileForm initial={data.profile} />}
      {tab === 'Password' && <PasswordForm />}
      {tab === 'App config' && <ConfigForm initial={data.config} />}
      {tab === 'API keys' && <ApiKeys />}
      {tab === 'Notifications' && <NotificationForm initial={data.notifications} />}
    </div>
  )
}
