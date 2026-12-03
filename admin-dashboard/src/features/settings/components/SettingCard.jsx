import { useState } from 'react'
import Card from '@/components/ui/Card'
import Button from '@/components/ui/Button'
import { Textarea } from '@/components/ui/Input'
import { dateTime } from '@/lib/format'
import { useSaveSetting } from '@/features/settings/hooks/useSettingsMutations'

const same = (a, b) => JSON.stringify(a) === JSON.stringify(b)
const isObject = (v) => v !== null && typeof v === 'object' && !Array.isArray(v)

// One setting card. It saves on its own, needs a reason, and shows who changed it last. The title and what it changes
// come from the server. fields(draft, set) renders the inputs; set(patch) merges into an object value, or replaces a
// single value (a number or an email).
export default function SettingCard({ cardKey, data, wide = false, fields, extraInvalidate = [], readOnly = false }) {
  const [draft, setDraft] = useState(data.value)
  const [reason, setReason] = useState('')
  const dirty = !same(draft, data.value)
  const save = useSaveSetting(cardKey, {
    onSuccess: (saved) => { setDraft(saved.value); setReason('') }, // what the server kept (trimmed, checked)
  }, extraInvalidate)
  const set = (patch) => { save.reset(); setDraft(isObject(draft) ? { ...draft, ...patch } : patch) }
  const validReason = reason.trim().length >= 5 && reason.trim().length <= 500

  return (
    <Card className={wide ? 'lg:col-span-2' : ''}>
      <form noValidate className="space-y-3" onSubmit={(e) => { e.preventDefault(); if (dirty && validReason) save.mutate({ value: draft, reason }) }}>
        <div className="flex flex-wrap items-start justify-between gap-x-4">
          <div>
            <h3 className="text-sm font-semibold text-slate-800">{data.title}</h3>
            {data.about && <p className="text-xs text-slate-500">{data.about}.</p>}
          </div>
          <p className="text-xs text-slate-400">Last changed by {data.by} · {dateTime(data.at)}</p>
        </div>
        <fieldset disabled={readOnly} className="min-w-0 space-y-3 border-0 p-0">{fields(draft, set)}</fieldset>
        {dirty && !readOnly && (
          <Textarea label="Reason (5–500 characters, kept in the audit log)" required rows={2} minLength={5} maxLength={500}
            value={reason} onChange={(e) => setReason(e.target.value)} />
        )}
        {readOnly ? <p className="text-xs text-slate-500">View only. You can&apos;t change this.</p> : (
          <div className="flex items-center gap-3">
            <Button type="submit" disabled={!dirty || !validReason || save.isPending}>Save</Button>
            {save.isError && <span role="alert" className="text-sm text-red-600">{save.error.message}</span>}
            {save.isSuccess && !dirty && <span className="text-sm text-green-600">Saved. The app uses it now.</span>}
          </div>
        )}
      </form>
    </Card>
  )
}
