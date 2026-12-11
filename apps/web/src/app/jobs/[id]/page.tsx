'use client';

import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import {
  MapPin,
  Clock,
  DollarSign,
  Star,
  User,
  Briefcase,
  MessageSquare,
  ChevronLeft,
  AlertTriangle,
  CheckCircle,
  XCircle,
  Loader2,
  Share2,
  Flag,
  MapPin as MapPinIcon,
  Shield,
} from 'lucide-react';
import { useJobStore } from '@/store/job.store';
import { api, jobsApi, applicationsApi } from '@/lib/api';
import { useAuthStore } from '@/store/auth.store';
import { formatFCFA, formatRelativeTime, formatDate, getCategoryInfo, formatDateTime, getInitials, cn } from '@/lib/utils';
import { Job, ApplicationStatus, JobStatus, UserRole } from '@job-express/shared';
import { EscrowStatus } from '@/components/payments/EscrowStatus';
import { format } from 'date-fns';
import { fr } from 'date-fns/locale';

const statusConfig: Record<JobStatus, { label: string; color: string; icon: React.ReactNode }> = {
  DRAFT: { label: 'Brouillon', color: 'bg-gray-100 text-gray-800', icon: <Clock className="h-3 w-3" /> },
  OPEN: { label: 'Ouverte', color: 'bg-green-100 text-green-800', icon: <CheckCircle className="h-3 w-3" /> },
  ASSIGNED: { label: 'Assignée', color: 'bg-blue-100 text-blue-800', icon: <User className="h-3 w-3" /> },
  IN_PROGRESS: { label: 'En cours', color: 'bg-yellow-100 text-yellow-800', icon: <Clock className="h-3 w-3" /> },
  COMPLETED: { label: 'Terminée', color: 'bg-emerald-100 text-emerald-800', icon: <CheckCircle className="h-3 w-3" /> },
  CANCELLED: { label: 'Annulée', color: 'bg-red-100 text-red-800', icon: <XCircle className="h-3 w-3" /> },
  DISPUTED: { label: 'En litige', color: 'bg-orange-100 text-orange-800', icon: <AlertTriangle className="h-3 w-3" /> },
};

const applicationStatusConfig: Record<ApplicationStatus, { label: string; color: string }> = {
  PENDING: { label: 'En attente', color: 'bg-blue-100 text-blue-800' },
  ACCEPTED: { label: 'Acceptée', color: 'bg-green-100 text-green-800' },
  REJECTED: { label: 'Rejetée', color: 'bg-red-100 text-red-800' },
  WITHDRAWN: { label: 'Retirée', color: 'bg-gray-100 text-gray-800' },
};

export default function JobDetailPage() {
  const params = useParams();
  const router = useRouter();
  const jobId = params.id as string;
  const { user, isAuthenticated, hasRole } = useAuthStore();
  const { currentJob, setCurrentJob, isLoading, setLoading, updateJob } = useJobStore();
  const [job, setJob] = useState<Job | null>(currentJob);
  const [applications, setApplications] = useState<any[]>([]);
  const [showApplications, setShowApplications] = useState(false);
  const [isApplying, setIsApplying] = useState(false);
  const [applicationData, setApplicationData] = useState({
    coverLetter: '',
    proposedBudget: '',
    proposedDuration: '',
  });
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchJob = async () => {
      setLoading(true);
      try {
        const response = await jobsApi.get(jobId);
        const jobData = response.data;
        setJob(jobData);
        setCurrentJob(jobData);
      } catch (err: any) {
        setError(err.response?.data?.error?.message || 'Erreur lors du chargement de la mission');
      } finally {
        setLoading(false);
      }
    };
    fetchJob();
  }, [jobId, setLoading, setCurrentJob]);

  useEffect(() => {
    if (job?.id && (hasRole([UserRole.CLIENT]) || (user && job.clientId === user.id))) {
      fetchApplications();
    }
  }, [job, user, hasRole]);

  const fetchApplications = async () => {
    if (!job?.id) return;
    try {
      const response = await applicationsApi.getByJob(job.id);
      setApplications(response.data.data || []);
    } catch (err) {
      console.error('Error fetching applications:', err);
    }
  };

  const handleApply = async () => {
    if (!isAuthenticated) {
      router.push(`/auth/login?redirect=/jobs/${jobId}`);
      return;
    }
    if (!hasRole([UserRole.WORKER])) {
      setError('Seuls les workers peuvent postuler');
      return;
    }
    setIsApplying(true);
    try {
      await applicationsApi.apply(jobId, {
        coverLetter: applicationData.coverLetter,
        proposedBudget: applicationData.proposedBudget ? parseInt(applicationData.proposedBudget) : undefined,
        proposedDuration: applicationData.proposedDuration ? parseInt(applicationData.proposedDuration) : undefined,
      });
      setShowApplications(false);
      // Refresh job to update application count
      const response = await jobsApi.get(jobId);
      setJob(response.data);
      updateJob(jobId, { currentApplicationsCount: (response.data._count?.applications || 0) + 1 });
    } catch (err: any) {
      setError(err.response?.data?.error?.message || 'Erreur lors de la candidature');
    } finally {
      setIsApplying(false);
    }
  };

  const handleUpdateApplication = async (applicationId: string, status: ApplicationStatus) => {
    try {
      await applicationsApi.update(jobId!, applicationId, { status });
      const updatedApps = applications.map(app =>
        app.id === applicationId ? { ...app, status } : app
      );
      setApplications(updatedApps);
    } catch (err: any) {
      setError(err.response?.data?.error?.message || 'Erreur lors de la mise à jour');
    }
  };

  const handleShare = async () => {
    if (navigator.share) {
      await navigator.share({
        title: job?.title,
        text: job?.description,
        url: window.location.href,
      });
    } else {
      navigator.clipboard.writeText(window.location.href);
      alert('Lien copié dans le presse-papiers');
    }
  };

  const isClient = user && job?.clientId === user.id;
  const isWorker = user && hasRole([UserRole.WORKER]);
  const hasApplied = user && applications.some(app => app.workerId === user.id);
  const userApplication = user && applications.find(app => app.workerId === user.id);
  const canApply = isWorker && !hasApplied && job?.status === JobStatus.OPEN;
  const isOwner = isClient;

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
            <AlertTriangle className="h-12 w-12 text-destructive mx-auto mb-4" />
            <h2 className="text-xl font-bold mb-2">Mission introuvable</h2>
            <p className="text-muted-foreground mb-4">{error}</p>
            <Button onClick={() => router.push('/jobs')}>Retour aux missions</Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (!job) return null;

  const categoryInfo = getCategoryInfo(job.category);
  const statusInfo = statusConfig[job.status as JobStatus] || { label: job.status, color: 'bg-gray-100 text-gray-800', icon: null };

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
              <Button variant="ghost" size="sm" onClick={() => router.push('/jobs')}>
                <ChevronLeft className="h-4 w-4 mr-1" />
                Missions
              </Button>
            </div>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-4 py-6">
        <div className="grid lg:grid-cols-3 gap-6">
          {/* Main Content */}
          <div className="lg:col-span-2 space-y-6">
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
                      <Badge
                        variant="outline"
                        className={statusInfo.color}
                      >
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
                  <div className="flex items-center gap-2">
                    <Button variant="outline" onClick={handleShare}>
                      <Share2 className="h-4 w-4 mr-2" />
                      Partager
                    </Button>
                    {isOwner && job.status === 'OPEN' && (
                      <Button variant="outline" onClick={() => router.push(`/jobs/${job.id}/edit`)}>
                        Modifier
                      </Button>
                    )}
                  </div>
                </div>

                {/* Client Info */}
                <Separator className="my-4" />
                <div className="flex items-center gap-3">
                  <Avatar className="h-10 w-10">
                    <AvatarImage src={job.client?.profilePhotoUrl || ''} alt={job.client?.firstName || ''} />
                    <AvatarFallback>
                      {getInitials(job.client?.firstName || '', job.client?.lastName || '')}
                    </AvatarFallback>
                  </Avatar>
                  <div>
                    <p className="font-medium">{job.client?.firstName} {job.client?.lastName}</p>
                    <p className="text-sm text-muted-foreground">
                      Publié {formatRelativeTime(job.createdAt)}
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Description */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Briefcase className="h-5 w-5" />
                  Description de la mission
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="prose prose-gray max-w-none">
                  <p className="whitespace-pre-wrap">{job.description}</p>
                </div>
              </CardContent>
            </Card>

            {/* Escrow Status */}
            {(job.status === 'ASSIGNED' || job.status === 'IN_PROGRESS' || job.status === 'COMPLETED' || job.status === 'DISPUTED') && job.escrowAccount && (
              <EscrowStatus
                escrowAccount={job.escrowAccount}
                jobTitle={job.title}
                userRole={isOwner ? 'CLIENT' : isWorker ? 'WORKER' : 'CLIENT'}
              />
            )}

            {/* Details */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <MapPinIcon className="h-5 w-5" />
                  Localisation
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-muted-foreground">{job.address}, {job.city}</p>
                <div className="mt-4 p-4 bg-muted rounded-lg text-center text-sm text-muted-foreground">
                  Carte à venir - Coordonnées: {job.latitude.toFixed(4)}, {job.longitude.toFixed(4)}
                </div>
              </CardContent>
            </Card>

            {/* Applications */}
            {showApplications && (
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <MessageSquare className="h-5 w-5" />
                    Candidatures ({applications.length})
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  {applications.length === 0 ? (
                    <p className="text-center text-muted-foreground py-8">Aucune candidature pour le moment</p>
                  ) : (
                    <div className="space-y-4">
                      {applications.map((app: any) => (
                        <div key={app.id} className="border rounded-lg p-4">
                          <div className="flex items-start justify-between gap-4">
                            <div className="flex items-center gap-3">
                              <Avatar className="h-10 w-10">
                                <AvatarImage src={app.worker?.profilePhotoUrl || ''} alt={app.worker?.firstName || ''} />
                                <AvatarFallback>
                                  {getInitials(app.worker?.firstName || '', app.worker?.lastName || '')}
                                </AvatarFallback>
                              </Avatar>
                              <div>
                                <p className="font-medium">{app.worker?.firstName} {app.worker?.lastName}</p>
                                <p className="text-sm text-muted-foreground">
                                  Candidature le {formatDate(app.createdAt)}
                                </p>
                              </div>
                            </div>
                            <div className="flex items-center gap-3">
                              <Badge variant="outline" className={applicationStatusConfig[app.status as ApplicationStatus]?.color || 'bg-gray-100 text-gray-800'}>
                                {applicationStatusConfig[app.status as ApplicationStatus]?.label || app.status}
                              </Badge>
                              {isOwner && app.status === 'PENDING' && (
                                <div className="flex gap-2">
                                  <Button size="sm" variant="default" onClick={() => handleUpdateApplication(app.id, ApplicationStatus.ACCEPTED)}>
                                    <CheckCircle className="h-3.5 w-3.5 mr-1" />
                                    Accepter
                                  </Button>
                                  <Button size="sm" variant="destructive" onClick={() => handleUpdateApplication(app.id, ApplicationStatus.REJECTED)}>
                                    <XCircle className="h-3.5 w-3.5 mr-1" />
                                    Refuser
                                  </Button>
                                </div>
                              )}
                            </div>
                          </div>
                          {app.coverLetter && (
                            <div className="mt-3 p-3 bg-muted rounded-lg">
                              <p className="text-sm text-muted-foreground">Lettre de motivation :</p>
                              <p className="text-sm mt-1">{app.coverLetter}</p>
                            </div>
                          )}
                          {app.proposedBudget && (
                            <p className="mt-2 text-sm text-muted-foreground">
                              Budget proposé : {formatFCFA(app.proposedBudget)} / {job.budgetType.toLowerCase()}
                            </p>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>
            )}

            {/* Apply Button / User Application Status */}
            {!isOwner && (
              <Card>
                <CardContent className="pt-6">
                  {isAuthenticated && isWorker && userApplication ? (
                    <div className="p-4 bg-green-50 rounded-lg">
                      <div className="flex items-center gap-3">
                        <CheckCircle className="h-6 w-6 text-green-600" />
                        <div>
                          <p className="font-medium text-green-800">Vous avez postulé à cette mission</p>
                          <p className="text-sm text-green-700">
                            Statut : {applicationStatusConfig[userApplication.status as ApplicationStatus]?.label || userApplication.status}
                          </p>
                        </div>
                      </div>
                    </div>
                  ) : !isAuthenticated ? (
                    <div className="text-center py-4">
                      <p className="text-muted-foreground mb-4">Connectez-vous pour postuler à cette mission</p>
                      <Button onClick={() => router.push(`/auth/login?redirect=/jobs/${jobId}`)}>
                        Se connecter
                      </Button>
                    </div>
                  ) : !isWorker ? (
                    <div className="text-center py-4">
                      <p className="text-muted-foreground mb-4">Seuls les workers peuvent postuler aux missions</p>
                      <Button variant="outline" onClick={() => router.push('/auth/register?role=worker')}>
                        Devenir worker
                      </Button>
                    </div>
                  ) : canApply ? (
                    <div>
                      <h3 className="font-medium mb-4">Postuler à cette mission</h3>
                      <div className="space-y-4">
                        <div>
                          <label className="block text-sm font-medium mb-1">Lettre de motivation</label>
                          <textarea
                            className="w-full p-2 border rounded-md"
                            rows={4}
                            placeholder="Expliquez pourquoi vous êtes le candidat idéal..."
                            value={applicationData.coverLetter}
                            onChange={(e) => setApplicationData({ ...applicationData, coverLetter: e.target.value })}
                          />
                        </div>
                        <div className="grid grid-cols-2 gap-4">
                          <div>
                            <label className="block text-sm font-medium mb-1">Budget proposé (FCFA) - Optionnel</label>
                            <input
                              type="number"
                              className="w-full p-2 border rounded-md"
                              placeholder="Ex: 15000"
                              value={applicationData.proposedBudget}
                              onChange={(e) => setApplicationData({ ...applicationData, proposedBudget: e.target.value })}
                            />
                          </div>
                          <div>
                            <label className="block text-sm font-medium mb-1">Durée estimée (heures) - Optionnel</label>
                            <input
                              type="number"
                              className="w-full p-2 border rounded-md"
                              placeholder="Ex: 8"
                              value={applicationData.proposedDuration}
                              onChange={(e) => setApplicationData({ ...applicationData, proposedDuration: e.target.value })}
                            />
                          </div>
                        </div>
                        <Button
                          className="w-full"
                          onClick={handleApply}
                          disabled={isApplying}
                        >
                          {isApplying ? (
                            <>
                              <Loader2 className="h-4 w-4 animate-spin mr-2" />
                              Envoi en cours...
                            </>
                          ) : (
                            'Envoyer ma candidature'
                          )}
                        </Button>
                      </div>
                    </div>
                  ) : (
                    <div className="text-center py-4 text-muted-foreground">
                      <p>Cette mission n\'accepte plus de candidatures</p>
                    </div>
                  )}
                </CardContent>
              </Card>
            )}

            {/* Owner Actions */}
            {isOwner && (
              <Card>
                <CardHeader>
                  <CardTitle>Actions disponibles</CardTitle>
                </CardHeader>
                <CardContent className="flex flex-wrap gap-2">
                  {job.status === 'OPEN' && (
                    <>
                      <Button variant="outline" onClick={() => router.push(`/jobs/${job.id}/edit`)}>
                        Modifier la mission
                      </Button>
                      <Button variant="outline" onClick={() => setShowApplications(!showApplications)}>
                        {showApplications ? 'Masquer' : 'Voir'} les candidatures ({applications.length})
                      </Button>
                    </>
                  )}
                  {job.status === 'ASSIGNED' && job.selectedWorkerId && (
                    <Button onClick={() => router.push(`/chat/${job.selectedWorkerId}?jobId=${job.id}`)}>
                      <MessageSquare className="h-4 w-4 mr-2" />
                      Discuter avec le worker
                    </Button>
                  )}
                  {job.status === 'IN_PROGRESS' && (
                    <Button onClick={() => router.push(`/jobs/${job.id}/complete`)}>
                      <CheckCircle className="h-4 w-4 mr-2" />
                      Marquer comme terminée
                    </Button>
                  )}
                  {job.status === 'COMPLETED' && (
                    <Button variant="outline" onClick={() => router.push(`/ratings/new?jobId=${job.id}`)}>
                      <Star className="h-4 w-4 mr-2" />
                      Laisser un avis
                    </Button>
                  )}
                </CardContent>
              </Card>
            )}
          </div>

          {/* Sidebar */}
          <div className="lg:col-span-1">
            <Card className="sticky top-24">
              <CardContent className="p-6">
                <div className="text-center mb-6">
                  <div className="text-3xl font-bold text-primary">{formatFCFA(job.budget)}</div>
                  <div className="text-sm text-muted-foreground">{job.budgetType.toLowerCase()}</div>
                </div>
                <Separator className="my-4" />
                <div className="space-y-4 text-sm">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Catégorie</span>
                    <span className="font-medium">{categoryInfo.label}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Ville</span>
                    <span className="font-medium">{job.city}</span>
                  </div>
                  {job.estimatedDuration && (
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Durée estimée</span>
                      <span className="font-medium">~{job.estimatedDuration} heures</span>
                    </div>
                  )}
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Candidatures</span>
                    <span className="font-medium">{job._count?.applications || 0}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Publiée le</span>
                    <span className="font-medium">{formatDate(job.createdAt)}</span>
                  </div>
                  {job.expiresAt && (
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Expire le</span>
                      <span className="font-medium">{formatDate(job.expiresAt)}</span>
                    </div>
                  )}
                </div>

                {/* Escrow Status Summary in Sidebar */}
                {job.escrowAccount && (
                  <>
                    <Separator className="my-4" />
                    <div className="space-y-3">
                      <div className="flex items-center gap-2">
                        <Shield className="h-5 w-5 text-primary" />
                        <span className="font-medium">Paiement sécurisé</span>
                      </div>
                      <div className="p-3 bg-gray-50 rounded-lg space-y-2">
                        <div className="flex justify-between text-sm">
                          <span className="text-muted-foreground">Montant total</span>
                          <span className="font-bold">{formatCFA(job.escrowAccount.amount)}</span>
                        </div>
                        <div className="flex justify-between text-sm">
                          <span className="text-muted-foreground">Frais plateforme</span>
                          <span className="font-medium">{formatCFA(job.escrowAccount.platformFee)}</span>
                        </div>
                        <div className="flex justify-between text-sm border-t pt-2">
                          <span className="text-muted-foreground">Worker reçoit</span>
                          <span className="font-bold text-green-600">{formatCFA(job.escrowAccount.workerAmount)}</span>
                        </div>
                        <div className="flex items-center gap-2 text-sm">
                          <span className={cn(
                            'px-2 py-1 rounded-full text-xs font-medium',
                            job.escrowAccount.status === 'FUNDED' && 'bg-green-100 text-green-800',
                            job.escrowAccount.status === 'HELD' && 'bg-amber-100 text-amber-800',
                            job.escrowAccount.status === 'RELEASED' && 'bg-emerald-100 text-emerald-800',
                            job.escrowAccount.status === 'DISPUTED' && 'bg-red-100 text-red-800',
                            job.escrowAccount.status === 'REFUNDED' && 'bg-blue-100 text-blue-800',
                            'bg-gray-100 text-gray-800'
                          )}>
                            {job.escrowAccount.status}
                          </span>
                        </div>
                      </div>
                    </div>
                  </>
                )}

                <Separator className="my-4" />
                {isAuthenticated && !isOwner && isWorker && canApply && (
                  <Button className="w-full" size="lg" onClick={() => setShowApplications(false)}>
                    Postuler maintenant
                  </Button>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      </main>
    </div>
  );
}