import { useState } from 'react'
import Modal from '@/components/ui/Modal'
import Button from '@/components/ui/Button'
import { Textarea } from '@/components/ui/Input'
import { num } from '@/lib/format'
import { usePublishTerms } from '@/features/settings/hooks/useSettingsMutations'
import { Toggle } from '@/features/settings/components/SettingFields'

// Publish a new version (owners): a reason, whether to email every user (on by default; then say what changed, it goes
// in the email), and a confirmation that it is never changed afterwards.
export default function TermsPublishDialog({ text, accounts, onClose }) {
  const [form, setForm] = useState({ reason: '', summary: '', sure: false, emailUsers: true })
  const publish = usePublishTerms({ onSuccess: onClose })
  const set = (k) => (v) => setForm({ ...form, [k]: v })
  const ready = form.sure && form.reason.trim().length >= 5 && (!form.emailUsers || form.summary.trim())
  return (
    <Modal open onClose={onClose} title="Publish a new version">
      <form className="space-y-3" onSubmit={(e) => { e.preventDefault(); publish.mutate({ ...text, ...form }) }}>
        <Textarea label="Reason (kept in the audit log)" required rows={2} minLength={5} maxLength={500} value={form.reason} onChange={(e) => set('reason')(e.target.value)} />
        <Toggle checked={form.emailUsers} onChange={set('emailUsers')} label={`Email every user what changed (${num(accounts)} accounts)`}
          hint="Sent 1,500 a day, so a large user base takes several days. Progress shows here." />
        {form.emailUsers && (
          <Textarea label="What changed, in plain words (goes in the email)" required rows={3} maxLength={1000} value={form.summary}
            onChange={(e) => set('summary')(e.target.value)} />
        )}
        <Toggle checked={form.sure} onChange={set('sure')} label="I understand a published version is never changed afterwards" />
        {publish.isError && <p role="alert" className="text-sm text-red-600">{publish.error.message}</p>}
        <div className="flex justify-end gap-2 pt-2">
          <Button type="button" variant="secondary" onClick={onClose}>Cancel</Button>
          <Button type="submit" disabled={publish.isPending || !ready}>Publish</Button>
        </div>
      </form>
    </Modal>
  )
}
