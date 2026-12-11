import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { api } from '@/lib/api'
import { toast } from '@/hooks/use-toast'

// Payment method types
export type PaymentProvider = 'MTN_MOBILE_MONEY' | 'MOOV_MONEY' | 'CELTIIS_CASH' | 'FLUTTERWAVE' | 'STRIPE'

export interface PaymentMethod {
  id: string
  provider: PaymentProvider
  phoneNumber: string
  isDefault: boolean
  createdAt: string
}

export interface Transaction {
  id: string
  userId: string
  jobId?: string
  applicationId?: string
  escrowAccountId?: string
  type: string
  amount: number
  currency: string
  status: string
  provider: string
  providerTransactionId?: string
  description: string
  processedAt?: string
  createdAt: string
  job?: { id: string; title: string }
}

export interface EscrowAccount {
  id: string
  jobId: string
  clientId: string
  workerId?: string
  amount: number
  platformFee: number
  workerAmount: number
  status: string
  paymentProvider?: string
  paymentReference?: string
  fundedAt?: string
  releasedAt?: string
  refundedAt?: string
  autoReleaseAt?: string
  releaseTriggeredBy?: string
  disputeId?: string
  createdAt: string
  updatedAt: string
  job?: {
    id: string
    title: string
    selectedWorker?: { id: string; firstName: string; lastName: string }
  }
  client?: { id: string; firstName: string; lastName: string }
  worker?: { id: string; firstName: string; lastName: string }
  transactions?: Transaction[]
}

export interface WalletBalance {
  balance: number
  totalDeposited: number
  totalInEscrow: number
  totalWithdrawn: number
  totalRefunded: number
}

export interface ClientDashboard {
  profile: any
  spending: {
    totalSpent: number
    pendingEscrows: number
    refundedAmount: number
    netSpent: number
    byType: Record<string, { count: number; amount: number }>
  }
  activeEscrows: number
  pendingJobs: number
}

export interface WorkerDashboard {
  profile: any
  earnings: {
    totalEarnings: number
    pendingEarnings: number
    availableBalance: number
    totalWithdrawn: number
    pendingWithdrawals: number
    byType: Record<string, { count: number; amount: number }>
  }
  activeJobs: number
  completedJobs: number
  pendingWithdrawals: number
}

export interface EarningsChartData {
  period: string
  amount: number
  count: number
}

export interface Dispute {
  id: string
  escrowAccountId: string
  jobId: string
  raisedBy: string
  reason: string
  description: string
  status: string
  evidence: any[]
  resolution?: any
  resolvedAt?: string
  resolvedBy?: string
  createdAt: string
  updatedAt: string
  job?: { id: string; title: string }
  escrowAccount?: { amount: number; status: string }
  raisedByUser?: { id: string; firstName: string; lastName: string }
  resolvedByUser?: { id: string; firstName: string; lastName: string }
}

export interface DisputeEvidence {
  id: string
  disputeId: string
  submittedBy: string
  type: string
  content: string
  description?: string
  createdAt: string
  submittedByUser?: { id: string; firstName: string; lastName: string }
}

// ============================================
// Payment Hooks
// ============================================

export function useFundJobEscrow() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ jobId, provider, phoneNumber, amount }: { jobId: string; provider: PaymentProvider; phoneNumber: string; amount: number }) =>
      api.fundJobEscrow(jobId, provider, phoneNumber, amount),
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['client-dashboard'] })
      queryClient.invalidateQueries({ queryKey: ['client-escrows'] })
      queryClient.invalidateQueries({ queryKey: ['wallet-balance'] })
      // If there's a USSD code or redirect, show it
      if (data.ussdCode) {
        toast({
          title: 'Paiement initié',
          description: `Composez ${data.ussdCode} pour confirmer le paiement`,
        })
      }
    },
    onError: (error: Error) => {
      toast({ title: 'Erreur', description: error.message, variant: 'destructive' })
    },
  })
}

export function useReleasePayment() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ escrowAccountId, jobId }: { escrowAccountId: string; jobId: string }) =>
      api.releasePayment(escrowAccountId, jobId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['client-dashboard'] })
      queryClient.invalidateQueries({ queryKey: ['client-escrows'] })
      queryClient.invalidateQueries({ queryKey: ['worker-dashboard'] })
      queryClient.invalidateQueries({ queryKey: ['worker-escrows'] })
      toast({ title: 'Succès', description: 'Paiement libéré au worker' })
    },
    onError: (error: Error) => {
      toast({ title: 'Erreur', description: error.message, variant: 'destructive' })
    },
  })
}

export function useRequestRefund() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ escrowAccountId, reason }: { escrowAccountId: string; reason: string }) =>
      api.requestRefund(escrowAccountId, reason),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['client-dashboard'] })
      queryClient.invalidateQueries({ queryKey: ['client-escrows'] })
      queryClient.invalidateQueries({ queryKey: ['worker-dashboard'] })
      queryClient.invalidateQueries({ queryKey: ['worker-escrows'] })
      toast({ title: 'Succès', description: 'Remboursement demandé' })
    },
    onError: (error: Error) => {
      toast({ title: 'Erreur', description: error.message, variant: 'destructive' })
    },
  })
}

export function useRequestWithdrawal() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ amount, provider, phoneNumber }: { amount: number; provider: PaymentProvider; phoneNumber: string }) =>
      api.requestWithdrawal(amount, provider, phoneNumber),
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['worker-dashboard'] })
      queryClient.invalidateQueries({ queryKey: ['worker-withdrawals'] })
      queryClient.invalidateQueries({ queryKey: ['worker-earnings'] })
      if (data.ussdCode) {
        toast({
          title: 'Retrait initié',
          description: `Composez ${data.ussdCode} pour confirmer le retrait`,
        })
      }
    },
    onError: (error: Error) => {
      toast({ title: 'Erreur', description: error.message, variant: 'destructive' })
    },
  })
}

export function useTransactions(params?: Record<string, unknown>) {
  return useQuery({
    queryKey: ['transactions', params],
    queryFn: () => api.getTransactions(params),
  })
}

export function useTransaction(id: string) {
  return useQuery({
    queryKey: ['transaction', id],
    queryFn: () => api.getTransaction(id),
    enabled: !!id,
  })
}

// ============================================
// Client Hooks
// ============================================

export function useClientDashboard() {
  return useQuery({
    queryKey: ['client-dashboard'],
    queryFn: () => api.getClientDashboard(),
  })
}

export function useClientSpending() {
  return useQuery({
    queryKey: ['client-spending'],
    queryFn: () => api.getClientSpending(),
  })
}

export function useClientTransactions(params?: Record<string, unknown>) {
  return useQuery({
    queryKey: ['client-transactions', params],
    queryFn: () => api.getClientTransactions(params),
  })
}

export function useClientEscrows(params?: Record<string, unknown>) {
  return useQuery({
    queryKey: ['client-escrows', params],
    queryFn: () => api.getClientEscrows(params),
  })
}

export function useWalletBalance() {
  return useQuery({
    queryKey: ['wallet-balance'],
    queryFn: () => api.getWalletBalance(),
  })
}

export function useFundWallet() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ amount, provider, phoneNumber }: { amount: number; provider: PaymentProvider; phoneNumber: string }) =>
      api.fundWallet(amount, provider, phoneNumber),
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['wallet-balance'] })
      queryClient.invalidateQueries({ queryKey: ['client-dashboard'] })
      if (data.ussdCode) {
        toast({
          title: 'Rechargement initié',
          description: `Composez ${data.ussdCode} pour confirmer`,
        })
      }
    },
    onError: (error: Error) => {
      toast({ title: 'Erreur', description: error.message, variant: 'destructive' })
    },
  })
}

export function usePaymentMethods() {
  return useQuery({
    queryKey: ['payment-methods'],
    queryFn: () => api.getPaymentMethods(),
  })
}

export function useAddPaymentMethod() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (data: { provider: PaymentProvider; phoneNumber: string; isDefault?: boolean }) =>
      api.addPaymentMethod(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['payment-methods'] })
      toast({ title: 'Succès', description: 'Moyen de paiement ajouté' })
    },
    onError: (error: Error) => {
      toast({ title: 'Erreur', description: error.message, variant: 'destructive' })
    },
  })
}

export function useRemovePaymentMethod() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (methodId: string) => api.removePaymentMethod(methodId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['payment-methods'] })
      toast({ title: 'Succès', description: 'Moyen de paiement supprimé' })
    },
    onError: (error: Error) => {
      toast({ title: 'Erreur', description: error.message, variant: 'destructive' })
    },
  })
}

export function useJobFundingStatus(jobId: string) {
  return useQuery({
    queryKey: ['job-funding-status', jobId],
    queryFn: () => api.getJobFundingStatus(jobId),
    enabled: !!jobId,
  })
}

// ============================================
// Worker Hooks
// ============================================

export function useWorkerDashboard() {
  return useQuery({
    queryKey: ['worker-dashboard'],
    queryFn: () => api.getWorkerDashboard(),
  })
}

export function useWorkerEarnings() {
  return useQuery({
    queryKey: ['worker-earnings'],
    queryFn: () => api.getWorkerEarnings(),
  })
}

export function useWorkerEarningsChart(period?: string) {
  return useQuery({
    queryKey: ['worker-earnings-chart', period],
    queryFn: () => api.getWorkerEarningsChart(period),
  })
}

export function useWorkerTransactions(params?: Record<string, unknown>) {
  return useQuery({
    queryKey: ['worker-transactions', params],
    queryFn: () => api.getWorkerTransactions(params),
  })
}

export function useWorkerEscrows(params?: Record<string, unknown>) {
  return useQuery({
    queryKey: ['worker-escrows', params],
    queryFn: () => api.getWorkerEscrows(params),
  })
}

export function useWorkerWithdrawals(params?: Record<string, unknown>) {
  return useQuery({
    queryKey: ['worker-withdrawals', params],
    queryFn: () => api.getWorkerWithdrawals(params),
  })
}

export function useWorkerPaymentMethods() {
  return useQuery({
    queryKey: ['worker-payment-methods'],
    queryFn: () => api.getWorkerPaymentMethods(),
  })
}

export function useAddWorkerPaymentMethod() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (data: { provider: PaymentProvider; phoneNumber: string; isDefault?: boolean }) =>
      api.addWorkerPaymentMethod(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['worker-payment-methods'] })
      toast({ title: 'Succès', description: 'Moyen de paiement ajouté' })
    },
    onError: (error: Error) => {
      toast({ title: 'Erreur', description: error.message, variant: 'destructive' })
    },
  })
}

// ============================================
// Dispute Hooks
// ============================================

export function useCreateDispute() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (data: { jobId: string; reason: string; description: string }) =>
      api.createDispute(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['disputes'] })
      queryClient.invalidateQueries({ queryKey: ['client-dashboard'] })
      queryClient.invalidateQueries({ queryKey: ['worker-dashboard'] })
      toast({ title: 'Succès', description: 'Litige créé avec succès' })
    },
    onError: (error: Error) => {
      toast({ title: 'Erreur', description: error.message, variant: 'destructive' })
    },
  })
}

export function useSubmitDisputeEvidence() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (data: { disputeId: string; type: string; content: string; description?: string }) =>
      api.submitDisputeEvidence(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['disputes'] })
      toast({ title: 'Succès', description: 'Preuve déposée' })
    },
    onError: (error: Error) => {
      toast({ title: 'Erreur', description: error.message, variant: 'destructive' })
    },
  })
}

export function useDisputes(params?: Record<string, unknown>) {
  return useQuery({
    queryKey: ['disputes', params],
    queryFn: () => api.getDisputes(params),
  })
}

export function useDispute(id: string) {
  return useQuery({
    queryKey: ['dispute', id],
    queryFn: () => api.getDispute(id),
    enabled: !!id,
  })
}

export function useResolveDispute() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ id, resolution }: { id: string; resolution: { winner: string; workerAmount: number; clientAmount: number; reasoning: string } }) =>
      api.resolveDispute(id, resolution),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['disputes'] })
      queryClient.invalidateQueries({ queryKey: ['client-dashboard'] })
      queryClient.invalidateQueries({ queryKey: ['worker-dashboard'] })
      toast({ title: 'Succès', description: 'Litige résolu' })
    },
    onError: (error: Error) => {
      toast({ title: 'Erreur', description: error.message, variant: 'destructive' })
    },
  })
}