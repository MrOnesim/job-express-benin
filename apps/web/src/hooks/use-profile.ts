import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { api } from '@/lib/api'
import { toast } from '@/hooks/use-toast'

export function useCandidateProfile() {
  return useQuery({
    queryKey: ['candidate', 'profile'],
    queryFn: () => api.getCandidateProfile(),
    retry: false,
  })
}

export function useUpdateCandidateProfile() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (data: Record<string, unknown>) => api.updateCandidateProfile(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['candidate', 'profile'] })
      queryClient.invalidateQueries({ queryKey: ['user', 'me'] })
      toast({ title: 'Profil mis à jour', description: 'Votre profil a été mis à jour avec succès.' })
    },
    onError: (error: Error) => {
      toast({ title: 'Erreur', description: error.message, variant: 'destructive' })
    },
  })
}

export function useUploadAvatar() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (file: File) => api.uploadAvatar(file),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['candidate', 'profile'] })
      queryClient.invalidateQueries({ queryKey: ['user', 'me'] })
      toast({ title: 'Photo mise à jour', description: 'Votre photo de profil a été mise à jour.' })
    },
    onError: (error: Error) => {
      toast({ title: 'Erreur', description: error.message, variant: 'destructive' })
    },
  })
}

export function useEmployerProfile() {
  return useQuery({
    queryKey: ['employer', 'profile'],
    queryFn: () => api.getEmployerProfile(),
    retry: false,
  })
}

export function useUpdateEmployerProfile() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (data: Record<string, unknown>) => api.updateEmployerProfile(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['employer', 'profile'] })
      queryClient.invalidateQueries({ queryKey: ['user', 'me'] })
      toast({ title: 'Profil mis à jour', description: 'Le profil de votre entreprise a été mis à jour.' })
    },
    onError: (error: Error) => {
      toast({ title: 'Erreur', description: error.message, variant: 'destructive' })
    },
  })
}

export function useUploadLogo() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (file: File) => api.uploadLogo(file),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['employer', 'profile'] })
      queryClient.invalidateQueries({ queryKey: ['user', 'me'] })
      toast({ title: 'Logo mis à jour', description: 'Le logo de votre entreprise a été mis à jour.' })
    },
    onError: (error: Error) => {
      toast({ title: 'Erreur', description: error.message, variant: 'destructive' })
    },
  })
}