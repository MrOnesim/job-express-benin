import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { api } from '@/lib/api'
import { toast } from '@/hooks/use-toast'
import { useRouter } from 'next/navigation'

export function useMe() {
  return useQuery({
    queryKey: ['user', 'me'],
    queryFn: () => api.getMe(),
    retry: false,
    staleTime: 5 * 60 * 1000,
  })
}

export function useLogin() {
  const queryClient = useQueryClient()
  const router = useRouter()

  return useMutation({
    mutationFn: ({ email, password, rememberMe }: { email: string; password: string; rememberMe?: boolean }) =>
      api.login(email, password, rememberMe),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['user', 'me'] })
      toast({ title: 'Connexion réussie', description: 'Bienvenue sur Job Express Bénin.' })
      router.push('/dashboard')
      router.refresh()
    },
    onError: (error: Error) => {
      toast({ title: 'Erreur de connexion', description: error.message, variant: 'destructive' })
    },
  })
}

export function useRegister() {
  const queryClient = useQueryClient()
  const router = useRouter()

  return useMutation({
    mutationFn: (data: {
      email: string
      password: string
      firstName: string
      lastName: string
      phone?: string
      role: 'CANDIDATE' | 'EMPLOYER'
    }) => api.register(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['user', 'me'] })
      toast({ title: 'Inscription réussie', description: 'Votre compte a été créé avec succès.' })
      router.push('/dashboard')
      router.refresh()
    },
    onError: (error: Error) => {
      toast({ title: 'Erreur d\'inscription', description: error.message, variant: 'destructive' })
    },
  })
}

export function useLogout() {
  const queryClient = useQueryClient()
  const router = useRouter()

  return useMutation({
    mutationFn: () => api.logout(),
    onSuccess: () => {
      queryClient.clear()
      toast({ title: 'Déconnexion', description: 'Vous avez été déconnecté avec succès.' })
      router.push('/')
      router.refresh()
    },
    onError: (error: Error) => {
      toast({ title: 'Erreur', description: error.message, variant: 'destructive' })
    },
  })
}

export function useRefreshToken() {
  return useMutation({
    mutationFn: () => api.refresh(),
    onError: () => {
      // Token refresh failed, user will be redirected to login by interceptor
    },
  })
}