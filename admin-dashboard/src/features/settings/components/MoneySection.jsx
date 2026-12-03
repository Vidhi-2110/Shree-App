import { Input } from '@/components/ui/Input'
import SettingCard from '@/features/settings/components/SettingCard'
import { Hint, Section, Toggle } from '@/features/settings/components/SettingFields'

// The AWS budget (shared with the AWS Cost screen) and how Android pays.
export default function MoneySection({ cards, readOnly }) {
  const card = (cardKey, props) => <SettingCard key={cardKey} cardKey={cardKey} data={cards[cardKey]} readOnly={readOnly} {...props} />
  return (
    <Section title="Money">
      {card('awsBudget', {
        title: 'AWS budget', desc: "The most AWS should cost in a month (admin panel only, not the app). The AWS cost screen warns when the month's forecast passes the alert level.",
        extraInvalidate: ['aws-cost'],
        fields: (d, set) => (
          <div className="grid gap-3 sm:grid-cols-2">
            <Input label="Production: monthly budget" type="number" min="1" value={d.production} onChange={(e) => set({ production: e.target.value })} />
            <Input label="Staging: monthly budget" type="number" min="1" value={d.staging} onChange={(e) => set({ staging: e.target.value })} />
            <Hint>Whole US dollars · 1–100000 US dollars a month.</Hint><span />
            <Input label="Alert at" type="number" min="1" max="100" value={d.alertPct} onChange={(e) => set({ alertPct: e.target.value })} />
            <Hint>Warn when the forecast passes this share of the budget · 1–100 %. The same budget is on AWS Cost.</Hint>
          </div>
        ),
      })}
      {card('payments', {
        title: 'Payments', desc: "How people pay on Android (iPhones always use Apple's in-app purchase).",
        fields: (d, set) => (
          <Toggle checked={d.razorpayOnAndroid} onChange={(v) => set({ razorpayOnAndroid: v })} label="Our checkout (Razorpay) on Android"
            hint="On: Google's choice screen offers Google Play or our checkout (UPI, cards). Off: Google Play only. Takes effect at once, no app update." />
        ),
      })}
    </Section>
  )
}
