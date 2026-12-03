import { useQuery } from '@tanstack/react-query'
import { getTeam } from '@/features/team/api'

export const useTeam = () => useQuery({ queryKey: ['team'], queryFn: getTeam })
