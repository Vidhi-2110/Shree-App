import Card from '@/components/ui/Card'
import { Segments } from '@/components/charts/mini'
import { MARKET_COLORS } from '@/features/dashboard/components/palette'

// Reply language and market as shares (gender has its own donut).
export default function SplitsCard({ splits }) {
  return (
    <Card title="Splits">
      <div className="space-y-6">
        {Object.entries(splits).filter(([name]) => name !== 'Gender').map(([name, items]) => (
          <div key={name}>
            <p className="mb-2 text-sm font-bold text-brand-navy">{name}</p>
            <Segments items={items} suffix="%" colors={name === 'Market' ? MARKET_COLORS : undefined} />
          </div>
        ))}
      </div>
    </Card>
  )
}
