import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { api } from '@/lib/api'
import { toast } from '@/hooks/use-toast'

export function useUserRatings(userId: string) {
  return useQuery({
    queryKey: ['ratings', 'user', userId],
    queryFn: () => api.getUserRatings(userId),
    enabled: !!userId,
  })
}

export function useCreateRating() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (data: { toUserId: string; jobId?: string; applicationId?: string; score: number; comment?: string }) =>
      api.createRating(data),
    onSuccess: (_, { toUserId }) => {
      queryClient.invalidateQueries({ queryKey: ['ratings', 'user', toUserId] })
      toast({ title: 'Avis publié', description: 'Votre avis a été publié avec succès.' })
    },
    onError: (error: Error) => {
      toast({ title: 'Erreur', description: error.message, variant: 'destructive' })
    },
  })
}