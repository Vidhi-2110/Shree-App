import { useQuery } from '@tanstack/react-query'
import { getSettings } from '@/features/settings/api'

export const useSettings = () => useQuery({ queryKey: ['settings'], queryFn: getSettings })
