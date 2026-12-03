import { useQuery } from '@tanstack/react-query'
import { getAuditLog, getAuditPeople } from '@/features/audit-log/api'

export const useAuditLog = (filters) =>
  useQuery({ queryKey: ['audit-log', filters], queryFn: () => getAuditLog(filters), placeholderData: (prev) => prev })
export const useAuditPeople = () => useQuery({ queryKey: ['audit-people'], queryFn: getAuditPeople })
