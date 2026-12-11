'use client'

import { cn } from '@/lib/utils'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Progress } from '@/components/ui/progress'
import { Button } from '@/components/ui/button'
import { Separator } from '@/components/ui/separator'
import {
  ESCROW_STATUS_LABELS,
  ESCROW_STATUS_COLORS,
  RELEASE_TRIGGER_LABELS,
  formatCFA,
} from '@job-express/shared/constants'
import {
  Shield,
  Clock,
  CheckCircle,
  XCircle,
  AlertCircle,
  DollarSign,
  ArrowRight,
  RefreshCw,
  Gavel,
  Info,
} from 'lucide-react'

type EscrowStatus = 'CREATED' | 'FUNDED' | 'HELD' | 'RELEASED' | 'REFUNDED' | 'DISPUTED'
type ReleaseTrigger = 'CLIENT_CONFIRMATION' | 'WORKER_COMPLETION' | 'AUTO_RELEASE' | 'ADMIN_ACTION' | 'DISPUTE_RESOLUTION'

interface EscrowAccount {
  id: string
  amount: number
  platformFee: number
  workerAmount: number
  status: EscrowStatus
  paymentProvider?: string
  fundedAt?: string
  releasedAt?: string
  refundedAt?: string
  autoReleaseAt?: string
  releaseTriggeredBy?: ReleaseTrigger
  disputeId?: string
  job?: {
    id: string
    title: string
    status: string
    selectedWorker?: { id: string; firstName: string; lastName: string }
  }
  client?: { id: string; firstName: string; lastName: string }
  worker?: { id: string; firstName: string; lastName: string }
  transactions?: Array<{
    id: string
    type: string
    amount: number
    status: string
    createdAt: string
  }>
}

interface EscrowStatusProps {
  escrow: EscrowAccount
  userRole?: 'CLIENT' | 'WORKER' | 'ADMIN'
  showActions?: boolean
  onRelease?: () => void
  onRefund?: () => void
  onDispute?: () => void
  className?: string
}

const STATUS_STEPS = [
  { key: 'CREATED', label: 'Créé', icon: Shield },
  { key: 'FUNDED', label: 'Financé', icon: DollarSign },
  { key: 'HELD', label: 'Bloqué', icon: Shield },
  { key: 'RELEASED', label: 'Libéré', icon: CheckCircle },
  { key: 'REFUNDED', label: 'Remboursé', icon: ArrowRight },
  { key: 'DISPUTED', label: 'En litige', icon: Gavel },
] as const

function StatusIcon({ status, isActive, isCompleted }: { status: EscrowStatus; isActive: boolean; isCompleted: boolean }) {
  const colors = ESCROW_STATUS_COLORS[status]
  const IconComponent = STATUS_STEPS.find(s => s.key === status)?.icon || Shield

  if (isCompleted) {
    return (
      <div className="relative flex items-center justify-center">
        <div className={cn('w-8 h-8 rounded-full flex items-center justify-center', `bg-${colors}-500`)}>
          <CheckCircle className="w-5 h-5 text-white" />
        </div>
      </div>
    )
  }

  if (isActive) {
    return (
      <div className="relative flex items-center justify-center">
        <div className={cn('w-8 h-8 rounded-full border-2 border-current flex items-center justify-center', `border-${colors}-500 text-${colors}-500`)}>
          <IconComponent className="w-5 h-5" />
        </div>
        <div className="absolute inset-0 rounded-full border-2 border-current animate-ping opacity-75" style={{ borderColor: `var(--${colors}-500)` }} />
      </div>
    )
  }

  return (
    <div className="relative flex items-center justify-center">
      <div className="w-8 h-8 rounded-full border-2 border-gray-300 flex items-center justify-center text-gray-400">
        <IconComponent className="w-5 h-5" />
      </div>
    </div>
  )
}

function StatusBadge({ status }: { status: EscrowStatus }) {
  const colors = ESCROW_STATUS_COLORS[status]
  const label = ESCROW_STATUS_LABELS[status]

  return (
    <Badge className={cn('text-sm px-3 py-1', `bg-${colors}-100 text-${colors}-800 border border-${colors}-200`)}>
      {label}
    </Badge>
  )
}

export function EscrowStatus({ escrow, userRole, showActions = true, onRelease, onRefund, onDispute, className }: EscrowStatusProps) {
  const statusOrder = ['CREATED', 'FUNDED', 'HELD', 'RELEASED', 'REFUNDED', 'DISPUTED']
  const currentIndex = statusOrder.indexOf(escrow.status)
  const isDisputed = escrow.status === 'DISPUTED'

  // Determine progress
  const getProgress = () => {
    if (isDisputed) return 60 // Middle
    if (['RELEASED', 'REFUNDED'].includes(escrow.status)) return 100
    return ((currentIndex + 1) / (statusOrder.length - 1)) * 100
  }

  const isFinal = ['RELEASED', 'REFUNDED', 'DISPUTED'].includes(escrow.status)

  return (
    <Card className={cn('overflow-hidden', className)}>
      <CardHeader className="pb-3">
        <div className="flex items-start justify-between gap-4">
          <div className="flex-1">
            <CardTitle className="text-lg flex items-center gap-2">
              <Shield className="h-5 w-5 text-blue-600" />
              Compte Escrow
            </CardTitle>
            <p className="text-sm text-gray-500 mt-1">
              {escrow.job?.title || 'Mission non spécifiée'}
            </p>
          </div>
          <StatusBadge status={escrow.status} />
        </div>
      </CardHeader>

      <CardContent className="space-y-6">
        {/* Progress Timeline */}
        <div className="relative">
          {/* Connecting line */}
          <div className="absolute left-4 right-4 top-8 h-0.5 bg-gray-200" />
          <div
            className="absolute left-4 top-8 h-0.5 bg-blue-500 transition-all duration-500"
            style={{ width: `${getProgress()}%` }}
          />

          {/* Steps */}
          <div className="flex items-start justify-between relative z-10">
            {STATUS_STEPS.map((step, index) => {
              const stepStatus = step.key as EscrowStatus
              const isCompleted = index < currentIndex && !isDisputed
              const isActive = index === currentIndex && !isFinal
              const isCurrentDisputed = isDisputed && index === currentIndex

              return (
                <div key={step.key} className="flex flex-col items-center flex-1">
                  <StatusIcon
                    status={stepStatus}
                    isActive={isActive || isCurrentDisputed}
                    isCompleted={isCompleted}
                  />
                  <span className={cn('text-xs text-center mt-1 font-medium', isActive || isCompleted ? 'text-blue-600' : 'text-gray-500')}>
                    {step.label}
                  </span>
                </div>
              )
            })}
          </div>
        </div>

        {/* Amount Details */}
        <div className="grid grid-cols-3 gap-4 p-4 bg-gray-50 rounded-lg">
          <div className="text-center">
            <p className="text-xs text-gray-500 uppercase tracking-wide">Montant total</p>
            <p className="text-xl font-bold text-gray-900">{formatCFA(escrow.amount)}</p>
          </div>
          <div className="text-center border-x border-gray-200">
            <p className="text-xs text-gray-500 uppercase tracking-wide">Frais plateforme</p>
            <p className="text-xl font-bold text-amber-600">{formatCFA(escrow.platformFee)}</p>
          </div>
          <div className="text-center">
            <p className="text-xs text-gray-500 uppercase tracking-wide">Pour le worker</p>
            <p className="text-xl font-bold text-green-600">{formatCFA(escrow.workerAmount)}</p>
          </div>
        </div>

        {/* Key Dates */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {escrow.fundedAt && (
            <div className="p-3 bg-green-50 rounded-lg border border-green-100">
              <div className="flex items-center gap-2 text-green-700">
                <Clock className="h-4 w-4" />
                <span className="text-sm font-medium">Financé le</span>
              </div>
              <p className="text-sm mt-1">{new Date(escrow.fundedAt).toLocaleDateString('fr-BJ', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' })}</p>
            </div>
          )}
          {escrow.releasedAt && (
            <div className="p-3 bg-emerald-50 rounded-lg border border-emerald-100">
              <div className="flex items-center gap-2 text-emerald-700">
                <CheckCircle className="h-4 w-4" />
                <span className="text-sm font-medium">Libéré le</span>
              </div>
              <p className="text-sm mt-1">{new Date(escrow.releasedAt).toLocaleDateString('fr-BJ', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' })}</p>
              {escrow.releaseTriggeredBy && (
                <p className="text-xs text-emerald-600 mt-1">
                  Via: {RELEASE_TRIGGER_LABELS[escrow.releaseTriggeredBy as ReleaseTrigger]}
                </p>
              )}
            </div>
          )}
          {escrow.refundedAt && (
            <div className="p-3 bg-red-50 rounded-lg border border-red-100">
              <div className="flex items-center gap-2 text-red-700">
                <ArrowRight className="h-4 w-4" />
                <span className="text-sm font-medium">Remboursé le</span>
              </div>
              <p className="text-sm mt-1">{new Date(escrow.refundedAt).toLocaleDateString('fr-BJ', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' })}</p>
            </div>
          )}
          {escrow.autoReleaseAt && !escrow.releasedAt && !escrow.refundedAt && !isDisputed && (
            <div className="p-3 bg-yellow-50 rounded-lg border border-yellow-100 sm:col-span-3">
              <div className="flex items-center gap-2 text-yellow-700">
                <RefreshCw className="h-4 w-4 animate-spin" />
                <span className="text-sm font-medium">Libération automatique prévue</span>
              </div>
              <p className="text-sm mt-1">
                {new Date(escrow.autoReleaseAt).toLocaleDateString('fr-BJ', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' })}
                {new Date(escrow.autoReleaseAt) < new Date() && ' (en retard)'}
              </p>
            </div>
          )}
        </div>

        {/* Dispute info */}
        {isDisputed && escrow.disputeId && (
          <div className="p-4 bg-orange-50 rounded-lg border border-orange-200">
            <div className="flex items-start gap-3">
              <AlertCircle className="h-5 w-5 text-orange-600 mt-0.5" />
              <div className="flex-1">
                <h4 className="font-medium text-orange-800">Litige en cours</h4>
                <p className="text-sm text-orange-700 mt-1">
                  Un litige a été ouvert pour cet escrow. Les fonds sont bloqués jusqu'à résolution.
                </p>
                <p className="text-xs text-orange-600 mt-2">ID du litige: {escrow.disputeId}</p>
              </div>
            </div>
          </div>
        )}

        {/* Transaction History */}
        {escrow.transactions && escrow.transactions.length > 0 && (
          <div>
            <h4 className="font-medium text-gray-900 mb-3 flex items-center gap-2">
              <DollarSign className="h-4 w-4" />
              Historique des transactions
            </h4>
            <div className="space-y-2">
              {escrow.transactions.map((tx) => (
                <div
                  key={tx.id}
                  className="flex items-center justify-between p-3 bg-gray-50 rounded-lg"
                >
                  <div className="flex items-center gap-3">
                    <div
                      className={cn(
                        'w-8 h-8 rounded-lg flex items-center justify-center',
                        tx.type === 'ESCROW_DEPOSIT' && 'bg-blue-100 text-blue-600',
                        tx.type === 'ESCROW_RELEASE' && 'bg-green-100 text-green-600',
                        tx.type === 'ESCROW_REFUND' && 'bg-amber-100 text-amber-600',
                        tx.type === 'PLATFORM_FEE' && 'bg-purple-100 text-purple-600'
                      )}
                    >
                      <DollarSign className="h-4 w-4" />
                    </div>
                    <div>
                      <p className="text-sm font-medium">{tx.type.replace('_', ' ')}</p>
                      <p className="text-xs text-gray-500">
                        {new Date(tx.createdAt).toLocaleDateString('fr-BJ', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' })}
                      </p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className={cn(
                      'font-medium',
                      tx.type === 'ESCROW_RELEASE' && 'text-green-600',
                      tx.type === 'ESCROW_REFUND' && 'text-amber-600',
                      tx.type === 'ESCROW_DEPOSIT' && 'text-blue-600'
                    )}>
                      {tx.type === 'ESCROW_REFUND' ? '-' : '+'}{formatCFA(tx.amount)}
                    </p>
                    <Badge
                      variant={tx.status === 'COMPLETED' ? 'default' : tx.status === 'PROCESSING' ? 'secondary' : 'destructive'}
                      className="text-xs mt-1"
                    >
                      {tx.status}
                    </Badge>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Actions */}
        {showActions && !isFinal && (
          <Separator className="my-2" />
        )}
        {showActions && !isFinal && (
          <div className="flex flex-wrap gap-2">
            {userRole === 'CLIENT' && escrow.status === 'HELD' && (
              <>
                <Button onClick={onRelease} className="flex-1 sm:flex-none">
                  <CheckCircle className="h-4 w-4 mr-2" />
                  Confirmer et libérer
                </Button>
                <Button variant="outline" onClick={onRefund} className="flex-1 sm:flex-none">
                  <ArrowRight className="h-4 w-4 mr-2" />
                  Demander remboursement
                </Button>
                <Button variant="outline" onClick={onDispute} className="flex-1 sm:flex-none border-orange-500 text-orange-600 hover:bg-orange-50">
                  <Gavel className="h-4 w-4 mr-2" />
                  Ouvrir litige
                </Button>
              </>
            )}
            {userRole === 'WORKER' && escrow.status === 'HELD' && (
              <Button onClick={onRelease} className="flex-1 sm:flex-none">
                <RefreshCw className="h-4 w-4 mr-2" />
                Marquer comme terminé
              </Button>
            )}
            {userRole === 'ADMIN' && (
              <>
                <Button onClick={onRelease} className="flex-1 sm:flex-none">
                  <CheckCircle className="h-4 w-4 mr-2" />
                  Libérer (Admin)
                </Button>
                <Button variant="outline" onClick={onRefund} className="flex-1 sm:flex-none">
                  <ArrowRight className="h-4 w-4 mr-2" />
                  Rembourser (Admin)
                </Button>
              </>
            )}
          </div>
        )}

        {/* Info for final states */}
        {isFinal && (
          <div className="p-4 bg-gray-50 rounded-lg border border-gray-200">
            <div className="flex items-center gap-2 text-gray-600">
              <Info className="h-4 w-4" />
              <span className="text-sm">
                {escrow.status === 'RELEASED' && 'Les fonds ont été transférés au worker avec succès.'}
                {escrow.status === 'REFUNDED' && 'Les fonds ont été remboursés au client.'}
                {escrow.status === 'DISPUTED' && 'Ce litige sera résolu par un administrateur.'}
              </span>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  )
}