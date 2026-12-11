import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { api } from '@/lib/api'
import { toast } from '@/hooks/use-toast'

export function useTransactions(params?: Record<string, unknown>) {
  return useQuery({
    queryKey: ['transactions', params],
    queryFn: () => api.getTransactions(params),
  })
}

export function usePayJobPosting() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({
      jobId,
      paymentMethod,
      returnUrl,
      cancelUrl,
    }: {
      jobId: string
      paymentMethod: string
      returnUrl: string
      cancelUrl: string
    }) => api.payJobPosting(jobId, paymentMethod, returnUrl, cancelUrl),
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['transactions'] })
      if (data.paymentUrl) {
        window.location.href = data.paymentUrl
      }
    },
    onError: (error: Error) => {
      toast({ title: 'Erreur', description: error.message, variant: 'destructive' })
    },
  })
}

export function usePayFeatureJob() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({
      jobId,
      durationDays,
      paymentMethod,
      returnUrl,
      cancelUrl,
    }: {
      jobId: string
      durationDays: number
      paymentMethod: string
      returnUrl: string
      cancelUrl: string
    }) => api.payFeatureJob(jobId, durationDays, paymentMethod, returnUrl, cancelUrl),
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['transactions'] })
      queryClient.invalidateQueries({ queryKey: ['jobs'] })
      if (data.paymentUrl) {
        window.location.href = data.paymentUrl
      }
    },
    onError: (error: Error) => {
      toast({ title: 'Erreur', description: error.message, variant: 'destructive' })
    },
  })
}