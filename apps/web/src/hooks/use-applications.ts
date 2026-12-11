import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { api } from '@/lib/api'
import { toast } from '@/hooks/use-toast'

export function useMyApplications(params?: Record<string, unknown>) {
  return useQuery({
    queryKey: ['applications', params],
    queryFn: () => api.getMyApplications(params),
  })
}

export function useApplication(id: string) {
  return useQuery({
    queryKey: ['applications', id],
    queryFn: () => api.getApplication(id),
    enabled: !!id,
  })
}

export function useWithdrawApplication() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (id: string) => api.withdrawApplication(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['applications'] })
      toast({ title: 'Candidature retirée', description: 'Votre candidature a été retirée avec succès.' })
    },
    onError: (error: Error) => {
      toast({ title: 'Erreur', description: error.message, variant: 'destructive' })
    },
  })
}

export function useEmployerJobApplications(jobId: string, params?: Record<string, unknown>) {
  return useQuery({
    queryKey: ['employer', 'jobs', jobId, 'applications', params],
    queryFn: () => api.getJobApplications(jobId, params),
    enabled: !!jobId,
  })
}

export function useUpdateApplicationStatus() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ id, status, notes }: { id: string; status: string; notes?: string }) =>
      api.updateApplicationStatus(id, status, notes),
    onSuccess: (_data, variables: { id: string }) => {
      queryClient.invalidateQueries({ queryKey: ['applications'] })
      queryClient.invalidateQueries({ queryKey: ['applications', variables.id] })
      queryClient.invalidateQueries({ queryKey: ['employer', 'jobs'] })
      toast({ title: 'Statut mis à jour', description: 'Le statut de la candidature a été mis à jour.' })
    },
    onError: (error: Error) => {
      toast({ title: 'Erreur', description: error.message, variant: 'destructive' })
    },
  })
}