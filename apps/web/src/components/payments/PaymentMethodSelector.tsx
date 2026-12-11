'use client'

import { useState } from 'react'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Checkbox } from '@/components/ui/checkbox'
import {
  PAYMENT_PROVIDER_LABELS,
  PAYMENT_PROVIDER_USSD,
  PAYMENT_PROVIDER_COLORS,
  BENIN_PHONE_PREFIX,
} from '@job-express/shared/constants'

export type PaymentProvider = 'MTN_MOBILE_MONEY' | 'MOOV_MONEY' | 'CELTIIS_CASH' | 'FLUTTERWAVE' | 'STRIPE'

interface PaymentMethodOption {
  provider: PaymentProvider
  label: string
  ussdCode: string
  color: string
}

const PAYMENT_OPTIONS: PaymentMethodOption[] = [
  {
    provider: 'MTN_MOBILE_MONEY',
    label: PAYMENT_PROVIDER_LABELS.MTN_MOBILE_MONEY,
    ussdCode: PAYMENT_PROVIDER_USSD.MTN_MOBILE_MONEY,
    color: PAYMENT_PROVIDER_COLORS.MTN_MOBILE_MONEY,
  },
  {
    provider: 'MOOV_MONEY',
    label: PAYMENT_PROVIDER_LABELS.MOOV_MONEY,
    ussdCode: PAYMENT_PROVIDER_USSD.MOOV_MONEY,
    color: PAYMENT_PROVIDER_COLORS.MOOV_MONEY,
  },
  {
    provider: 'CELTIIS_CASH',
    label: PAYMENT_PROVIDER_LABELS.CELTIIS_CASH,
    ussdCode: PAYMENT_PROVIDER_USSD.CELTIIS_CASH,
    color: PAYMENT_PROVIDER_COLORS.CELTIIS_CASH,
  },
  {
    provider: 'FLUTTERWAVE',
    label: PAYMENT_PROVIDER_LABELS.FLUTTERWAVE,
    ussdCode: '',
    color: PAYMENT_PROVIDER_COLORS.FLUTTERWAVE,
  },
  {
    provider: 'STRIPE',
    label: PAYMENT_PROVIDER_LABELS.STRIPE,
    ussdCode: '',
    color: PAYMENT_PROVIDER_COLORS.STRIPE,
  },
]

interface PaymentMethodSelectorProps {
  selectedProvider?: PaymentProvider
  onProviderChange: (provider: PaymentProvider) => void
  phoneNumber?: string
  onPhoneChange: (phone: string) => void
  amount?: number
  showAmount?: boolean
  className?: string
  disabled?: boolean
  error?: string
  // For saved payment methods
  savedMethods?: Array<{ id: string; provider: PaymentProvider; phoneNumber: string; isDefault: boolean }>
  onSavedMethodSelect?: (method: { provider: PaymentProvider; phoneNumber: string }) => void
  onAddNewMethod?: () => void
}

export function PaymentMethodSelector({
  selectedProvider,
  onProviderChange,
  phoneNumber,
  onPhoneChange,
  amount,
  showAmount = true,
  className,
  disabled,
  error,
  savedMethods = [],
  onSavedMethodSelect,
  onAddNewMethod,
}: PaymentMethodSelectorProps) {
  const [useSavedMethod, setUseSavedMethod] = useState(false)
  const [selectedSavedMethod, setSelectedSavedMethod] = useState<typeof savedMethods[0] | null>(null)

  const handleSavedMethodClick = (method: typeof savedMethods[0]) => {
    setSelectedSavedMethod(method)
    setUseSavedMethod(true)
    onProviderChange(method.provider)
    onPhoneChange(method.phoneNumber)
    onSavedMethodClick?.(method)
  }

  const handleNewMethodClick = () => {
    setUseSavedMethod(false)
    setSelectedSavedMethod(null)
    onAddNewMethod?.()
  }

  return (
    <div className={cn('space-y-4', className)}>
      {/* Amount display */}
      {showAmount && amount && (
        <div className="bg-gradient-to-r from-green-50 to-emerald-50 border border-green-200 rounded-lg p-4">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-green-800">Montant à payer</span>
            <span className="text-2xl font-bold text-green-700">
              {amount.toLocaleString('fr-BJ')} FCFA
            </span>
          </div>
        </div>
      )}

      {/* Saved payment methods */}
      {savedMethods.length > 0 && (
        <Card className="border-blue-200">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium flex items-center gap-2">
              <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
              </svg>
              Moyens de paiement enregistrés
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {savedMethods.map((method) => {
                const option = PAYMENT_OPTIONS.find(o => o.provider === method.provider)
                return (
                  <button
                    key={method.id}
                    onClick={() => handleSavedMethodClick(method)}
                    className={cn(
                      'w-full p-3 rounded-lg border-2 transition-all text-left flex items-center gap-3',
                      selectedSavedMethod?.id === method.id
                        ? 'border-blue-500 bg-blue-50'
                        : 'border-gray-200 hover:border-gray-300'
                    )}
                    disabled={disabled}
                  >
                    <RadioGroupItem value={method.id} className="sr-only" />
                    <div
                      className={cn(
                        'w-8 h-8 rounded-lg flex items-center justify-center text-white font-bold text-xs',
                        option?.color
                      )}
                    >
                      {option?.label.charAt(0)}
                    </div>
                    <div className="flex-1">
                      <p className="font-medium text-sm">{option?.label}</p>
                      <p className="text-xs text-gray-500">{method.phoneNumber}</p>
                    </div>
                    {method.isDefault && (
                      <span className="text-xs bg-green-100 text-green-700 px-2 py-1 rounded">
                        Défaut
                      </span>
                    )}
                  </button>
                )
              })}
              <button
                onClick={handleNewMethodClick}
                className={cn(
                  'w-full p-3 rounded-lg border-2 border-dashed border-gray-300 text-gray-500 hover:border-blue-500 hover:text-blue-600 transition-all flex items-center justify-center gap-2',
                  disabled && 'opacity-50 cursor-not-allowed'
                )}
                disabled={disabled}
              >
                <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                </svg>
                Ajouter un nouveau moyen
              </button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* New payment method form */}
      {!useSavedMethod || savedMethods.length === 0 ? (
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">
              {savedMethods.length > 0 ? 'Nouveau moyen de paiement' : 'Choisir un moyen de paiement'}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {/* Provider selection */}
            <div>
              <Label className="block text-sm font-medium mb-2">Fournisseur</Label>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {PAYMENT_OPTIONS.map((option) => (
                  <button
                    key={option.provider}
                    onClick={() => {
                      onProviderChange(option.provider)
                      setUseSavedMethod(false)
                      setSelectedSavedMethod(null)
                    }}
                    className={cn(
                      'p-3 rounded-lg border-2 transition-all flex flex-col items-center gap-2',
                      selectedProvider === option.provider
                        ? `border-2 ${option.color} bg-gradient-to-br from-transparent to-[${option.color}15]`
                        : 'border-gray-200 hover:border-gray-300'
                    )}
                    disabled={disabled}
                  >
                    <div className={cn('w-10 h-10 rounded-lg flex items-center justify-center text-white font-bold', option.color)}>
                      {option.label.charAt(0)}
                    </div>
                    <span className="text-sm font-medium">{option.label}</span>
                    {option.ussdCode && (
                      <span className="text-xs text-gray-500 bg-gray-100 px-2 py-0.5 rounded">
                        {option.ussdCode}
                      </span>
                    )}
                  </button>
                ))}
              </div>
            </div>

            {/* Phone number input */}
            <div>
              <Label className="block text-sm font-medium mb-2">Numéro de téléphone</Label>
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500">
                  {BENIN_PHONE_PREFIX}
                </span>
                <Input
                  type="tel"
                  placeholder="XX XX XX XX"
                  value={phoneNumber?.replace(BENIN_PHONE_PREFIX, '') || ''}
                  onChange={(e) => onPhoneChange(BENIN_PHONE_PREFIX + ' ' + e.target.value.replace(/\s/g, ''))}
                  className="pl-14"
                  disabled={disabled}
                  maxLength={13}
                  inputMode="numeric"
                />
              </div>
              {error && <p className="text-sm text-red-500 mt-1">{error}</p>}
            </div>

            {/* USSD instruction for mobile money */}
            {selectedProvider && ['MTN_MOBILE_MONEY', 'MOOV_MONEY', 'CELTIIS_CASH'].includes(selectedProvider) && amount && (
              <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-3">
                <p className="text-sm text-yellow-800">
                  <strong>Instructions :</strong> Composez le code USSD ci-dessous pour autoriser le paiement de
                  <strong>{amount.toLocaleString('fr-BJ')} FCFA</strong>
                </p>
                <div className="mt-2 font-mono text-lg font-bold text-yellow-700 bg-white px-3 py-2 rounded border border-yellow-300">
                  {PAYMENT_OPTIONS.find(o => o.provider === selectedProvider)?.ussdCode}
                </div>
              </div>
            )}

            {/* Save as default checkbox */}
            <div className="flex items-center gap-2">
              <Checkbox id="save-as-default" />
              <Label htmlFor="save-as-default" className="text-sm">
                Enregistrer comme moyen de paiement par défaut
              </Label>
            </div>
          </CardContent>
        </Card>
      ) : (
        <div className="text-center py-4">
          <p className="text-gray-500">Utilisation du moyen enregistré</p>
          <button
            onClick={handleNewMethodClick}
            className="text-sm text-blue-600 hover:underline mt-2 inline-block"
          >
            Changer de moyen
          </button>
        </div>
      )}
    </div>
  )
}