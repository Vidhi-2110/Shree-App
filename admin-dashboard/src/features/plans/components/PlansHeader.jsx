import Button from '@/components/ui/Button'
import { Chip } from '@/components/ui/FilterBar'

const MARKETS = [['all', 'All'], ['india', 'India'], ['overseas', 'Overseas']]
const TABS = [['plans', 'Plans'], ['passes', 'Passes']]

// The Plans / Passes tabs, the market tabs, and the New plan button (people who may change Plans).
export default function PlansHeader({ tab, onTab, market, onMarket, canChange, onNewPlan }) {
  return (
    <div className="flex flex-wrap items-center justify-start gap-3">
      <div className="chip-group">{TABS.map(([v, l]) => <Chip key={v} active={tab === v} onClick={() => onTab(v)}>{l}</Chip>)}</div>
      <div className="chip-group">{MARKETS.map(([v, l]) => <Chip key={v} active={market === v} onClick={() => onMarket(v)}>{l}</Chip>)}</div>
      {tab === 'plans' && canChange && <Button className="ml-auto" onClick={onNewPlan}>New plan</Button>}
    </div>
  )
}
