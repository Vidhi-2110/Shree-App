import { Input } from '@/components/ui/Input'
import SettingCard from '@/features/settings/components/SettingCard'
import { Hint, Section, Toggle } from '@/features/settings/components/SettingFields'

const number = (e) => (e.target.value === '' ? '' : Number(e.target.value))

// The AWS budget (shared with the AWS Cost screen) and how Android pays.
export default function MoneySection({ cards, readOnly }) {
  const card = (cardKey, props) => <SettingCard key={cardKey} cardKey={cardKey} data={cards[cardKey]} readOnly={readOnly} {...props} />
  return (
    <Section title="Money">
      {card('aws_budget', {
        extraInvalidate: ['aws-cost'],
        fields: (d, set) => (
          <div className="grid gap-3 sm:grid-cols-2">
            <Input label="Production: monthly budget" type="number" min="1" max="100000" value={d.production_usd} onChange={(e) => set({ production_usd: number(e) })} />
            <Input label="Staging: monthly budget" type="number" min="1" max="100000" value={d.staging_usd} onChange={(e) => set({ staging_usd: number(e) })} />
            <Hint>Whole US dollars · 1–100000 US dollars a month.</Hint><span />
            <Input label="Alert at" type="number" min="1" max="100" value={d.alert_percent} onChange={(e) => set({ alert_percent: number(e) })} />
            <Hint>Warn when the forecast passes this share of the budget · 1–100 %. The same budget is on AWS Cost.</Hint>
          </div>
        ),
      })}
      {card('payments', {
        fields: (d, set) => (
          <Toggle checked={d.razorpay_on_android} onChange={(v) => set({ razorpay_on_android: v })} label="Our checkout (Razorpay) on Android"
            hint="On: Google's choice screen offers Google Play or our checkout (UPI, cards). Off: Google Play only. Takes effect at once, no app update." />
        ),
      })}
    </Section>
  )
}
