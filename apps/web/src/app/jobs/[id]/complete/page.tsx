'use client';

import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Separator } from '@/components/ui/separator';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { useAuthStore } from '@/store/auth.store';
import { api, jobsApi, applicationsApi } from '@/lib/api';
import { formatFCFA, formatRelativeTime, formatDate, getCategoryInfo, getInitials } from '@/lib/utils';
import { Job, JobStatus, UserRole } from '@job-express/shared';
import { Loader2, CheckCircle, XCircle, ArrowLeft, Briefcase, User, MapPin, Clock, DollarSign, AlertCircle, Shield } from 'lucide-react';
import { EscrowStatus } from '@/components/payments/EscrowStatus';
import { toast } from '@/hooks/use-toast';

const statusConfig: Record<JobStatus, { label: string; color: string; icon: React.ReactNode }> = {
  DRAFT: { label: 'Brouillon', color: 'bg-gray-100 text-gray-800', icon: <Clock className="h-3 w-3" /> },
  OPEN: { label: 'Ouverte', color: 'bg-green-100 text-green-800', icon: <CheckCircle className="h-3 w-3" /> },
  ASSIGNED: { label: 'Assignée', color: 'bg-blue-100 text-blue-800', icon: <User className="h-3 w-3" /> },
  IN_PROGRESS: { label: 'En cours', color: 'bg-yellow-100 text-yellow-800', icon: <Clock className="h-3 w-3" /> },
  COMPLETED: { label: 'Terminée', color: 'bg-emerald-100 text-emerald-800', icon: <CheckCircle className="h-3 w-3" /> },
  CANCELLED: { label: 'Annulée', color: 'bg-red-100 text-red-800', icon: <XCircle className="h-3 w-3" /> },
  DISPUTED: { label: 'En litige', color: 'bg-orange-100 text-orange-800', icon: <AlertCircle className="h-3 w-3" /> },
  PUBLISHED: { label: 'Publiée', color: 'bg-blue-100 text-blue-800', icon: <CheckCircle className="h-3 w-3" /> },
  PAUSED: { label: 'En pause', color: 'bg-amber-100 text-amber-800', icon: <Clock className="h-3 w-3" /> },
  CLOSED: { label: 'Fermée', color: 'bg-slate-100 text-slate-800', icon: <XCircle className="h-3 w-3" /> },
  EXPIRED: { label: 'Expirée', color: 'bg-gray-100 text-gray-800', icon: <Clock className="h-3 w-3" /> },
  ARCHIVED: { label: 'Archivée', color: 'bg-slate-100 text-slate-800', icon: <XCircle className="h-3 w-3" /> },
};

export default function JobCompletePage() {
  const params = useParams();
  const router = useRouter();
  const jobId = params.id as string;
  const { user, isAuthenticated, hasRole } = useAuthStore();
  const [job, setJob] = useState<Job | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isCompleting, setIsCompleting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [completionData, setCompletionData] = useState({
    notes: '',
    attachFiles: [] as string[],
  });

  useEffect(() => {
    const fetchJob = async () => {
      setIsLoading(true);
      try {
        const response = await jobsApi.get(jobId);
        setJob(response.data);
      } catch (err: any) {
        setError(err.response?.data?.error?.message || 'Erreur lors du chargement de la mission');
      } finally {
        setIsLoading(false);
      }
    };
    fetchJob();
  }, [jobId]);

  const isClient = user && job?.clientId === user.id;
  const canComplete = isClient && (job?.status === JobStatus.IN_PROGRESS || job?.status === JobStatus.ASSIGNED);

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (error && !job) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <Card className="w-full max-w-md">
          <CardContent className="py-12 text-center">
            <AlertCircle className="h-12 w-12 text-destructive mx-auto mb-4" />
            <h2 className="text-xl font-bold mb-2">Mission introuvable</h2>
            <p className="text-muted-foreground mb-4">{error}</p>
            <Button onClick={() => router.push('/jobs')}>Retour aux missions</Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (!job) return null;

  if (!canComplete) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <Card className="w-full max-w-md">
          <CardContent className="py-12 text-center">
            <Shield className="h-12 w-12 text-destructive mx-auto mb-4" />
            <h2 className="text-xl font-bold mb-2">Action non autorisée</h2>
            <p className="text-muted-foreground mb-4">
              Vous n'avez pas les droits pour marquer cette mission comme terminée.
            </p>
            <Button onClick={() => router.push(`/jobs/${jobId}`)}>Retour à la mission</Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  const categoryInfo = getCategoryInfo(job.category);
  const statusInfo = statusConfig[job.status as JobStatus] || { label: job.status, color: 'bg-gray-100 text-gray-800', icon: null };

  const handleComplete = async () => {
    if (!completionData.notes.trim()) {
      setError('Veuillez ajouter des notes de finalisation');
      return;
    }
    setIsCompleting(true);
    try {
      await jobsApi.complete(jobId, { notes: completionData.notes });
      toast({ title: 'Succès', description: 'Mission marquée comme terminée' });
      router.push(`/jobs/${jobId}`);
    } catch (err: any) {
      setError(err.response?.data?.error?.message || 'Erreur lors de la finalisation');
    } finally {
      setIsCompleting(false);
    }
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60 sticky top-0 z-50">
        <div className="container mx-auto px-4">
          <div className="flex h-16 items-center justify-between">
            <Link href="/jobs" className="flex items-center gap-2 font-heading text-xl font-bold text-primary">
              <Briefcase className="h-6 w-6" />
              <span>Job Express</span>
            </Link>
            <div className="flex items-center gap-4">
              <Button variant="ghost" size="sm" onClick={() => router.push(`/jobs/${jobId}`)}>
                <ArrowLeft className="h-4 w-4 mr-1" />
                Retour
              </Button>
            </div>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-4 py-6">
        <div className="max-w-3xl mx-auto space-y-6">
          {/* Job Header */}
          <Card>
            <CardContent className="p-6">
              <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4 mb-4">
                <div className="flex-1">
                  <div className="flex items-center gap-3 mb-2">
                    <Badge variant="outline" className={categoryInfo.color}>
                      <span className="mr-1">{categoryInfo.icon}</span>
                      {categoryInfo.label}
                    </Badge>
                    <Badge variant="outline" className={statusInfo.color}>
                      {statusInfo.icon}
                      {statusInfo.label}
                    </Badge>
                    {job.isUrgent && (
                      <Badge variant="destructive" className="animate-pulse">
                        <span className="animate-pulse h-1.5 w-1.5 rounded-full bg-current mr-1" />
                        Urgent
                      </Badge>
                    )}
                  </div>
                  <h1 className="text-2xl sm:text-3xl font-bold mb-2">{job.title}</h1>
                  <div className="flex items-center gap-4 text-sm text-muted-foreground">
                    <span className="flex items-center gap-1">
                      <MapPin className="h-3.5 w-3.5" />
                      {job.city}
                    </span>
                    {job.estimatedDuration && (
                      <span className="flex items-center gap-1">
                        <Clock className="h-3.5 w-3.5" />
                        ~{job.estimatedDuration}h
                      </span>
                    )}
                    <span className="flex items-center gap-1">
                      <DollarSign className="h-3.5 w-3.5" />
                      {formatFCFA(job.budget)} / {job.budgetType.toLowerCase()}
                    </span>
                  </div>
                </div>
              </div>

              {/* Worker Info */}
              <Separator className="my-4" />
              <div className="flex items-center gap-3">
                <Avatar className="h-10 w-10">
                  <AvatarImage src={job.selectedWorker?.profilePhotoUrl || ''} alt={job.selectedWorker?.firstName || ''} />
                  <AvatarFallback>
                    {getInitials(job.selectedWorker?.firstName || '', job.selectedWorker?.lastName || '')}
                  </AvatarFallback>
                </Avatar>
                <div>
                  <p className="font-medium">Worker assigné : {job.selectedWorker?.firstName} {job.selectedWorker?.lastName}</p>
                  <p className="text-sm text-muted-foreground">
                    Mission en cours depuis {formatRelativeTime(job.updatedAt || job.createdAt)}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Escrow Status */}
          {job.escrowAccount && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Shield className="h-5 w-5" />
                  Paiement sécurisé (Escrow)
                </CardTitle>
              </CardHeader>
              <CardContent>
                <EscrowStatus
                  escrowAccount={job.escrowAccount}
                  jobTitle={job.title}
                  userRole="CLIENT"
                />
              </CardContent>
            </Card>
          )}

          {/* Completion Form */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <CheckCircle className="h-5 w-5 text-green-600" />
                Marquer la mission comme terminée
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="p-4 bg-green-50 border border-green-200 rounded-lg">
                <p className="text-sm text-green-800">
                  <strong>Attention :</strong> Une fois la mission marquée comme terminée, les fonds seront libérés automatiquement vers le worker après 48h si aucun litige n'est ouvert.
                </p>
              </div>

              {error && (
                <div className="p-4 bg-red-50 border border-red-200 rounded-lg text-red-800">
                  {error}
                </div>
              )}

              <div>
                <Label htmlFor="notes" className="block text-sm font-medium mb-2">
                  Notes de finalisation (requis)
                </Label>
                <Textarea
                  id="notes"
                  placeholder="Décrivez le travail effectué, les livrables remis, etc. (minimum 20 caractères)..."
                  value={completionData.notes}
                  onChange={(e) => setCompletionData(prev => ({ ...prev, notes: e.target.value }))}
                  minLength={20}
                  maxLength={2000}
                  className="min-h-[100px]"
                  disabled={isCompleting}
                />
                <p className="text-xs text-gray-500 mt-1">{completionData.notes.length}/2000 caractères</p>
              </div>

              <div className="flex gap-2 pt-4">
                <Button
                  onClick={handleComplete}
                  disabled={isCompleting || completionData.notes.length < 20}
                  className="flex-1"
                  size="lg"
                >
                  {isCompleting ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin mr-2" />
                      Finalisation en cours...
                    </>
                  ) : (
                    <>
                      <CheckCircle className="h-4 w-4 mr-2" />
                      Confirmer la finalisation
                    </>
                  )}
                </Button>
                <Button variant="outline" onClick={() => router.push(`/jobs/${jobId}`)} className="flex-1" size="lg">
                  Annuler
                </Button>
              </div>

              <p className="text-sm text-gray-500 text-center">
                Le worker pourra ouvrir un litige dans les 48h suivant la finalisation s'il n'est pas satisfait.
              </p>
            </CardContent>
          </Card>
        </div>
      </main>
    </div>
  );
}