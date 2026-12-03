import { Input, Textarea } from '@/components/ui/Input'
import SettingCard from '@/features/settings/components/SettingCard'
import { Hint, Section, Toggle } from '@/features/settings/components/SettingFields'

// App version, feature switches, maintenance, share text, support email.
export default function AppSection({ cards, readOnly }) {
  const card = (cardKey, props) => <SettingCard key={cardKey} cardKey={cardKey} data={cards[cardKey]} readOnly={readOnly} {...props} />
  return (
    <Section title="The app">
      {card('appVersion', {
        title: 'App version', wide: true,
        desc: 'Per platform: the oldest allowed version (older apps must update; older than the newest may be asked, not forced) and the newest. It is checked when the app starts.',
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
            <Hint>Left empty: no &apos;Contact support&apos; button.</Hint>
          </>
        ),
      })}
    </Section>
  )
}
