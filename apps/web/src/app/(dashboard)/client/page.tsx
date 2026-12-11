'use client';

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@job-express/ui';
import { Briefcase, Clock, DollarSign, Users, TrendingUp, AlertTriangle } from 'lucide-react';
import { formatCFA } from '@job-express/shared/constants';
import { useAuthStore } from '@/store/auth.store';
import { useClientDashboard } from '@/hooks/use-payments';

export default function ClientDashboardPage() {
  const { user } = useAuthStore();
  const { data, isLoading } = useClientDashboard();

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <Card key={i}>
              <CardContent className="p-6">
                <div className="h-8 bg-gray-200 animate-pulse rounded w-3/4 mb-2" />
                <div className="h-4 bg-gray-200 animate-pulse rounded w-1/2" />
              </CardContent>
            </Card>
          ))}
        </div>
        <div className="h-64 bg-gray-100 animate-pulse rounded" />
      </div>
    );
  }

  const stats = data?.data?.stats || {};
  const escrowAccounts = data?.data?.escrowAccounts || [];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Tableau de bord client</h1>
        <p className="text-gray-500 mt-1">Bienvenue, {user?.firstName} ! Gérez vos missions et votre portefeuille.</p>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500">Missions actives</p>
                <p className="text-3xl font-bold text-gray-900">{stats.activeJobs || 0}</p>
              </div>
              <div className="p-3 bg-blue-100 rounded-full">
                <Briefcase className="h-6 w-6 text-blue-600" />
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500">Total dépensé</p>
                <p className="text-3xl font-bold text-gray-900">{formatCFA(stats.totalSpent || 0)}</p>
              </div>
              <div className="p-3 bg-green-100 rounded-full">
                <DollarSign className="h-6 w-6 text-green-600" />
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500">En escrow</p>
                <p className="text-3xl font-bold text-gray-900">{formatCFA(stats.totalInEscrow || 0)}</p>
              </div>
              <div className="p-3 bg-amber-100 rounded-full">
                <Clock className="h-6 w-6 text-amber-600" />
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500">Workers engagés</p>
                <p className="text-3xl font-bold text-gray-900">{stats.workersHired || 0}</p>
              </div>
              <div className="p-3 bg-purple-100 rounded-full">
                <Users className="h-6 w-6 text-purple-600" />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Main Content Tabs */}
      <Tabs defaultValue="wallet" className="space-y-4">
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="wallet">Portefeuille</TabsTrigger>
          <TabsTrigger value="jobs">Mes missions</TabsTrigger>
          <TabsTrigger value="escrows">Escrows actifs</TabsTrigger>
        </TabsList>

        <TabsContent value="wallet">
          {/* ClientWallet component will be used here */}
          <div id="client-wallet-placeholder">
            <p className="text-center text-gray-500 py-8">Le composant ClientWallet sera affiché ici</p>
          </div>
        </TabsContent>

        <TabsContent value="jobs">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Briefcase className="h-5 w-5" />
                Mes missions
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {stats.recentJobs && stats.recentJobs.length > 0 ? (
                  stats.recentJobs.map((job: any) => (
                    <div key={job.id} className="flex items-center justify-between p-4 border rounded-lg">
                      <div className="flex items-center gap-4">
                        <div className="p-2 bg-blue-100 rounded-lg">
                          <Briefcase className="h-5 w-5 text-blue-600" />
                        </div>
                        <div>
                          <p className="font-medium">{job.title}</p>
                          <p className="text-sm text-gray-500">{job.category} • {formatCFA(job.budget)}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-3">
                        <Badge variant="outline" className={
                          job.status === 'OPEN' ? 'bg-green-100 text-green-800' :
                          job.status === 'ASSIGNED' ? 'bg-blue-100 text-blue-800' :
                          job.status === 'IN_PROGRESS' ? 'bg-yellow-100 text-yellow-800' :
                          job.status === 'COMPLETED' ? 'bg-emerald-100 text-emerald-800' :
                          'bg-gray-100 text-gray-800'
                        }>
                          {job.status}
                        </Badge>
                        <Badge variant="outline">
                          {formatCFA(job.budget)}
                        </Badge>
                      </div>
                    </div>
                  ))
                ) : (
                  <p className="text-center text-gray-500 py-8">Aucune mission pour le moment</p>
                )}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="escrows">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Clock className="h-5 w-5" />
                Escrows actifs
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {escrowAccounts.length > 0 ? (
                  escrowAccounts.map((escrow: any) => (
                    <div key={escrow.id} className="flex items-center justify-between p-4 border rounded-lg">
                      <div className="flex items-center gap-4">
                        <div className="p-2 bg-amber-100 rounded-lg">
                          <Clock className="h-5 w-5 text-amber-600" />
                        </div>
                        <div>
                          <p className="font-medium">{escrow.job?.title || 'Mission'}</p>
                          <p className="text-sm text-gray-500">Worker: {escrow.worker?.firstName} {escrow.worker?.lastName}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-3">
                        <Badge variant="outline" className={
                          escrow.status === 'FUNDED' ? 'bg-green-100 text-green-800' :
                          escrow.status === 'HELD' ? 'bg-amber-100 text-amber-800' :
                          escrow.status === 'DISPUTED' ? 'bg-red-100 text-red-800' :
                          'bg-gray-100 text-gray-800'
                        }>
                          {escrow.status}
                        </Badge>
                        <div className="text-right">
                          <p className="font-bold">{formatCFA(escrow.amount)}</p>
                          <p className="text-xs text-gray-500">Platform fee: {formatCFA(escrow.platformFee)}</p>
                        </div>
                      </div>
                    </div>
                  ))
                ) : (
                  <p className="text-center text-gray-500 py-8">Aucun escrow actif</p>
                )}
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}