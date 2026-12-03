import { useState } from 'react'
import Modal from '@/components/ui/Modal'
import Button from '@/components/ui/Button'
import { Textarea } from '@/components/ui/Input'
import { usePublishTerms } from '@/features/settings/hooks/useSettingsMutations'
import { Toggle } from '@/features/settings/components/SettingFields'

// Publish a new version: a reason, whether to email every user, and a confirmation that it is never changed afterwards.
export default function TermsPublishDialog({ text, onClose }) {
  const [form, setForm] = useState({ reason: '', sure: false, emailUsers: false })
  const publish = usePublishTerms({ onSuccess: onClose })
  return (
    <Modal open onClose={onClose} title="Publish a new version">
      <form className="space-y-3" onSubmit={(e) => { e.preventDefault(); publish.mutate({ ...text, reason: form.reason, emailUsers: form.emailUsers }) }}>
        <Textarea label="Reason (kept in the audit log)" required rows={2} minLength={5} value={form.reason} onChange={(e) => setForm({ ...form, reason: e.target.value })} />
        <Toggle checked={form.emailUsers} onChange={(v) => setForm({ ...form, emailUsers: v })} label="Email every user “What's changed”"
          hint="Sent 1,500 a day, so a large user base takes several days. Progress shows here." />
        <Toggle checked={form.sure} onChange={(v) => setForm({ ...form, sure: v })} label="I understand a published version is never changed afterwards" />
        {publish.isError && <p role="alert" className="text-sm text-red-600">{publish.error.message}</p>}
        <div className="flex justify-end gap-2 pt-2">
          <Button type="button" variant="secondary" onClick={onClose}>Cancel</Button>
          <Button type="submit" disabled={publish.isPending || !form.sure || form.reason.trim().length < 5}>Publish</Button>
        </div>
      </form>
    </Modal>
  )
}
