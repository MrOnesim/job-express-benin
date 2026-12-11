'use client';

import { useState, useEffect } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Separator } from '@/components/ui/separator';
import { Label } from '@/components/ui/label';
import {
  MapPin,
  Filter,
  X,
  Briefcase,
  Clock,
  MapPin as MapPinIcon,
  DollarSign,
  Star,
  Loader2,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import { useJobStore } from '@/store/job.store';
import { api, jobsApi } from '@/lib/api';
import { JOB_CATEGORIES, getCategoryInfo, formatFCFA, formatRelativeTime } from '@/lib/utils';
import { Job, JobCategory } from '@job-express/shared';
import { format } from 'date-fns';
import { fr } from 'date-fns/locale';

const sortOptions = [
  { value: 'createdAt', label: 'Plus récentes' },
  { value: 'budget', label: 'Budget (croissant)' },
  { value: '-budget', label: 'Budget (décroissant)' },
  { value: 'urgent', label: 'Urgentes d\'abord' },
];

const budgetTypes = [
  { value: 'FIXED', label: 'Prix fixe' },
  { value: 'HOURLY', label: 'À l\'heure' },
  { value: 'DAILY', label: 'À la journée' },
  { value: 'NEGOTIABLE', label: 'Négociable' },
];

export default function JobsPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { jobs, filters, pagination, isLoading, setJobs, setFilters, setPagination, setLoading, addJob } = useJobStore();
  const [showFilters, setShowFilters] = useState(false);
  const [mapView, setMapView] = useState(false);

  // Initialize filters from URL
  useEffect(() => {
    const params = new URLSearchParams(searchParams.toString());
    const sortOrderParam = params.get('sortOrder');
    const sortOrder = (sortOrderParam === 'asc' || sortOrderParam === 'desc') ? sortOrderParam : 'desc';
    const newFilters = {
      category: params.get('category') as JobCategory | undefined,
      subcategory: params.get('subcategory') || undefined,
      minBudget: params.get('minBudget') ? parseInt(params.get('minBudget')!) : undefined,
      maxBudget: params.get('maxBudget') ? parseInt(params.get('maxBudget')!) : undefined,
      budgetType: params.get('budgetType') || undefined,
      latitude: params.get('lat') ? parseFloat(params.get('lat')!) : undefined,
      longitude: params.get('lng') ? parseFloat(params.get('lng')!) : undefined,
      radius: params.get('radius') ? parseInt(params.get('radius')!) : undefined,
      isUrgent: params.get('urgent') === 'true',
      search: params.get('q') || undefined,
      sortBy: params.get('sortBy') || 'createdAt',
      sortOrder,
      page: params.get('page') ? parseInt(params.get('page')!) : 1,
      limit: 20,
    };
    setFilters(newFilters);
  }, [searchParams, setFilters]);

  // Fetch jobs
  useEffect(() => {
    const fetchJobs = async () => {
      setLoading(true);
      try {
        const response = await jobsApi.search(filters);
        setJobs(response.data.data);
        setPagination(response.data.meta);
      } catch (error) {
        console.error('Error fetching jobs:', error);
      } finally {
        setLoading(false);
      }
    };
    fetchJobs();
  }, [filters, setJobs, setPagination, setLoading]);

  const handleFilterChange = (key: string, value: string | number | boolean | undefined) => {
    if (key === 'sortOrder' && value !== 'asc' && value !== 'desc') {
      value = 'desc';
    }
    const newFilters = { ...filters, [key]: value, page: 1 };
    setFilters(newFilters);
    updateURL(newFilters);
  };

  const updateURL = (newFilters: any) => {
    const params = new URLSearchParams();
    Object.entries(newFilters).forEach(([key, value]) => {
      if (value !== undefined && value !== '' && value !== null) {
        params.set(key, String(value));
      }
    });
    router.push(`/jobs?${params.toString()}`, { scroll: false });
  };

  const clearFilters = () => {
    const cleared: {
      page: number;
      limit: number;
      sortBy: string;
      sortOrder: 'asc' | 'desc';
    } = {
      page: 1,
      limit: 20,
      sortBy: 'createdAt',
      sortOrder: 'desc',
    };
    setFilters(cleared);
    router.push('/jobs', { scroll: false });
  };

  const hasActiveFilters = Object.entries(filters).some(
    ([key, value]) => value !== undefined && value !== '' && value !== null && !['page', 'limit', 'sortBy', 'sortOrder'].includes(key)
  );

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
              <Button variant="ghost" size="sm" onClick={() => router.push('/auth/register?role=client')}>
                Publier une mission
              </Button>
              <Button size="sm" onClick={() => router.push('/auth/register?role=worker')}>
                Je veux travailler
              </Button>
            </div>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-4 py-6">
        <div className="flex flex-col lg:flex-row gap-6">
          {/* Sidebar Filters */}
          <aside className="lg:w-72 flex-shrink-0">
            <div className="sticky top-24 space-y-6">
              {/* Mobile filter toggle */}
              <Button
                className="lg:hidden w-full justify-between"
                variant="outline"
                onClick={() => setShowFilters(!showFilters)}
              >
                <Filter className="h-4 w-4 mr-2" />
                Filtres {hasActiveFilters && <Badge variant="secondary" className="ml-2">{Object.keys(filters).filter(k => filters[k as keyof typeof filters] && !['page','limit','sortBy','sortOrder'].includes(k)).length}</Badge>}
              </Button>

              <div className={`lg:block ${showFilters ? 'block' : 'hidden'}`}>
                <Card>
                  <CardHeader>
                    <CardTitle className="text-lg flex items-center gap-2">
                      <Filter className="h-4 w-4" />
                      Filtres
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-6">
                    {/* Category */}
                    <div>
                      <Label className="block mb-2">Catégorie</Label>
                      <Select value={filters.category || ''} onValueChange={(v) => handleFilterChange('category', v || undefined)}>
                        <SelectTrigger>
                          <SelectValue placeholder="Toutes les catégories" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="">Toutes les catégories</SelectItem>
                          {JOB_CATEGORIES.map((cat) => (
                            <SelectItem key={cat.key} value={cat.key}>
                              {cat.label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>

                    {/* Budget Range */}
                    <div>
                      <Label className="block mb-2">Budget (FCFA)</Label>
                      <div className="grid grid-cols-2 gap-2">
                        <Input
                          type="number"
                          placeholder="Min"
                          value={filters.minBudget || ''}
                          onChange={(e) => handleFilterChange('minBudget', e.target.value ? parseInt(e.target.value) : undefined)}
                          className="h-9"
                        />
                        <Input
                          type="number"
                          placeholder="Max"
                          value={filters.maxBudget || ''}
                          onChange={(e) => handleFilterChange('maxBudget', e.target.value ? parseInt(e.target.value) : undefined)}
                          className="h-9"
                        />
                      </div>
                    </div>

                    {/* Budget Type */}
                    <div>
                      <Label className="block mb-2">Type de budget</Label>
                      <Select value={filters.budgetType || ''} onValueChange={(v) => handleFilterChange('budgetType', v || undefined)}>
                        <SelectTrigger>
                          <SelectValue placeholder="Tous types" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="">Tous types</SelectItem>
                          {budgetTypes.map((bt) => (
                            <SelectItem key={bt.value} value={bt.value}>{bt.label}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>

                    {/* Distance */}
                    <div>
                      <Label className="block mb-2">Distance max (km)</Label>
                      <Select value={filters.radius?.toString() || ''} onValueChange={(v) => handleFilterChange('radius', v ? parseInt(v) : undefined)}>
                        <SelectTrigger>
                          <SelectValue placeholder="Partout" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="">Partout au Bénin</SelectItem>
                          <SelectItem value="5">5 km</SelectItem>
                          <SelectItem value="10">10 km</SelectItem>
                          <SelectItem value="25">25 km</SelectItem>
                          <SelectItem value="50">50 km</SelectItem>
                          <SelectItem value="100">100 km</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    {/* Urgent */}
                    <div>
                      <Label className="flex items-center gap-2 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={filters.isUrgent}
                          onChange={(e) => handleFilterChange('isUrgent', e.target.checked)}
                          className="rounded border-input"
                        />
                        Urgentes seulement
                      </Label>
                    </div>

                    {/* Sort */}
                    <div>
                      <Label className="block mb-2">Trier par</Label>
                      <Select value={`${filters.sortBy}_${filters.sortOrder}`} onValueChange={(v) => {
                        const [sortBy, sortOrder] = v.split('_');
                        handleFilterChange('sortBy', sortBy);
                        handleFilterChange('sortOrder', sortOrder);
                      }}>
                        <SelectTrigger>
                          <SelectValue placeholder="Plus récentes" />
                        </SelectTrigger>
                        <SelectContent>
                          {sortOptions.map((opt) => (
                            <SelectItem key={opt.value} value={`${opt.value}_asc`}>{opt.label} ↑</SelectItem>
                          ))}
                          {sortOptions.map((opt) => (
                            <SelectItem key={opt.value + '_desc'} value={`${opt.value}_desc`}>{opt.label} ↓</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>

                    {hasActiveFilters && (
                      <Button variant="outline" className="w-full" onClick={clearFilters}>
                        <X className="h-4 w-4 mr-2" />
                        Effacer les filtres
                      </Button>
                    )}
                  </CardContent>
                </Card>
              </div>
            </div>
          </aside>

          {/* Jobs List */}
          <div className="flex-1">
            {/* Header with results count and view toggle */}
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
              <div>
                <h1 className="text-2xl font-bold">Missions disponibles</h1>
                <p className="text-muted-foreground">
                  {pagination?.total || 0} mission{pagination?.total !== 1 ? 's' : ''} trouvée{pagination?.total !== 1 ? 's' : ''}
                  {filters.category && ` dans ${getCategoryInfo(filters.category).label.toLowerCase()}`}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <Button
                  variant={mapView ? 'default' : 'outline'}
                  size="sm"
                  onClick={() => setMapView(true)}
                >
                  <MapPinIcon className="h-4 w-4" />
                </Button>
                <Button
                  variant={!mapView ? 'default' : 'outline'}
                  size="sm"
                  onClick={() => setMapView(false)}
                >
                  <Briefcase className="h-4 w-4" />
                </Button>
              </div>
            </div>

            {/* Map View Placeholder */}
            {mapView && (
              <Card className="mb-6">
                <CardContent className="py-12 text-center">
                  <MapPinIcon className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                  <h3 className="text-lg font-medium mb-2">Vue carte à venir</h3>
                  <p className="text-muted-foreground">La visualisation sur carte sera disponible prochainement</p>
                </CardContent>
              </Card>
            )}

            {/* Jobs List */}
            {isLoading ? (
              <div className="space-y-4" aria-label="Chargement des missions">
                {[...Array(5)].map((_, i) => (
                  <Card key={i} className="animate-pulse">
                    <CardContent className="p-6">
                      <div className="h-4 bg-muted rounded w-3/4 mb-3"></div>
                      <div className="h-4 bg-muted rounded w-1/2 mb-2"></div>
                      <div className="h-3 bg-muted rounded w-full"></div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            ) : jobs.length === 0 ? (
              <Card className="text-center py-12">
                <CardContent>
                  <Briefcase className="h-16 w-16 text-muted-foreground mx-auto mb-4" />
                  <h3 className="text-lg font-medium mb-2">Aucune mission trouvée</h3>
                  <p className="text-muted-foreground mb-4">
                    Essayez de modifier vos filtres ou élargir votre zone de recherche
                  </p>
                  <Button variant="outline" onClick={clearFilters}>
                    Réinitialiser les filtres
                  </Button>
                </CardContent>
              </Card>
            ) : (
              <div className="space-y-4">
                {jobs.map((job: Job) => (
                  <JobCard key={job.id} job={job} />
                ))}
              </div>
            )}

            {/* Pagination */}
            {pagination && pagination.totalPages > 1 && (
              <div className="flex items-center justify-center gap-2 mt-8">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => handleFilterChange('page', pagination.page - 1)}
                  disabled={!pagination.hasPrev}
                >
                  <ChevronLeft className="h-4 w-4" />
                </Button>
                <span className="px-4 text-sm">
                  Page {pagination.page} sur {pagination.totalPages}
                </span>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => handleFilterChange('page', pagination.page + 1)}
                  disabled={!pagination.hasNext}
                >
                  <ChevronRight className="h-4 w-4" />
                </Button>
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}

function JobCard({ job }: { job: Job }) {
  const categoryInfo = getCategoryInfo(job.category);
  const isUrgent = job.isUrgent;

  return (
    <Link href={`/jobs/${job.id}`} className="block">
      <Card className="hover:shadow-md transition-shadow group">
        <CardContent className="p-5">
          <div className="flex flex-col sm:flex-row sm:items-start gap-4">
            {/* Category Badge */}
            <div className="flex-shrink-0">
              <Badge variant="outline" className={categoryInfo.color}>
                <span className="mr-1">{categoryInfo.icon}</span>
                {categoryInfo.label}
              </Badge>
            </div>

            {/* Job Info */}
            <div className="flex-1 min-w-0">
              <div className="flex items-start justify-between gap-4 mb-2">
                <h3 className="font-semibold text-lg line-clamp-1 group-hover:text-primary transition-colors">
                  {job.title}
                </h3>
                <div className="flex flex-col items-end gap-1">
                  <span className="font-bold text-primary text-lg">{formatFCFA(job.budget)}</span>
                  <span className="text-xs text-muted-foreground capitalize">{job.budgetType.toLowerCase()}</span>
                </div>
              </div>

              <p className="text-muted-foreground text-sm line-clamp-2 mb-3">{job.description}</p>

              {/* Meta */}
              <div className="flex flex-wrap items-center gap-4 text-sm text-muted-foreground">
                {job.city && (
                  <span className="flex items-center gap-1">
                    <MapPin className="h-3.5 w-3.5" />
                    {job.city}
                  </span>
                )}
                {job.estimatedDuration && (
                  <span className="flex items-center gap-1">
                    <Clock className="h-3.5 w-3.5" />
                    ~{job.estimatedDuration}h
                  </span>
                )}
                <span className="flex items-center gap-1">
                  <DollarSign className="h-3.5 w-3.5" />
                  {job._count?.applications || 0} candidature{job._count?.applications !== 1 ? 's' : ''}
                </span>
                {isUrgent && (
                  <Badge variant="destructive" className="ml-auto">
                    <span className="animate-pulse h-1.5 w-1.5 rounded-full bg-current mr-1" />
                    Urgent
                  </Badge>
                )}
              </div>
            </div>
          </div>

          {/* Client Info */}
          <Separator className="my-4" />
          <div className="flex items-center gap-3">
            <div className="h-8 w-8 rounded-full bg-primary/10 flex items-center justify-center text-primary font-medium">
              {job.client?.firstName?.[0]}{job.client?.lastName?.[0]}
            </div>
            <div>
              <p className="text-sm font-medium">{job.client?.firstName} {job.client?.lastName}</p>
              <p className="text-xs text-muted-foreground">
                Publié {formatRelativeTime(job.createdAt)}
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
    </Link>
  );
}