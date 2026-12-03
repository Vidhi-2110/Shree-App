import { Input, Textarea } from '@/components/ui/Input'
import SettingCard from '@/features/settings/components/SettingCard'
import { Hint, Section, Toggle } from '@/features/settings/components/SettingFields'

// App version, feature switches, maintenance, share text, support email.
export default function AppSection({ cards, readOnly }) {
  const card = (cardKey, props) => <SettingCard key={cardKey} cardKey={cardKey} data={cards[cardKey]} readOnly={readOnly} {...props} />
  return (
    <Section title="The app">
      {card('app_version', {
        wide: true,
        fields: (d, set) => (
          <div className="grid gap-3 sm:grid-cols-2">
            {[['android', 'Android'], ['ios', 'iPhone']].map(([k, label]) => (
              <div key={k} className="space-y-3">
                <Input label={`${label}: newest version`} value={d[k].latest_version} onChange={(e) => set({ [k]: { ...d[k], latest_version: e.target.value } })} />
                <Hint>Older apps are asked (not forced) to update.</Hint>
                <Input label={`${label}: oldest version allowed`} value={d[k].min_version} onChange={(e) => set({ [k]: { ...d[k], min_version: e.target.value } })} />
                <Hint>Older apps must update before they can be used.</Hint>
                <Input label={`${label}: store link`} placeholder="optional" value={d[k].store_url ?? ''} onChange={(e) => set({ [k]: { ...d[k], store_url: e.target.value || null } })} />
                <Hint>https://… Where the update button sends people.</Hint>
              </div>
            ))}
          </div>
        ),
      })}
      {card('features', {
        fields: (d, set) => (
          <div className="space-y-3">
            <Toggle checked={d.report_message} onChange={(v) => set({ report_message: v })} label="Report a message" hint="Users can report one of Shree's messages." />
            <Toggle checked={d.voice_input} onChange={(v) => set({ voice_input: v })} label="Voice input" hint="The microphone in the message box." />
          </div>
        ),
      })}
      {card('maintenance', {
        fields: (d, set) => <Toggle checked={d.on} onChange={(v) => set({ on: v })} label="Maintenance on" hint="The app shows its own maintenance screen." />,
      })}
      {card('share', {
        fields: (d, set) => (
          <>
            <Textarea label="Share text" rows={3} maxLength={300} value={d.message} onChange={(e) => set({ message: e.target.value })} />
            <Hint>Must contain {'{link}'}, which becomes the store link.</Hint>
          </>
        ),
      })}
      {card('support_email', {
        fields: (d, set) => (
          <>
            <Input label="Support email" type="email" maxLength={254} value={d ?? ''} onChange={(e) => set(e.target.value || null)} />
            <Hint>Left empty: no &apos;Contact support&apos; button.</Hint>
          </>
        ),
      })}
    </Section>
  )
}
