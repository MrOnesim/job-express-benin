'use client'

import { useState } from 'react'
import { cn } from '@/lib/utils'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@job-express/ui'
import { Badge } from '@/components/ui/badge'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Separator } from '@/components/ui/separator'
import { formatCFA } from '@job-express/shared/constants'
import {
  AlertCircle,
  Gavel,
  FileText,
  Image,
  Link2,
  Send,
  X,
  CheckCircle,
  Clock,
  User,
  Shield,
  AlertTriangle,
  ChevronDown,
  ChevronUp,
} from 'lucide-react'
import { useDisputes, useDispute, useCreateDispute, useSubmitDisputeEvidence, useResolveDispute } from '@/hooks/use-payments'

type DisputeReason = 'WORK_NOT_DELIVERED' | 'POOR_QUALITY' | 'PAYMENT_ISSUE' | 'SCOPE_CHANGE' | 'COMMUNICATION' | 'OTHER'
type DisputeStatus = 'OPEN' | 'UNDER_REVIEW' | 'RESOLVED_WORKER' | 'RESOLVED_CLIENT' | 'RESOLVED_SPLIT' | 'CLOSED'
type EvidenceType = 'TEXT' | 'IMAGE' | 'FILE' | 'LINK'

const DISPUTE_REASONS: { value: DisputeReason; label: string }[] = [
  { value: 'WORK_NOT_DELIVERED', label: 'Travail non livré' },
  { value: 'POOR_QUALITY', label: 'Qualité insuffisante' },
  { value: 'PAYMENT_ISSUE', label: 'Problème de paiement' },
  { value: 'SCOPE_CHANGE', label: 'Changement de périmètre' },
  { value: 'COMMUNICATION', label: 'Problème de communication' },
  { value: 'OTHER', label: 'Autre' },
]

const DISPUTE_STATUS_LABELS: Record<DisputeStatus, string> = {
  OPEN: 'Ouvert',
  UNDER_REVIEW: 'En examen',
  RESOLVED_WORKER: 'Résolu (Worker)',
  RESOLVED_CLIENT: 'Résolu (Client)',
  RESOLVED_SPLIT: 'Résolu (Partagé)',
  CLOSED: 'Fermé',
}

const DISPUTE_STATUS_COLORS: Record<DisputeStatus, string> = {
  OPEN: 'bg-red-100 text-red-800 border-red-200',
  UNDER_REVIEW: 'bg-amber-100 text-amber-800 border-amber-200',
  RESOLVED_WORKER: 'bg-green-100 text-green-800 border-green-200',
  RESOLVED_CLIENT: 'bg-blue-100 text-blue-800 border-blue-200',
  RESOLVED_SPLIT: 'bg-purple-100 text-purple-800 border-purple-200',
  CLOSED: 'bg-gray-100 text-gray-800 border-gray-200',
}

interface Dispute {
  id: string
  escrowAccountId: string
  jobId: string
  raisedBy: string
  reason: DisputeReason
  description: string
  status: DisputeStatus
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

interface DisputeManagerProps {
  userRole: 'CLIENT' | 'WORKER' | 'ADMIN'
  jobId?: string
}

export function DisputeManager({ userRole, jobId }: DisputeManagerProps) {
  const [showCreateDispute, setShowCreateDispute] = useState(false)
  const [disputeReason, setDisputeReason] = useState<DisputeReason>('WORK_NOT_DELIVERED')
  const [disputeDescription, setDisputeDescription] = useState('')
  const [selectedDispute, setSelectedDispute] = useState<Dispute | null>(null)
  const [evidenceType, setEvidenceType] = useState<EvidenceType>('TEXT')
  const [evidenceContent, setEvidenceContent] = useState('')
  const [evidenceDescription, setEvidenceDescription] = useState('')

  const { data: disputesData, isLoading } = useDisputes({ role: userRole === 'CLIENT' ? 'CLIENT' : 'WORKER' })
  const createDisputeMutation = useCreateDispute()
  const submitEvidenceMutation = useSubmitDisputeEvidence()
  const resolveDisputeMutation = useResolveDispute()

  const handleCreateDispute = () => {
    if (!jobId || !disputeDescription) return
    createDisputeMutation.mutate({
      jobId,
      reason: disputeReason,
      description: disputeDescription,
    })
    setShowCreateDispute(false)
    setDisputeDescription('')
  }

  const handleSubmitEvidence = () => {
    if (!selectedDispute || !evidenceContent) return
    submitEvidenceMutation.mutate({
      disputeId: selectedDispute.id,
      type: evidenceType,
      content: evidenceContent,
      description: evidenceDescription,
    })
    setEvidenceContent('')
    setEvidenceDescription('')
  }

  const handleResolveDispute = (winner: 'WORKER' | 'CLIENT' | 'SPLIT') => {
    if (!selectedDispute) return
    const escrowAmount = selectedDispute.escrowAccount?.amount || 0
    const workerAmount = winner === 'WORKER' ? escrowAmount : winner === 'SPLIT' ? Math.floor(escrowAmount / 2) : 0
    const clientAmount = winner === 'CLIENT' ? escrowAmount : winner === 'SPLIT' ? Math.ceil(escrowAmount / 2) : 0

    resolveDisputeMutation.mutate({
      id: selectedDispute.id,
      resolution: {
        winner,
        workerAmount,
        clientAmount,
        reasoning: `Résolu par ${userRole}: ${winner}`,
      },
    })
    setSelectedDispute(null)
  }

  return (
    <div className="space-y-6">
      {/* Create Dispute Button */}
      {userRole !== 'ADMIN' && !showCreateDispute && (
        <Button
          onClick={() => setShowCreateDispute(true)}
          variant="outline"
          className="border-orange-500 text-orange-600 hover:bg-orange-50"
          leftIcon={<Gavel className="h-4 w-4" />}
        >
          Ouvrir un litige
        </Button>
      )}

      {/* Create Dispute Form */}
      {showCreateDispute && (
        <Card className="border-orange-500">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Gavel className="h-5 w-5 text-orange-600" />
              Ouvrir un nouveau litige
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <Label className="block text-sm font-medium mb-2">Raison du litige</Label>
              <Select value={disputeReason} onValueChange={setDisputeReason}>
                <SelectTrigger>
                  <SelectValue placeholder="Sélectionnez une raison" />
                </SelectTrigger>
                <SelectContent>
                  {DISPUTE_REASONS.map((reason) => (
                    <SelectItem key={reason.value} value={reason.value}>
                      {reason.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label htmlFor="dispute-description" className="block text-sm font-medium mb-2">
                Description détaillée
              </Label>
              <Textarea
                id="dispute-description"
                placeholder="Décrivez le problème en détail (minimum 20 caractères)..."
                value={disputeDescription}
                onChange={(e) => setDisputeDescription(e.target.value)}
                minLength={20}
                maxLength={2000}
                className="min-h-[100px]"
              />
              <p className="text-xs text-gray-500 mt-1">{disputeDescription.length}/2000 caractères</p>
            </div>
            <div className="flex gap-2">
              <Button onClick={handleCreateDispute} disabled={createDisputeMutation.isPending || disputeDescription.length < 20}>
                {createDisputeMutation.isPending ? 'Création...' : 'Créer le litige'}
              </Button>
              <Button variant="outline" onClick={() => setShowCreateDispute(false)}>
                Annuler
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Disputes List */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <AlertCircle className="h-5 w-5" />
            Mes litiges
          </CardTitle>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="space-y-2">
              {[1, 2, 3].map((i) => (
                <div key={i} className="h-20 bg-gray-100 rounded animate-pulse" />
              ))}
            </div>
          ) : disputesData?.data && disputesData.data.length > 0 ? (
            <div className="space-y-4">
              {disputesData.data.map((dispute: Dispute) => (
                <DisputeCard
                  key={dispute.id}
                  dispute={dispute}
                  userRole={userRole}
                  onSelect={setSelectedDispute}
                  onResolve={handleResolveDispute}
                />
              ))}
            </div>
          ) : (
            <div className="text-center py-8">
              <AlertCircle className="h-12 w-12 text-gray-300 mx-auto mb-4" />
              <h3 className="text-lg font-medium text-gray-900">Aucun litige</h3>
              <p className="text-gray-500 mt-1">
                {userRole === 'ADMIN' ? 'Aucun litige à traiter pour le moment.' : 'Vous n\'avez aucun litige en cours.'}
              </p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Dispute Detail Modal */}
      {selectedDispute && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50">
          <div className="bg-white rounded-lg shadow-xl max-w-3xl w-full max-h-[90vh] overflow-y-auto">
            <DisputeDetail
              dispute={selectedDispute}
              userRole={userRole}
              onClose={() => setSelectedDispute(null)}
              onSubmitEvidence={handleSubmitEvidence}
              onResolve={handleResolveDispute}
              evidenceType={evidenceType}
              setEvidenceType={setEvidenceType}
              evidenceContent={evidenceContent}
              setEvidenceContent={setEvidenceContent}
              evidenceDescription={evidenceDescription}
              setEvidenceDescription={setEvidenceDescription}
            />
          </div>
        </div>
      )}
    </div>
  )
}

function DisputeCard({
  dispute,
  userRole,
  onSelect,
  onResolve,
}: {
  dispute: Dispute
  userRole: 'CLIENT' | 'WORKER' | 'ADMIN'
  onSelect: (dispute: Dispute) => void
  onResolve: (winner: 'WORKER' | 'CLIENT' | 'SPLIT') => void
}) {
  const statusColor = DISPUTE_STATUS_COLORS[dispute.status]
  const statusLabel = DISPUTE_STATUS_LABELS[dispute.status]

  return (
    <div
      className="p-4 border rounded-lg hover:bg-gray-50 cursor-pointer transition-colors"
      onClick={() => onSelect(dispute)}
    >
      <div className="flex items-start justify-between gap-4">
        <div className="flex-1">
          <div className="flex items-center gap-3 mb-2">
            <h4 className="font-medium text-gray-900">{dispute.job?.title || 'Mission'}</h4>
            <Badge className={cn('text-xs', statusColor)}>
              {statusLabel}
            </Badge>
          </div>
          <p className="text-sm text-gray-600 mb-2">{dispute.description}</p>
          <div className="flex items-center gap-4 text-xs text-gray-500">
            <span className="flex items-center gap-1">
              <AlertTriangle className="h-3 w-3" />
              {DISPUTE_REASONS.find(r => r.value === dispute.reason)?.label}
            </span>
            <span>
              {new Date(dispute.createdAt).toLocaleDateString('fr-BJ', { day: '2-digit', month: '2-digit', year: 'numeric' })}
            </span>
            {dispute.escrowAccount && (
              <span className="flex items-center gap-1">
                <Shield className="h-3 w-3" />
                {formatCFA(dispute.escrowAccount.amount)}
              </span>
            )}
          </div>
        </div>
        <div className="flex items-center gap-2">
          {userRole === 'ADMIN' && ['OPEN', 'UNDER_REVIEW'].includes(dispute.status) && (
            <div className="flex gap-1">
              <Button size="sm" variant="outline" onClick={(e) => { e.stopPropagation(); onResolve('WORKER'); }}>
                Worker
              </Button>
              <Button size="sm" variant="outline" onClick={(e) => { e.stopPropagation(); onResolve('CLIENT'); }}>
                Client
              </Button>
              <Button size="sm" variant="outline" onClick={(e) => { e.stopPropagation(); onResolve('SPLIT'); }}>
                Partagé
              </Button>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

function DisputeDetail({
  dispute,
  userRole,
  onClose,
  onSubmitEvidence,
  onResolve,
  evidenceType,
  setEvidenceType,
  evidenceContent,
  setEvidenceContent,
  evidenceDescription,
  setEvidenceDescription,
}: {
  dispute: Dispute
  userRole: 'CLIENT' | 'WORKER' | 'ADMIN'
  onClose: () => void
  onSubmitEvidence: () => void
  onResolve: (winner: 'WORKER' | 'CLIENT' | 'SPLIT') => void
  evidenceType: EvidenceType
  setEvidenceType: (type: EvidenceType) => void
  evidenceContent: string
  setEvidenceContent: (content: string) => void
  evidenceDescription: string
  setEvidenceDescription: (desc: string) => void
}) {
  const statusColor = DISPUTE_STATUS_COLORS[dispute.status]
  const statusLabel = DISPUTE_STATUS_LABELS[dispute.status]

  return (
    <div className="p-6">
      {/* Header */}
      <div className="flex items-start justify-between mb-6">
        <div>
          <h2 className="text-xl font-bold text-gray-900">{dispute.job?.title || 'Mission'}</h2>
          <p className="text-gray-500 mt-1">Litige #{dispute.id.slice(0, 8)}</p>
        </div>
        <div className="flex items-center gap-2">
          <Badge className={cn(statusColor)}>{statusLabel}</Badge>
          <Button variant="ghost" size="icon" onClick={onClose}>
            <X className="h-4 w-4" />
          </Button>
        </div>
      </div>

      <Tabs defaultValue="details" className="space-y-4">
        <TabsList>
          <TabsTrigger value="details">Détails</TabsTrigger>
          <TabsTrigger value="evidence">Preuves ({dispute.evidence?.length || 0})</TabsTrigger>
          {userRole === 'ADMIN' && <TabsTrigger value="resolve">Résolution</TabsTrigger>}
        </TabsList>

        {/* Details Tab */}
        <TabsContent value="details" className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="p-4 bg-gray-50 rounded-lg">
              <p className="text-sm text-gray-500">Raison</p>
              <p className="font-medium">{DISPUTE_REASONS.find(r => r.value === dispute.reason)?.label}</p>
            </div>
            <div className="p-4 bg-gray-50 rounded-lg">
              <p className="text-sm text-gray-500">Ouvert par</p>
              <p className="font-medium flex items-center gap-1">
                <User className="h-4 w-4" />
                {dispute.raisedByUser?.firstName} {dispute.raisedByUser?.lastName}
              </p>
            </div>
            <div className="p-4 bg-gray-50 rounded-lg">
              <p className="text-sm text-gray-500">Date de création</p>
              <p className="font-medium">{new Date(dispute.createdAt).toLocaleDateString('fr-BJ', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' })}</p>
            </div>
            <div className="p-4 bg-gray-50 rounded-lg">
              <p className="text-sm text-gray-500">Montant en jeu</p>
              <p className="font-medium text-lg">{dispute.escrowAccount ? formatCFA(dispute.escrowAccount.amount) : 'N/A'}</p>
            </div>
          </div>

          <div className="p-4 bg-gray-50 rounded-lg">
            <p className="text-sm text-gray-500 mb-2">Description</p>
            <p className="whitespace-pre-wrap">{dispute.description}</p>
          </div>

          {dispute.resolution && (
            <div className="p-4 bg-green-50 border border-green-200 rounded-lg">
              <p className="text-sm text-green-700 font-medium mb-2">Résolution</p>
              <p><strong>Gagnant:</strong> {dispute.resolution.winner}</p>
              <p><strong>Montant worker:</strong> {formatCFA(dispute.resolution.workerAmount)}</p>
              <p><strong>Montant client:</strong> {formatCFA(dispute.resolution.clientAmount)}</p>
              <p className="mt-2"><strong>Motif:</strong> {dispute.resolution.reasoning}</p>
              {dispute.resolvedAt && (
                <p className="text-xs text-green-600 mt-2">
                  Résolu le {new Date(dispute.resolvedAt).toLocaleDateString('fr-BJ', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' })}
                  {dispute.resolvedByUser && ` par ${dispute.resolvedByUser.firstName} ${dispute.resolvedByUser.lastName}`}
                </p>
              )}
            </div>
          )}
        </TabsContent>

        {/* Evidence Tab */}
        <TabsContent value="evidence" className="space-y-4">
          {/* Add Evidence Form */}
          <Card className="border-blue-500">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <FileText className="h-5 w-5" />
                Ajouter une preuve
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <Select value={evidenceType} onValueChange={setEvidenceType}>
                <SelectTrigger>
                  <SelectValue placeholder="Type de preuve" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="TEXT">Texte / Description</SelectItem>
                  <SelectItem value="IMAGE">Image (URL)</SelectItem>
                  <SelectItem value="FILE">Fichier (URL)</SelectItem>
                  <SelectItem value="LINK">Lien externe</SelectItem>
                </SelectContent>
              </Select>

              <div>
                <Label className="block text-sm font-medium mb-2">Contenu</Label>
                <Textarea
                  placeholder={evidenceType === 'TEXT' ? 'Décrivez la preuve...' : 'URL de la preuve...'}
                  value={evidenceContent}
                  onChange={(e) => setEvidenceContent(e.target.value)}
                  rows={3}
                />
              </div>

              <div>
                <Label className="block text-sm font-medium mb-2">Description (optionnel)</Label>
                <Input
                  placeholder="Brève description de cette preuve"
                  value={evidenceDescription}
                  onChange={(e) => setEvidenceDescription(e.target.value)}
                />
              </div>

              <Button onClick={onSubmitEvidence} disabled={!evidenceContent}>
                <Send className="h-4 w-4 mr-2" />
                Soumettre la preuve
              </Button>
            </CardContent>
          </Card>

          {/* Evidence List */}
          {dispute.evidence && dispute.evidence.length > 0 ? (
            <div className="space-y-3">
              {dispute.evidence.map((evidence: any) => (
                <Card key={evidence.id}>
                  <CardContent className="p-4">
                    <div className="flex items-start gap-4">
                      <div className={cn('w-10 h-10 rounded-lg flex items-center justify-center flex-shrink-0', evidence.type === 'IMAGE' ? 'bg-green-100' : evidence.type === 'FILE' ? 'bg-blue-100' : evidence.type === 'LINK' ? 'bg-purple-100' : 'bg-gray-100')}>
                        {evidence.type === 'IMAGE' && <Image className="h-5 w-5 text-green-600" />}
                        {evidence.type === 'FILE' && <FileText className="h-5 w-5 text-blue-600" />}
                        {evidence.type === 'LINK' && <Link2 className="h-5 w-5 text-purple-600" />}
                        {evidence.type === 'TEXT' && <FileText className="h-5 w-5 text-gray-600" />}
                      </div>
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-1">
                          <Badge variant="outline">{evidence.type}</Badge>
                          <span className="text-sm text-gray-500">
                            Par {evidence.submittedByUser?.firstName} {evidence.submittedByUser?.lastName}
                          </span>
                          <span className="text-sm text-gray-500">
                            {new Date(evidence.createdAt).toLocaleDateString('fr-BJ', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' })}
                          </span>
                        </div>
                        <p className="text-gray-900">{evidence.content}</p>
                        {evidence.description && (
                          <p className="text-sm text-gray-500 mt-1">{evidence.description}</p>
                        )}
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          ) : (
            <p className="text-center text-gray-500 py-8">Aucune preuve déposée pour le moment</p>
          )}
        </TabsContent>

        {/* Resolve Tab (Admin only) */}
        {userRole === 'ADMIN' && (
          <TabsContent value="resolve" className="space-y-4">
            <Card className="border-amber-500">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Gavel className="h-5 w-5 text-amber-600" />
                  Résoudre le litige
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="p-4 bg-amber-50 border border-amber-200 rounded-lg">
                  <p className="text-sm text-amber-800">
                    <strong>Montant total en escrow:</strong> {formatCFA(dispute.escrowAccount?.amount || 0)}
                  </p>
                </div>

                <div className="grid grid-cols-3 gap-2">
                  <Button
                    onClick={() => onResolve('WORKER')}
                    variant="default"
                    className="h-auto py-4 flex flex-col items-center gap-1"
                  >
                    <CheckCircle className="h-5 w-5 text-green-600" />
                    <span className="font-medium">Worker</span>
                    <span className="text-sm text-gray-500">{formatCFA(dispute.escrowAccount?.amount || 0)}</span>
                  </Button>
                  <Button
                    onClick={() => onResolve('CLIENT')}
                    variant="outline"
                    className="h-auto py-4 flex flex-col items-center gap-1"
                  >
                    <ArrowUp className="h-5 w-5 text-blue-600" />
                    <span className="font-medium">Client</span>
                    <span className="text-sm text-gray-500">{formatCFA(dispute.escrowAccount?.amount || 0)}</span>
                  </Button>
                  <Button
                    onClick={() => onResolve('SPLIT')}
                    variant="outline"
                    className="h-auto py-4 flex flex-col items-center gap-1"
                  >
                    <Shield className="h-5 w-5 text-purple-600" />
                    <span className="font-medium">Partagé</span>
                    <span className="text-sm text-gray-500">
                      {formatCFA(Math.floor((dispute.escrowAccount?.amount || 0) / 2))} / {formatCFA(Math.ceil((dispute.escrowAccount?.amount || 0) / 2))}
                    </span>
                  </Button>
                </div>

                <p className="text-sm text-gray-500 text-center">
                  Cliquez sur une option pour résoudre immédiatement le litige.
                </p>
              </CardContent>
            </Card>
          </TabsContent>
        )}
      </Tabs>
    </div>
  )
}