'use client'

import { useState } from 'react'
import { cn } from '@/lib/utils'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@job-express/ui'
import { Badge } from '@/components/ui/badge'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { formatCFA } from '@job-express/shared/constants'
import {
  Wallet,
  DollarSign,
  TrendingUp,
  ArrowDown,
  ArrowUp,
  CreditCard,
  History,
  Download,
  BarChart3,
} from 'lucide-react'
import { PaymentMethodSelector, PaymentProvider } from './PaymentMethodSelector'
import { useWorkerDashboard, useWorkerEarnings, useWorkerEarningsChart, useRequestWithdrawal, useWorkerWithdrawals, useWorkerPaymentMethods, useAddWorkerPaymentMethod } from '@/hooks/use-payments'

export function WorkerEarningsDashboard() {
  const [showWithdrawal, setShowWithdrawal] = useState(false)
  const [withdrawAmount, setWithdrawAmount] = useState('')
  const [withdrawProvider, setWithdrawProvider] = useState<PaymentProvider>('MTN_MOBILE_MONEY')
  const [withdrawPhone, setWithdrawPhone] = useState('')
  const [chartPeriod, setChartPeriod] = useState<'week' | 'month' | 'year'>('month')

  const { data: dashboardData, isLoading: dashboardLoading } = useWorkerDashboard()
  const { data: earningsData, isLoading: earningsLoading } = useWorkerEarnings()
  const { data: chartData, isLoading: chartLoading } = useWorkerEarningsChart(chartPeriod)
  const { data: withdrawalsData, isLoading: withdrawalsLoading } = useWorkerWithdrawals()

  const withdrawalMutation = useRequestWithdrawal({
    onSuccess: () => {
      setWithdrawAmount('')
      setWithdrawPhone('')
      setShowWithdrawal(false)
    },
  })

  const addMethodMutation = useAddWorkerPaymentMethod()

  const handleWithdrawal = () => {
    if (!withdrawAmount || !withdrawPhone) return
    withdrawalMutation.mutate({
      amount: parseInt(withdrawAmount),
      provider: withdrawProvider,
      phoneNumber: withdrawPhone,
    })
  }

  // Calculate max withdrawable amount
  const maxWithdrawable = earningsData?.availableBalance || 0

  return (
    <div className="space-y-6">
      {/* Earnings Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-500">Total gagné</p>
                <p className="text-2xl font-bold text-gray-900 mt-1">
                  {earningsLoading ? <div className="w-32 h-8 bg-gray-100 rounded animate-pulse" /> : formatCFA(earningsData?.totalEarnings || 0)}
                </p>
              </div>
              <div className="w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center">
                <DollarSign className="h-6 w-6 text-green-600" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-500">En attente</p>
                <p className="text-2xl font-bold text-amber-600 mt-1">
                  {earningsLoading ? <div className="w-32 h-8 bg-gray-100 rounded animate-pulse" /> : formatCFA(earningsData?.pendingEarnings || 0)}
                </p>
              </div>
              <div className="w-12 h-12 bg-amber-100 rounded-lg flex items-center justify-center">
                <TrendingUp className="h-6 w-6 text-amber-600" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-gradient-to-br from-emerald-500 to-green-600 text-white">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-white/80">Disponible pour retrait</p>
                <p className="text-2xl font-bold mt-1">
                  {earningsLoading ? <div className="w-32 h-8 bg-white/20 rounded animate-pulse" /> : formatCFA(maxWithdrawable)}
                </p>
              </div>
              <div className="w-12 h-12 bg-white/20 rounded-lg flex items-center justify-center">
                <Wallet className="h-6 w-6" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-500">Total retiré</p>
                <p className="text-2xl font-bold text-gray-900 mt-1">
                  {earningsLoading ? <div className="w-32 h-8 bg-gray-100 rounded animate-pulse" /> : formatCFA(earningsData?.totalWithdrawn || 0)}
                </p>
              </div>
              <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center">
                <ArrowDown className="h-6 w-6 text-blue-600" />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Stats Row */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card>
          <CardContent className="p-4 text-center">
            <p className="text-2xl font-bold text-gray-900">{dashboardData?.activeJobs || 0}</p>
            <p className="text-sm text-gray-500">Missions en cours</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 text-center">
            <p className="text-2xl font-bold text-gray-900">{dashboardData?.completedJobs || 0}</p>
            <p className="text-sm text-gray-500">Missions terminées</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 text-center">
            <p className="text-2xl font-bold text-amber-600">{dashboardData?.pendingWithdrawals || 0}</p>
            <p className="text-sm text-gray-500">Retraits en attente</p>
          </CardContent>
        </Card>
      </div>

      {/* Main Content Tabs */}
      <Tabs defaultValue="overview" className="space-y-4">
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="overview">
            <BarChart3 className="h-4 w-4 mr-2" />
            Vue d'ensemble
          </TabsTrigger>
          <TabsTrigger value="withdraw">
            <ArrowDown className="h-4 w-4 mr-2" />
            Retirer
          </TabsTrigger>
          <TabsTrigger value="history">
            <History className="h-4 w-4 mr-2" />
            Retraits
          </TabsTrigger>
          <TabsTrigger value="methods">
            <CreditCard className="h-4 w-4 mr-2" />
            Moyens
          </TabsTrigger>
        </TabsList>

        {/* Overview Tab */}
        <TabsContent value="overview" className="space-y-6">
          {/* Earnings Chart */}
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="flex items-center gap-2">
                <BarChart3 className="h-5 w-5" />
                Évolution des gains
              </CardTitle>
              <Select value={chartPeriod} onValueChange={setChartPeriod}>
                <SelectTrigger className="w-[180px]">
                  <SelectValue placeholder="Période" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="week">7 derniers jours</SelectItem>
                  <SelectItem value="month">Mois courant</SelectItem>
                  <SelectItem value="year">Année courante</SelectItem>
                </SelectContent>
              </Select>
            </CardHeader>
            <CardContent>
              {chartLoading ? (
                <div className="h-64 flex items-center justify-center">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600" />
                </div>
              ) : chartData && chartData.length > 0 ? (
                <div className="h-64">
                  <svg viewBox="0 0 100% 100%" preserveAspectRatio="none" className="w-full h-full">
                    {/* Simple SVG chart */}
                    <defs>
                      <linearGradient id="earningsGradient" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#10b981" stopOpacity="0.3" />
                        <stop offset="100%" stopColor="#10b981" stopOpacity="0" />
                      </linearGradient>
                    </defs>
                    {/* This would be replaced with a proper chart library like Recharts */}
                    <rect width="100%" height="100%" fill="url(#earningsGradient)" />
                    <text x="50%" y="50%" dominantBaseline="middle" textAnchor="middle" fill="#9ca3af" fontSize="14">
                      Graphique des gains - {chartData.length} points de données
                    </text>
                  </svg>
                </div>
              ) : (
                <div className="h-64 flex items-center justify-center text-gray-500">
                  Aucune donnée pour cette période
                </div>
              )}
            </CardContent>
          </Card>

          {/* Earnings Breakdown */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <Card>
              <CardHeader>
                <CardTitle>Détail par type</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {earningsData?.byType && Object.entries(earningsData.byType).map(([key, value]) => (
                    <div key={key} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                      <span className="text-sm text-gray-600 capitalize">{key.replace(/_/g, ' ')}</span>
                      <div className="text-right">
                        <p className="font-medium">{formatCFA(value.amount)}</p>
                        <p className="text-xs text-gray-500">{value.count} transactions</p>
                      </div>
                    </div>
                  ))}
                  {(!earningsData?.byType || Object.keys(earningsData.byType).length === 0) && (
                    <p className="text-center text-gray-500 py-4">Aucune donnée disponible</p>
                  )}
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Wallet className="h-5 w-5" />
                  Actions rapides
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <Button
                  onClick={() => setShowWithdrawal(true)}
                  disabled={maxWithdrawable < 1000}
                  className="w-full justify-start gap-3"
                >
                  <ArrowDown className="h-5 w-5" />
                  <div>
                    <p className="font-medium">Retirer des fonds</p>
                    <p className="text-sm text-gray-500">Disponible: {formatCFA(maxWithdrawable)}</p>
                  </div>
                </Button>
                <Button variant="outline" className="w-full justify-start gap-3">
                  <Download className="h-5 w-5" />
                  <div>
                    <p className="font-medium">Exporter l'historique</p>
                    <p className="text-sm text-gray-500">Télécharger en CSV/PDF</p>
                  </div>
                </Button>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* Withdraw Tab */}
        <TabsContent value="withdraw" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <ArrowDown className="h-5 w-5" />
                Demander un retrait
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {showWithdrawal ? (
                <>
                  <div className="p-4 bg-green-50 border border-green-200 rounded-lg">
                    <div className="flex items-center gap-2 text-green-700">
                      <Wallet className="h-5 w-5" />
                      <span className="font-medium">Solde disponible: {formatCFA(maxWithdrawable)}</span>
                    </div>
                    <p className="text-sm text-green-600 mt-1">Minimum: 1 000 FCFA</p>
                  </div>

                  <PaymentMethodSelector
                    selectedProvider={withdrawProvider}
                    onProviderChange={setWithdrawProvider}
                    phoneNumber={withdrawPhone}
                    onPhoneChange={setWithdrawPhone}
                    amount={withdrawAmount ? parseInt(withdrawAmount) : undefined}
                    showAmount={!!withdrawAmount}
                  />

                  <div className="space-y-4">
                    <div>
                      <Label htmlFor="withdraw-amount" className="block text-sm font-medium mb-2">
                        Montant à retirer (FCFA)
                      </Label>
                      <Input
                        id="withdraw-amount"
                        type="number"
                        placeholder="Ex: 5000"
                        value={withdrawAmount}
                        onChange={(e) => setWithdrawAmount(e.target.value)}
                        min="1000"
                        max={maxWithdrawable}
                        step="100"
                        className="text-lg"
                        inputMode="numeric"
                      />
                      <p className="text-xs text-gray-500 mt-1">Minimum 1 000 FCFA, Maximum {formatCFA(maxWithdrawable)}</p>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                      {[1000, 5000, 10000, 20000].map((amount) => {
                        if (amount > maxWithdrawable) return null
                        return (
                          <button
                            key={amount}
                            type="button"
                            onClick={() => setWithdrawAmount(amount.toString())}
                            className={cn(
                              'p-3 rounded-lg border-2 transition-all font-medium',
                              withdrawAmount === amount.toString()
                                ? 'border-blue-500 bg-blue-50 text-blue-600'
                                : 'border-gray-200 hover:border-gray-300'
                            )}
                          >
                            {formatCFA(amount)}
                          </button>
                        )
                      })}
                    </div>

                    <div className="flex gap-2">
                      <Button
                        onClick={handleWithdrawal}
                        disabled={withdrawalMutation.isPending || !withdrawAmount || !withdrawPhone || parseInt(withdrawAmount) > maxWithdrawable}
                        className="flex-1"
                        size="lg"
                      >
                        {withdrawalMutation.isPending ? (
                          <>
                            <svg className="mr-2 h-4 w-4 animate-spin" fill="none" viewBox="0 0 24 24">
                              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                            </svg>
                            Traitement...
                          </>
                        ) : (
                          'Demander le retrait'
                        )}
                      </Button>
                      <Button variant="outline" onClick={() => setShowWithdrawal(false)} className="flex-1">
                        Annuler
                      </Button>
                    </div>
                  </div>
                </>
              ) : (
                <div className="text-center py-8">
                  <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
                    <ArrowDown className="h-8 w-8 text-gray-400" />
                  </div>
                  <h3 className="text-lg font-medium text-gray-900">Retirer vos gains</h3>
                  <p className="text-gray-500 mt-1">
                    Transférez vos gains vers votre compte Mobile Money
                  </p>
                  <p className="text-sm text-gray-400 mt-2">
                    Disponible: <strong>{formatCFA(maxWithdrawable)}</strong>
                  </p>
                  <Button
                    onClick={() => setShowWithdrawal(true)}
                    disabled={maxWithdrawable < 1000}
                    className="mt-4 w-full sm:w-auto"
                  >
                    Initier un retrait
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Withdrawals History Tab */}
        <TabsContent value="history" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <History className="h-5 w-5" />
                Historique des retraits
              </CardTitle>
            </CardHeader>
            <CardContent>
              {withdrawalsLoading ? (
                <div className="space-y-2">
                  {[1, 2, 3].map((i) => (
                    <div key={i} className="h-16 bg-gray-100 rounded animate-pulse" />
                  ))}
                </div>
              ) : withdrawalsData?.data && withdrawalsData.data.length > 0 ? (
                <div className="space-y-2">
                  {withdrawalsData.data.map((tx: any) => (
                    <div key={tx.id} className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
                      <div className="flex items-center gap-4">
                        <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center">
                          <ArrowDown className="h-5 w-5 text-blue-600" />
                        </div>
                        <div>
                          <p className="font-medium">Retrait vers {tx.provider}</p>
                          <p className="text-sm text-gray-500">
                            {new Date(tx.createdAt).toLocaleDateString('fr-BJ', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' })}
                          </p>
                        </div>
                      </div>
                      <div className="text-right">
                        <p className="text-lg font-bold text-gray-900">- {formatCFA(tx.amount)}</p>
                        <Badge
                          variant={
                            tx.status === 'COMPLETED' ? 'default' :
                            tx.status === 'PROCESSING' ? 'secondary' : 'destructive'
                          }
                          className="ml-2"
                        >
                          {tx.status}
                        </Badge>
                      </div>
                    </div>
                  ))}
                  {withdrawalsData.meta && withdrawalsData.meta.hasNext && (
                    <Button variant="outline" className="w-full mt-4">
                      Charger plus
                    </Button>
                  )}
                </div>
              ) : (
                <p className="text-center text-gray-500 py-8">Aucun retrait effectué</p>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Payment Methods Tab */}
        <TabsContent value="methods" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <CreditCard className="h-5 w-5" />
                Moyens de paiement pour retraits
              </CardTitle>
            </CardHeader>
            <CardContent>
              <PaymentMethodSelector
                savedMethods={[]} // Would come from useWorkerPaymentMethods
                selectedProvider={withdrawProvider}
                onProviderChange={setWithdrawProvider}
                phoneNumber={withdrawPhone}
                onPhoneChange={setWithdrawPhone}
                onAddNewMethod={() => setShowWithdrawal(true)}
              />
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  )
}