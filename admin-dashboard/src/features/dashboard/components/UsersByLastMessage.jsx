import { useNavigate } from 'react-router'
import Card from '@/components/ui/Card'
import { Segments } from '@/components/charts/mini'

// One bar: Active, Cooling, Inactive, Dormant, Never started, as of now. A group opens Users filtered to it.
export default function UsersByLastMessage({ items, market }) {
  const navigate = useNavigate()
  return (
    <Card title="Users by last message" subtitle="As of now (not the dates above). Click a group to see its users." className="xl:col-span-2">
      <Segments items={items}
        onSelect={(g) => navigate(`/users?group=${encodeURIComponent(g.group)}${market !== 'all' ? `&market=${market}` : ''}`)} />
    </Card>
  )
}
