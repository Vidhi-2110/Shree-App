import { Input } from '@/components/ui/Input'
import SettingCard from '@/features/settings/components/SettingCard'
import { Hint, Section } from '@/features/settings/components/SettingFields'

const number = (e) => (e.target.value === '' ? '' : Number(e.target.value))

// Messages per minute, and the two reply waits. Each value is a single number.
export default function ChatSection({ cards, readOnly }) {
  const card = (cardKey, props) => <SettingCard key={cardKey} cardKey={cardKey} data={cards[cardKey]} readOnly={readOnly} {...props} />
  return (
    <Section title="Chat and limits">
      {card('messages_per_minute', {
        fields: (d, set) => (
          <>
            <Input label="Messages per minute" type="number" min="1" max="120" value={d} onChange={(e) => set(number(e))} />
            <Hint>1–120 per minute.</Hint>
          </>
        ),
      })}
      {card('reply_wait_cap_ms', {
        fields: (d, set) => (
          <>
            <Input label="Longest wait while typing" type="number" min="1000" max="30000" value={d} onChange={(e) => set(number(e))} />
            <Hint>1000 = 1 second · 1000–30000 milliseconds, and at least the reply wait.</Hint>
          </>
        ),
      })}
      {card('reply_wait_ms', {
        fields: (d, set) => (
          <>
            <Input label="Wait after the last message" type="number" min="500" max="10000" value={d} onChange={(e) => set(number(e))} />
            <Hint>1000 = 1 second · 500–10000 milliseconds.</Hint>
          </>
        ),
      })}
    </Section>
  )
}
