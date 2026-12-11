import axios, { AxiosError, AxiosInstance, InternalAxiosRequestConfig } from 'axios'
import { getEnv } from '@job-express/shared/utils'

const API_URL = getEnv('NEXT_PUBLIC_API_URL', 'http://localhost:4000')

class ApiClient {
  private client: AxiosInstance
  private accessToken: string | null = null
  private refreshToken: string | null = null
  private isRefreshing = false
  private failedQueue: Array<{
    resolve: (value: unknown) => void
    reject: (reason: unknown) => void
  }> = []

  constructor() {
    this.client = axios.create({
      baseURL: API_URL,
      headers: {
        'Content-Type': 'application/json',
      },
      timeout: 30000,
      withCredentials: true,
    })

    this.setupInterceptors()
    this.loadTokens()
  }

  // Auth OTP methods
  async sendOtp(phoneNumber: string, purpose: string) {
    const response = await this.client.post('/auth/send-otp', { phoneNumber, purpose })
    return response.data
  }

  async verifyOtp(data: { phoneNumber: string; code: string; purpose: string }) {
    const response = await this.client.post('/auth/verify-otp', data)
    const { accessToken, refreshToken, user } = response.data
    if (accessToken && refreshToken) {
      this.saveTokens(accessToken, refreshToken)
    }
    return response.data
  }

  private loadTokens() {
    if (typeof window !== 'undefined') {
      this.accessToken = localStorage.getItem('accessToken')
      this.refreshToken = localStorage.getItem('refreshToken')
    }
  }

  private saveTokens(accessToken: string, refreshToken: string) {
    this.accessToken = accessToken
    this.refreshToken = refreshToken
    if (typeof window !== 'undefined') {
      localStorage.setItem('accessToken', accessToken)
      localStorage.setItem('refreshToken', refreshToken)
    }
  }

  private clearTokens() {
    this.accessToken = null
    this.refreshToken = null
    if (typeof window !== 'undefined') {
      localStorage.removeItem('accessToken')
      localStorage.removeItem('refreshToken')
    }
  }

  private setupInterceptors() {
    // Request interceptor
    this.client.interceptors.request.use(
      (config: InternalAxiosRequestConfig) => {
        if (this.accessToken && config.headers) {
          config.headers.Authorization = `Bearer ${this.accessToken}`
        }
        return config
      },
      (error) => Promise.reject(error)
    )

    // Response interceptor
    this.client.interceptors.response.use(
      (response) => response,
      async (error: AxiosError) => {
        const originalRequest = error.config as InternalAxiosRequestConfig & { _retry?: boolean }

        if (error.response?.status === 401 && !originalRequest._retry) {
          if (this.isRefreshing) {
            return new Promise((resolve, reject) => {
              this.failedQueue.push({ resolve, reject })
            })
              .then((token) => {
                if (originalRequest.headers) {
                  originalRequest.headers.Authorization = `Bearer ${token}`
                }
                return this.client(originalRequest)
              })
              .catch((err) => Promise.reject(err))
          }

          originalRequest._retry = true
          this.isRefreshing = true

          try {
            const response = await this.refreshAccessToken()
            const token = response.data.accessToken

            this.failedQueue.forEach(({ resolve }) => resolve(token))
            this.failedQueue = []

            if (originalRequest.headers) {
              originalRequest.headers.Authorization = `Bearer ${token}`
            }

            return this.client(originalRequest)
          } catch (refreshError) {
            this.failedQueue.forEach(({ reject }) => reject(refreshError))
            this.failedQueue = []
            this.clearTokens()
            if (typeof window !== 'undefined') {
              window.location.href = '/login'
            }
            return Promise.reject(refreshError)
          } finally {
            this.isRefreshing = false
          }
        }

        return Promise.reject(error)
      }
    )
  }

  private async refreshAccessToken() {
    if (!this.refreshToken) throw new Error('No refresh token')

    const response = await axios.post(`${API_URL}/auth/refresh`, {
      refreshToken: this.refreshToken,
    })

    const { accessToken, refreshToken } = response.data
    this.saveTokens(accessToken, refreshToken)
    return response
  }

  // Auth methods
  async login(email: string, password: string, rememberMe = false) {
    const response = await this.client.post('/auth/login', { email, password, rememberMe })
    const { accessToken, refreshToken } = response.data
    this.saveTokens(accessToken, refreshToken)
    return response.data
  }

  async register(data: {
    email: string
    password: string
    firstName: string
    lastName: string
    phone?: string
    role: 'CANDIDATE' | 'EMPLOYER'
  }) {
    const response = await this.client.post('/auth/register', data)
    const { accessToken, refreshToken } = response.data
    this.saveTokens(accessToken, refreshToken)
    return response.data
  }

  async logout() {
    try {
      await this.client.post('/auth/logout')
    } finally {
      this.clearTokens()
    }
  }

  async refresh() {
    return this.refreshAccessToken()
  }

  async getMe() {
    const response = await this.client.get('/auth/me')
    return response.data
  }

  // Job methods
  async getJobs(params?: Record<string, unknown>) {
    const response = await this.client.get('/jobs', { params })
    return response.data
  }

  async getJob(id: string) {
    const response = await this.client.get(`/jobs/${id}`)
    return response.data
  }

  async searchJobs(params: Record<string, unknown>) {
    const response = await this.client.get('/jobs/search', { params })
    return response.data
  }

  async getRecommendedJobs() {
    const response = await this.client.get('/jobs/recommended')
    return response.data
  }

  // Application methods
  async applyToJob(jobId: string, data: { coverLetter?: string; cvUrl?: string }) {
    const response = await this.client.post('/applications', { jobId, ...data })
    return response.data
  }

  async getMyApplications(params?: Record<string, unknown>) {
    const response = await this.client.get('/applications', { params })
    return response.data
  }

  async getApplication(id: string) {
    const response = await this.client.get(`/applications/${id}`)
    return response.data
  }

  async withdrawApplication(id: string) {
    const response = await this.client.post(`/applications/${id}/withdraw`)
    return response.data
  }

  // Profile methods
  async getCandidateProfile() {
    const response = await this.client.get('/candidates/profile')
    return response.data
  }

  async updateCandidateProfile(data: Record<string, unknown>) {
    const response = await this.client.put('/candidates/profile', data)
    return response.data
  }

  async uploadAvatar(file: File) {
    const formData = new FormData()
    formData.append('avatar', file)
    const response = await this.client.post('/candidates/profile/avatar', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    })
    return response.data
  }

  async getEmployerProfile() {
    const response = await this.client.get('/employers/profile')
    return response.data
  }

  async updateEmployerProfile(data: Record<string, unknown>) {
    const response = await this.client.put('/employers/profile', data)
    return response.data
  }

  async uploadLogo(file: File) {
    const formData = new FormData()
    formData.append('logo', file)
    const response = await this.client.post('/employers/profile/logo', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    })
    return response.data
  }

  // Employer job methods
  async createJob(data: Record<string, unknown>) {
    const response = await this.client.post('/jobs', data)
    return response.data
  }

  async updateJob(id: string, data: Record<string, unknown>) {
    const response = await this.client.put(`/jobs/${id}`, data)
    return response.data
  }

  async deleteJob(id: string) {
    const response = await this.client.delete(`/jobs/${id}`)
    return response.data
  }

  async publishJob(id: string) {
    const response = await this.client.post(`/jobs/${id}/publish`)
    return response.data
  }

  async pauseJob(id: string) {
    const response = await this.client.post(`/jobs/${id}/pause`)
    return response.data
  }

  async getJobApplications(jobId: string, params?: Record<string, unknown>) {
    const response = await this.client.get(`/jobs/${jobId}/applications`, { params })
    return response.data
  }

  async updateApplicationStatus(id: string, status: string, notes?: string) {
    const response = await this.client.put(`/applications/${id}/status`, { status, notes })
    return response.data
  }

  // Conversation/Message methods
  async getConversations() {
    const response = await this.client.get('/conversations')
    return response.data
  }

  async getConversation(id: string) {
    const response = await this.client.get(`/conversations/${id}`)
    return response.data
  }

  async createConversation(data: { participantId: string; jobId?: string; applicationId?: string }) {
    const response = await this.client.post('/conversations', data)
    return response.data
  }

  async sendMessage(conversationId: string, data: { content: string; type?: string }) {
    const response = await this.client.post(`/conversations/${conversationId}/messages`, data)
    return response.data
  }

  async markMessagesRead(conversationId: string, messageIds: string[]) {
    const response = await this.client.put(`/conversations/${conversationId}/read`, { messageIds })
    return response.data
  }

  // Transaction methods
  async payJobPosting(jobId: string, paymentMethod: string, returnUrl: string, cancelUrl: string) {
    const response = await this.client.post('/transactions/job-posting', { jobId, paymentMethod, returnUrl, cancelUrl })
    return response.data
  }

  async payFeatureJob(jobId: string, durationDays: number, paymentMethod: string, returnUrl: string, cancelUrl: string) {
    const response = await this.client.post('/transactions/feature-job', { jobId, durationDays, paymentMethod, returnUrl, cancelUrl })
    return response.data
  }

  async getTransactions(params?: Record<string, unknown>) {
    const response = await this.client.get('/transactions', { params })
    return response.data
  }

  // Rating methods
  async createRating(data: { toUserId: string; jobId?: string; applicationId?: string; score: number; comment?: string }) {
    const response = await this.client.post('/ratings', data)
    return response.data
  }

  async getUserRatings(userId: string) {
    const response = await this.client.get(`/ratings/user/${userId}`)
    return response.data
  }

  // Payments methods (new escrow-based payments)
  async fundJobEscrow(jobId: string, provider: string, phoneNumber: string, amount: number) {
    const response = await this.client.post('/payments/fund-job', { jobId, provider, phoneNumber, amount })
    return response.data
  }

  async releasePayment(escrowAccountId: string, jobId: string) {
    const response = await this.client.post('/payments/release', { escrowAccountId, jobId })
    return response.data
  }

  async requestRefund(escrowAccountId: string, reason: string) {
    const response = await this.client.post('/payments/refund', { escrowAccountId, reason })
    return response.data
  }

  async requestWithdrawal(amount: number, provider: string, phoneNumber: string) {
    const response = await this.client.post('/payments/withdraw', { amount, provider, phoneNumber })
    return response.data
  }

  async getTransactions(params?: Record<string, unknown>) {
    const response = await this.client.get('/payments/transactions', { params })
    return response.data
  }

  async getTransaction(id: string) {
    const response = await this.client.get(`/payments/transactions/${id}`)
    return response.data
  }

  // Client methods
  async getClientDashboard() {
    const response = await this.client.get('/clients/dashboard')
    return response.data
  }

  async getClientSpending() {
    const response = await this.client.get('/clients/spending')
    return response.data
  }

  async getClientTransactions(params?: Record<string, unknown>) {
    const response = await this.client.get('/clients/transactions', { params })
    return response.data
  }

  async getClientEscrows(params?: Record<string, unknown>) {
    const response = await this.client.get('/clients/escrows', { params })
    return response.data
  }

  async getWalletBalance() {
    const response = await this.client.get('/clients/wallet/balance')
    return response.data
  }

  async fundWallet(amount: number, provider: string, phoneNumber: string) {
    const response = await this.client.post('/clients/wallet/fund', { amount, provider, phoneNumber })
    return response.data
  }

  async getPaymentMethods() {
    const response = await this.client.get('/clients/payment-methods')
    return response.data
  }

  async addPaymentMethod(data: { provider: string; phoneNumber: string; isDefault?: boolean }) {
    const response = await this.client.post('/clients/payment-methods', data)
    return response.data
  }

  async removePaymentMethod(methodId: string) {
    const response = await this.client.delete(`/clients/payment-methods/${methodId}`)
    return response.data
  }

  async getJobFundingStatus(jobId: string) {
    const response = await this.client.get(`/clients/jobs/${jobId}/funding-status`)
    return response.data
  }

  // Worker methods
  async getWorkerDashboard() {
    const response = await this.client.get('/workers/dashboard')
    return response.data
  }

  async getWorkerEarnings() {
    const response = await this.client.get('/workers/earnings')
    return response.data
  }

  async getWorkerEarningsChart(period?: string) {
    const response = await this.client.get('/workers/earnings/chart', { params: { period } })
    return response.data
  }

  async getWorkerTransactions(params?: Record<string, unknown>) {
    const response = await this.client.get('/workers/transactions', { params })
    return response.data
  }

  async getWorkerEscrows(params?: Record<string, unknown>) {
    const response = await this.client.get('/workers/escrows', { params })
    return response.data
  }

  async getWorkerWithdrawals(params?: Record<string, unknown>) {
    const response = await this.client.get('/workers/withdrawals', { params })
    return response.data
  }

  async getWorkerPaymentMethods() {
    const response = await this.client.get('/workers/payment-methods')
    return response.data
  }

  async addWorkerPaymentMethod(data: { provider: string; phoneNumber: string; isDefault?: boolean }) {
    const response = await this.client.post('/workers/payment-methods', data)
    return response.data
  }

  // Disputes methods
  async createDispute(data: { jobId: string; reason: string; description: string }) {
    const response = await this.client.post('/disputes', data)
    return response.data
  }

  async submitDisputeEvidence(data: { disputeId: string; type: string; content: string; description?: string }) {
    const response = await this.client.post('/disputes/evidence', data)
    return response.data
  }

  async getDisputes(params?: Record<string, unknown>) {
    const response = await this.client.get('/disputes', { params })
    return response.data
  }

  async getDispute(id: string) {
    const response = await this.client.get(`/disputes/${id}`)
    return response.data
  }

  async resolveDispute(id: string, resolution: { winner: string; workerAmount: number; clientAmount: number; reasoning: string }) {
    const response = await this.client.post(`/disputes/${id}/resolve`, { resolution })
    return response.data
  }

  // Notification methods
  async getNotifications(params?: Record<string, unknown>) {
    const response = await this.client.get('/notifications', { params })
    return response.data
  }

  async markNotificationRead(id: string) {
    const response = await this.client.put(`/notifications/${id}/read`)
    return response.data
  }

  async markAllNotificationsRead() {
    const response = await this.client.put('/notifications/read-all')
    return response.data
  }

  // Categories & Skills
  async getCategories() {
    const response = await this.client.get('/categories')
    return response.data
  }

  async getSkills(params?: { search?: string }) {
    const response = await this.client.get('/skills', { params })
    return response.data
  }

  // Admin methods
  async getAdminStats() {
    const response = await this.client.get('/admin/stats')
    return response.data
  }

  async getAdminUsers(params?: Record<string, unknown>) {
    const response = await this.client.get('/admin/users', { params })
    return response.data
  }

  async verifyUser(userId: string) {
    const response = await this.client.put(`/admin/users/${userId}/verify`)
    return response.data
  }

  async banUser(userId: string, reason?: string) {
    const response = await this.client.put(`/admin/users/${userId}/ban`, { reason })
    return response.data
  }

  async approveJob(jobId: string) {
    const response = await this.client.put(`/admin/jobs/${jobId}/approve`)
    return response.data
  }

  async rejectJob(jobId: string, reason?: string) {
    const response = await this.client.put(`/admin/jobs/${jobId}/reject`, { reason })
    return response.data
  }

  // Utility
  setAccessToken(token: string) {
    this.accessToken = token
    if (typeof window !== 'undefined') {
      localStorage.setItem('accessToken', token)
    }
  }

  getAccessToken() {
    return this.accessToken
  }

  isAuthenticated() {
    return !!this.accessToken
  }
}

const api = new ApiClient()

// Jobs API
export const jobsApi = {
  get: (id: string) => api.getJob(id),
  search: (params: Record<string, unknown>) => api.searchJobs(params),
  getRecommended: () => api.getRecommendedJobs(),
  create: (data: Record<string, unknown>) => api.createJob(data),
  update: (id: string, data: Record<string, unknown>) => api.updateJob(id, data),
  delete: (id: string) => api.deleteJob(id),
  publish: (id: string) => api.publishJob(id),
  pause: (id: string) => api.pauseJob(id),
  getApplications: (jobId: string, params?: Record<string, unknown>) => api.getJobApplications(jobId, params),
}

// Applications API
export const applicationsApi = {
  getByJob: (jobId: string) => api.getJobApplications(jobId),
  apply: (jobId: string, data: { coverLetter?: string; proposedBudget?: number; proposedDuration?: number }) =>
    api.applyToJob(jobId, data),
  update: (jobId: string, applicationId: string, data: { status: string }) =>
    api.updateApplicationStatus(applicationId, data.status),
  withdraw: (id: string) => api.withdrawApplication(id),
  getMyApplications: (params?: Record<string, unknown>) => api.getMyApplications(params),
  get: (id: string) => api.getApplication(id),
}

export { api }
export default api