import { Input } from '@/components/ui/Input'
import SettingCard from '@/features/settings/components/SettingCard'
import { Hint, Section } from '@/features/settings/components/SettingFields'

// Messages per minute, and the two reply waits.
export default function ChatSection({ cards, readOnly }) {
  const card = (cardKey, props) => <SettingCard key={cardKey} cardKey={cardKey} data={cards[cardKey]} readOnly={readOnly} {...props} />
  return (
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
        title: 'Reply wait', desc: "How long Shree waits after the user's last message before answering them together.",
        fields: (d, set) => (
          <>
            <Input label="Wait after the last message" type="number" min="400" max="10000" value={d.ms} onChange={(e) => set({ ms: e.target.value })} />
            <Hint>1000 = 1 second · 400–10000 milliseconds.</Hint>
          </>
        ),
      })}
    </Section>
  )
}
