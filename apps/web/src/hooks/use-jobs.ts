import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { api } from '@/lib/api'
import { toast } from '@/hooks/use-toast'
import { JobSearchParams } from '@job-express/shared/types'

export function useJobs(params?: JobSearchParams) {
  return useQuery({
    queryKey: ['jobs', params],
    queryFn: () => api.getJobs(params),
    placeholderData: (previousData: unknown) => previousData,
  })
}

export function useJob(id: string) {
  return useQuery({
    queryKey: ['jobs', id],
    queryFn: () => api.getJob(id),
    enabled: !!id,
  })
}

export function useRecommendedJobs() {
  return useQuery({
    queryKey: ['jobs', 'recommended'],
    queryFn: () => api.getRecommendedJobs(),
  })
}

export function useSearchJobs(params: JobSearchParams) {
  return useQuery({
    queryKey: ['jobs', 'search', params],
    queryFn: () => api.searchJobs(params),
    enabled: Object.keys(params).length > 0,
  })
}

export function useCreateJob() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (data: Record<string, unknown>) => api.createJob(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['jobs'] })
      queryClient.invalidateQueries({ queryKey: ['employer', 'jobs'] })
      toast({ title: 'Offre créée', description: 'Votre offre a été créée avec succès.' })
    },
    onError: (error: Error) => {
      toast({ title: 'Erreur', description: error.message, variant: 'destructive' })
    },
  })
}

export function useUpdateJob() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: Record<string, unknown> }) => api.updateJob(id, data),
    onSuccess: (_data, variables: { id: string }) => {
      queryClient.invalidateQueries({ queryKey: ['jobs'] })
      queryClient.invalidateQueries({ queryKey: ['jobs', variables.id] })
      queryClient.invalidateQueries({ queryKey: ['employer', 'jobs'] })
      toast({ title: 'Offre mise à jour', description: 'Votre offre a été mise à jour avec succès.' })
    },
    onError: (error: Error) => {
      toast({ title: 'Erreur', description: error.message, variant: 'destructive' })
    },
  })
}

export function useDeleteJob() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (id: string) => api.deleteJob(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['jobs'] })
      queryClient.invalidateQueries({ queryKey: ['employer', 'jobs'] })
      toast({ title: 'Offre supprimée', description: 'Votre offre a été supprimée avec succès.' })
    },
    onError: (error: Error) => {
      toast({ title: 'Erreur', description: error.message, variant: 'destructive' })
    },
  })
}

export function usePublishJob() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (id: string) => api.publishJob(id),
    onSuccess: (_data, id: string) => {
      queryClient.invalidateQueries({ queryKey: ['jobs'] })
      queryClient.invalidateQueries({ queryKey: ['jobs', id] })
      queryClient.invalidateQueries({ queryKey: ['employer', 'jobs'] })
      toast({ title: 'Offre publiée', description: 'Votre offre est maintenant visible par les candidats.' })
    },
    onError: (error: Error) => {
      toast({ title: 'Erreur', description: error.message, variant: 'destructive' })
    },
  })
}

export function usePauseJob() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (id: string) => api.pauseJob(id),
    onSuccess: (_data, id: string) => {
      queryClient.invalidateQueries({ queryKey: ['jobs'] })
      queryClient.invalidateQueries({ queryKey: ['jobs', id] })
      queryClient.invalidateQueries({ queryKey: ['employer', 'jobs'] })
      toast({ title: 'Offre mise en pause', description: 'Votre offre n\'est plus visible par les candidats.' })
    },
    onError: (error: Error) => {
      toast({ title: 'Erreur', description: error.message, variant: 'destructive' })
    },
  })
}

export function useApplyToJob() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ jobId, data }: { jobId: string; data: { coverLetter?: string; cvUrl?: string } }) =>
      api.applyToJob(jobId, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['applications'] })
      queryClient.invalidateQueries({ queryKey: ['jobs'] })
      toast({ title: 'Candidature envoyée', description: 'Votre candidature a été envoyée avec succès.' })
    },
    onError: (error: Error) => {
      toast({ title: 'Erreur', description: error.message, variant: 'destructive' })
    },
  })
}