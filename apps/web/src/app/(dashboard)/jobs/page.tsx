'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@job-express/ui';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Separator } from '@/components/ui/separator';
import { Briefcase, Clock, DollarSign, MapPin, Star, ChevronLeft, Loader2, Search, Filter, Plus } from 'lucide-react';
import { useAuthStore } from '@/store/auth.store';
import { api, jobsApi, applicationsApi } from '@/lib/api';
import { formatFCFA, formatRelativeTime, formatDate, getCategoryInfo, getInitials } from '@/lib/utils';
import { Job, ApplicationStatus, JobStatus, UserRole } from '@job-express/shared';

const statusConfig: Record<JobStatus, { label: string; color: string }> = {
  DRAFT: { label: 'Brouillon', color: 'bg-gray-100 text-gray-800' },
  OPEN: { label: 'Ouverte', color: 'bg-green-100 text-green-800' },
  ASSIGNED: { label: 'Assignée', color: 'bg-blue-100 text-blue-800' },
  IN_PROGRESS: { label: 'En cours', color: 'bg-yellow-100 text-yellow-800' },
  COMPLETED: { label: 'Terminée', color: 'bg-emerald-100 text-emerald-800' },
  CANCELLED: { label: 'Annulée', color: 'bg-red-100 text-red-800' },
  DISPUTED: { label: 'En litige', color: 'bg-orange-100 text-orange-800' },
  PUBLISHED: { label: 'Publiée', color: 'bg-blue-100 text-blue-800' },
  PAUSED: { label: 'En pause', color: 'bg-amber-100 text-amber-800' },
  CLOSED: { label: 'Fermée', color: 'bg-slate-100 text-slate-800' },
  EXPIRED: { label: 'Expirée', color: 'bg-gray-100 text-gray-800' },
  ARCHIVED: { label: 'Archivée', color: 'bg-slate-100 text-slate-800' },
};

const applicationStatusConfig: Record<ApplicationStatus, { label: string; color: string }> = {
  PENDING: { label: 'En attente', color: 'bg-blue-100 text-blue-800' },
  ACCEPTED: { label: 'Acceptée', color: 'bg-green-100 text-green-800' },
  REJECTED: { label: 'Rejetée', color: 'bg-red-100 text-red-800' },
  WITHDRAWN: { label: 'Retirée', color: 'bg-gray-100 text-gray-800' },
  REVIEWING: { label: 'En examen', color: 'bg-amber-100 text-amber-800' },
  SHORTLISTED: { label: 'Pré-sélectionnée', color: 'bg-indigo-100 text-indigo-800' },
  INTERVIEW_SCHEDULED: { label: 'Entretien programmé', color: 'bg-purple-100 text-purple-800' },
  INTERVIEWED: { label: 'Entretien passé', color: 'bg-violet-100 text-violet-800' },
  OFFERED: { label: 'Offre faite', color: 'bg-teal-100 text-teal-800' },
  HIRED: { label: 'Embauché', color: 'bg-emerald-100 text-emerald-800' },
};

export default function DashboardJobsPage() {
  const router = useRouter();
  const { user, hasRole } = useAuthStore();
  const [jobs, setJobs] = useState<Job[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'created' | 'applied' | 'assigned'>('created');
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    fetchJobs();
  }, [activeTab]);

  const fetchJobs = async () => {
    setIsLoading(true);
    try {
      if (activeTab === 'created' && hasRole([UserRole.CLIENT])) {
        const response = await jobsApi.getMyJobs();
        setJobs(response.data.data || []);
      } else if (activeTab === 'applied' && hasRole([UserRole.WORKER])) {
        const response = await applicationsApi.getMyApplications();
        const jobIds = response.data.data?.map((app: any) => app.jobId) || [];
        // For simplicity, we'll just show applications
        setJobs(response.data.data?.map((app: any) => app.job) || []);
      } else if (activeTab === 'assigned' && hasRole([UserRole.WORKER])) {
        const response = await jobsApi.getMyJobs();
        setJobs((response.data.data || []).filter((job: Job) => job.status === JobStatus.ASSIGNED || job.status === JobStatus.IN_PROGRESS));
      }
    } catch (err) {
      console.error('Error fetching jobs:', err);
    } finally {
      setIsLoading(false);
    }
  };

  const filteredJobs = jobs.filter(job =>
    job.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
    job.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
    job.city.toLowerCase().includes(searchQuery.toLowerCase())
  );

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Mes missions</h1>
            <p className="text-gray-500 mt-1">Gérez vos missions et candidatures</p>
          </div>
          <Button><Plus className="h-4 w-4 mr-2" />Nouvelle mission</Button>
        </div>
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((i) => (
            <Card key={i}>
              <CardContent className="p-6">
                <div className="h-8 bg-gray-200 animate-pulse rounded w-3/4 mb-2" />
                <div className="h-4 bg-gray-200 animate-pulse rounded w-1/2" />
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Mes missions</h1>
          <p className="text-gray-500 mt-1">Gérez vos missions et candidatures</p>
        </div>
        {hasRole([UserRole.CLIENT]) && (
          <Button onClick={() => router.push('/jobs/new')}>
            <Plus className="h-4 w-4 mr-2" />
            Nouvelle mission
          </Button>
        )}
      </div>

      <div className="flex gap-4 mb-4">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
          <input
            type="text"
            placeholder="Rechercher..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-2 border rounded-lg focus:ring-2 focus:ring-primary focus:border-transparent"
          />
        </div>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-4">
        <TabsList className="grid w-full grid-cols-3">
          {hasRole([UserRole.CLIENT]) && <TabsTrigger value="created">Mes missions</TabsTrigger>}
          {hasRole([UserRole.WORKER]) && <TabsTrigger value="applied">Mes candidatures</TabsTrigger>}
          {hasRole([UserRole.WORKER]) && <TabsTrigger value="assigned">Assignées</TabsTrigger>}
        </TabsList>

        <TabsContent value="created" className="space-y-4">
          {hasRole([UserRole.CLIENT]) && (
            <>
              {filteredJobs.length > 0 ? (
                <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                  {filteredJobs.map((job) => (
                    <JobCard key={job.id} job={job} isOwner={true} />
                  ))}
                </div>
              ) : (
                <Card>
                  <CardContent className="py-12 text-center">
                    <Briefcase className="h-12 w-12 text-gray-300 mx-auto mb-4" />
                    <h3 className="text-lg font-medium text-gray-900">Aucune mission créée</h3>
                    <p className="text-gray-500 mt-1">Commencez par créer votre première mission</p>
                    <Button className="mt-4" onClick={() => router.push('/jobs/new')}>
                      <Plus className="h-4 w-4 mr-2" />
                      Créer une mission
                    </Button>
                  </CardContent>
                </Card>
              )}
            </>
          )}
        </TabsContent>

        <TabsContent value="applied" className="space-y-4">
          {hasRole([UserRole.WORKER]) && (
            <>
              {filteredJobs.length > 0 ? (
                <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                  {filteredJobs.map((job) => (
                    <JobCard key={job.id} job={job} isOwner={false} />
                  ))}
                </div>
              ) : (
                <Card>
                  <CardContent className="py-12 text-center">
                    <Briefcase className="h-12 w-12 text-gray-300 mx-auto mb-4" />
                    <h3 className="text-lg font-medium text-gray-900">Aucune candidature</h3>
                    <p className="text-gray-500 mt-1">Vous n'avez pas encore postulé à des missions</p>
                    <Button className="mt-4" variant="outline" onClick={() => router.push('/jobs')}>
                      Voir les missions disponibles
                    </Button>
                  </CardContent>
                </Card>
              )}
            </>
          )}
        </TabsContent>

        <TabsContent value="assigned" className="space-y-4">
          {hasRole([UserRole.WORKER]) && (
            <>
              {filteredJobs.length > 0 ? (
                <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                  {filteredJobs.map((job) => (
                    <JobCard key={job.id} job={job} isOwner={false} />
                  ))}
                </div>
              ) : (
                <Card>
                  <CardContent className="py-12 text-center">
                    <Briefcase className="h-12 w-12 text-gray-300 mx-auto mb-4" />
                    <h3 className="text-lg font-medium text-gray-900">Aucune mission assignée</h3>
                    <p className="text-gray-500 mt-1">Vous n'avez pas de mission en cours</p>
                  </CardContent>
                </Card>
              )}
            </>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}

function JobCard({ job, isOwner }: { job: Job; isOwner: boolean }) {
  const categoryInfo = getCategoryInfo(job.category);
  const statusInfo = statusConfig[job.status as JobStatus] || { label: job.status, color: 'bg-gray-100 text-gray-800' };

  return (
    <Card className="h-full">
      <CardContent className="p-4">
        <div className="flex items-start justify-between gap-2 mb-3">
          <Badge variant="outline" className={categoryInfo.color}>
            <span className="mr-1">{categoryInfo.icon}</span>
            {categoryInfo.label}
          </Badge>
          <Badge variant="outline" className={statusInfo.color}>
            {statusInfo.label}
          </Badge>
        </div>
        <h3 className="font-semibold text-gray-900 mb-1 line-clamp-2">{job.title}</h3>
        <p className="text-sm text-gray-500 mb-3 line-clamp-2">{job.description}</p>
        <div className="flex items-center gap-4 text-sm text-gray-500 mb-3">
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
        </div>
        <div className="flex items-center justify-between">
          <span className="text-lg font-bold text-primary">{formatFCFA(job.budget)}</span>
          <span className="text-sm text-gray-500">{job.budgetType.toLowerCase()}</span>
        </div>
        {job.escrowAccount && (
          <div className="mt-3 p-2 bg-gray-50 rounded-lg text-xs">
            <div className="flex justify-between">
              <span className="text-gray-500">Escrow:</span>
              <span className="font-medium">{formatFCFA(job.escrowAccount.amount)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-500">Statut:</span>
              <Badge variant="outline" className={
                job.escrowAccount.status === 'FUNDED' ? 'bg-green-100 text-green-800' :
                job.escrowAccount.status === 'HELD' ? 'bg-amber-100 text-amber-800' :
                job.escrowAccount.status === 'RELEASED' ? 'bg-emerald-100 text-emerald-800' :
                job.escrowAccount.status === 'DISPUTED' ? 'bg-red-100 text-red-800' :
                'bg-gray-100 text-gray-800'
              }>
                {job.escrowAccount.status}
              </Badge>
            </div>
          </div>
        )}
      </CardContent>
      <CardHeader className="px-4 pb-4 pt-0 border-t">
        <div className="flex gap-2 w-full">
          <Button variant="outline" className="flex-1" asChild>
            <Link href={`/jobs/${job.id}`}>Voir</Link>
          </Button>
          {isOwner && job.status === 'OPEN' && (
            <Button variant="outline" className="flex-1" asChild>
              <Link href={`/jobs/${job.id}/edit`}>Modifier</Link>
            </Button>
          )}
        </div>
      </CardHeader>
    </Card>
  );
}