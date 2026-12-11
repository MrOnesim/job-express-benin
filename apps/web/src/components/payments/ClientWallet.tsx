'use client'

import { useState } from 'react'
import { cn } from '@/lib/utils'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@job-express/ui'
import { Badge } from '@/components/ui/badge'
import { formatCFA } from '@job-express/shared/constants'
import {
  Wallet,
  PlusCircle,
  CreditCard,
  History,
  ArrowDown,
  ArrowUp,
  RefreshCw,
  Settings,
} from 'lucide-react'
import { PaymentMethodSelector, PaymentProvider } from './PaymentMethodSelector'
import { useWalletBalance, useFundWallet, usePaymentMethods, useAddPaymentMethod, useRemovePaymentMethod } from '@/hooks/use-payments'

export function ClientWallet() {
  const [showAddMethod, setShowAddMethod] = useState(false)
  const [fundAmount, setFundAmount] = useState('')
  const [fundProvider, setFundProvider] = useState<PaymentProvider>('MTN_MOBILE_MONEY')
  const [fundPhone, setFundPhone] = useState('')

  const { data: walletData, isLoading: walletLoading, refetch: refetchWallet } = useWalletBalance()
  const { data: methodsData, isLoading: methodsLoading } = usePaymentMethods()

  const fundWalletMutation = useFundWallet({
    onSuccess: () => {
      setFundAmount('')
      setFundPhone('')
      refetchWallet()
    },
  })

  const addMethodMutation = useAddPaymentMethod({
    onSuccess: () => {
      setShowAddMethod(false)
    },
  })

  const removeMethodMutation = useRemovePaymentMethod()

  const handleFundWallet = () => {
    if (!fundAmount || !fundPhone) return
    fundWalletMutation.mutate({
      amount: parseInt(fundAmount),
      provider: fundProvider,
      phoneNumber: fundPhone,
    })
  }

  const handleAddMethod = () => {
    if (!fundProvider || !fundPhone) return
    addMethodMutation.mutate({
      provider: fundProvider,
      phoneNumber: fundPhone,
      isDefault: methodsData?.length === 0,
    })
  }

  return (
    <div className="space-y-6">
      {/* Wallet Balance */}
      <Card className="bg-gradient-to-br from-green-500 to-emerald-600 text-white">
        <CardContent className="p-6">
          <div className="flex items-center justify-between">
            <div>
              <div className="flex items-center gap-2 text-white/80 text-sm mb-2">
                <Wallet className="h-5 w-5" />
                <span>Solde du portefeuille</span>
              </div>
              <div className="text-4xl font-bold">
                {walletLoading ? (
                  <div className="w-48 h-10 bg-white/20 rounded animate-pulse" />
                ) : (
                  formatCFA(walletData?.balance || 0)
                )}
              </div>
              <p className="text-white/70 text-sm mt-1">
                Disponible pour financer vos missions
              </p>
            </div>
            <div className="flex gap-2">
              <Button
                variant="secondary"
                className="bg-white/10 hover:bg-white/20 text-white border-white/20"
                onClick={() => refetchWallet()}
                disabled={walletLoading}
              >
                <RefreshCw className="h-4 w-4 mr-2" />
                Actualiser
              </Button>
              <Button onClick={() => setShowAddMethod(true)} className="bg-white text-green-600 hover:bg-white/90">
                <PlusCircle className="h-4 w-4 mr-2" />
                Recharger
              </Button>
            </div>
          </div>

          {/* Quick stats */}
          <div className="grid grid-cols-4 gap-4 mt-6 pt-6 border-t border-white/20">
            <div className="text-center">
              <p className="text-2xl font-bold">{formatCFA(walletData?.totalDeposited || 0)}</p>
              <p className="text-white/70 text-xs">Total déposé</p>
            </div>
            <div className="text-center">
              <p className="text-2xl font-bold">{formatCFA(walletData?.totalInEscrow || 0)}</p>
              <p className="text-white/70 text-xs">En escrow</p>
            </div>
            <div className="text-center">
              <p className="text-2xl font-bold">{formatCFA(walletData?.totalWithdrawn || 0)}</p>
              <p className="text-white/70 text-xs">Total retiré</p>
            </div>
            <div className="text-center">
              <p className="text-2xl font-bold">{formatCFA(walletData?.totalRefunded || 0)}</p>
              <p className="text-white/70 text-xs">Total remboursé</p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Tabs for different sections */}
      <Tabs defaultValue="methods" className="space-y-4">
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="methods">
            <CreditCard className="h-4 w-4 mr-2" />
            Moyens de paiement
          </TabsTrigger>
          <TabsTrigger value="fund">
            <PlusCircle className="h-4 w-4 mr-2" />
            Recharger
          </TabsTrigger>
          <TabsTrigger value="history">
            <History className="h-4 w-4 mr-2" />
            Historique
          </TabsTrigger>
        </TabsList>

        {/* Payment Methods Tab */}
        <TabsContent value="methods" className="space-y-4">
          <PaymentMethodSelector
            savedMethods={methodsData || []}
            selectedProvider={fundProvider}
            onProviderChange={setFundProvider}
            phoneNumber={fundPhone}
            onPhoneChange={setFundPhone}
            onSavedMethodSelect={(method) => {
              setFundProvider(method.provider)
              setFundPhone(method.phoneNumber)
            }}
            onAddNewMethod={() => setShowAddMethod(true)}
            disabled={methodsLoading}
          />

          {showAddMethod && (
            <Card className="border-blue-500">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <PlusCircle className="h-5 w-5" />
                  Ajouter un moyen de paiement
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <PaymentMethodSelector
                  selectedProvider={fundProvider}
                  onProviderChange={setFundProvider}
                  phoneNumber={fundPhone}
                  onPhoneChange={setFundPhone}
                  showAmount={false}
                />
                <div className="flex gap-2">
                  <Button onClick={handleAddMethod} disabled={addMethodMutation.isPending}>
                    {addMethodMutation.isPending ? 'Ajout...' : 'Enregistrer'}
                  </Button>
                  <Button variant="outline" onClick={() => setShowAddMethod(false)}>
                    Annuler
                  </Button>
                </div>
              </CardContent>
            </Card>
          )}

          {(methodsData || []).length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Settings className="h-5 w-5" />
                  Moyens enregistrés
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  {(methodsData || []).map((method) => (
                    <div key={method.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-lg bg-blue-100 flex items-center justify-center">
                          <CreditCard className="h-5 w-5 text-blue-600" />
                        </div>
                        <div>
                          <p className="font-medium">{method.provider.replace('_', ' ')}</p>
                          <p className="text-sm text-gray-500">{method.phoneNumber}</p>
                        </div>
                        {method.isDefault && (
                          <Badge className="bg-green-100 text-green-700">Défaut</Badge>
                        )}
                      </div>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => removeMethodMutation.mutate(method.id)}
                        disabled={removeMethodMutation.isPending}
                        className="text-red-500 hover:bg-red-50"
                      >
                        <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                        </svg>
                      </Button>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}
        </TabsContent>

        {/* Fund Wallet Tab */}
        <TabsContent value="fund" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <PlusCircle className="h-5 w-5" />
                Recharger le portefeuille
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <PaymentMethodSelector
                selectedProvider={fundProvider}
                onProviderChange={setFundProvider}
                phoneNumber={fundPhone}
                onPhoneChange={setFundPhone}
                amount={fundAmount ? parseInt(fundAmount) : undefined}
                showAmount={!!fundAmount}
              />

              <div className="space-y-4">
                <div>
                  <Label htmlFor="fund-amount" className="block text-sm font-medium mb-2">
                    Montant (FCFA)
                  </Label>
                  <Input
                    id="fund-amount"
                    type="number"
                    placeholder="Ex: 10000"
                    value={fundAmount}
                    onChange={(e) => setFundAmount(e.target.value)}
                    min="500"
                    step="500"
                    className="text-lg"
                    inputMode="numeric"
                  />
                  <p className="text-xs text-gray-500 mt-1">Minimum 500 FCFA</p>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {[1000, 5000, 10000, 20000].map((amount) => (
                    <button
                      key={amount}
                      type="button"
                      onClick={() => setFundAmount(amount.toString())}
                      className={cn(
                        'p-3 rounded-lg border-2 transition-all font-medium',
                        fundAmount === amount.toString()
                          ? 'border-blue-500 bg-blue-50 text-blue-600'
                          : 'border-gray-200 hover:border-gray-300'
                      )}
                    >
                      {formatCFA(amount)}
                    </button>
                  ))}
                </div>

                <Button
                  onClick={handleFundWallet}
                  disabled={fundWalletMutation.isPending || !fundAmount || !fundPhone}
                  className="w-full"
                  size="lg"
                >
                  {fundWalletMutation.isPending ? (
                    <>
                      <svg className="mr-2 h-4 w-4 animate-spin" fill="none" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                      </svg>
                      Traitement...
                    </>
                  ) : (
                    'Recharger le portefeuille'
                  )}
                </Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* History Tab */}
        <TabsContent value="history" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <History className="h-5 w-5" />
                Historique des transactions
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                <p className="text-center text-gray-500 py-8">
                  L'historique des transactions sera affiché ici.
                  Connectez le hook useClientTransactions pour voir les données réelles.
                </p>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  )
}