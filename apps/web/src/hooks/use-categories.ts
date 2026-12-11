import { useQuery } from '@tanstack/react-query'
import { api } from '@/lib/api'

export function useCategories() {
  return useQuery({
    queryKey: ['categories'],
    queryFn: () => api.getCategories(),
    staleTime: 10 * 60 * 1000,
  })
}

export function useSkills(search?: string) {
  return useQuery({
    queryKey: ['skills', search],
    queryFn: () => api.getSkills({ search }),
    enabled: search !== undefined,
    staleTime: 5 * 60 * 1000,
  })
}