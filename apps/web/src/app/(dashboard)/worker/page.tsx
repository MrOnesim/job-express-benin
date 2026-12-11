'use client';

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@job-express/ui';
import { Briefcase, Clock, DollarSign, TrendingUp, Award, CheckCircle } from 'lucide-react';
import { formatCFA } from '@job-express/shared/constants';
import { useAuthStore } from '@/store/auth.store';
import { useWorkerDashboard } from '@/hooks/use-payments';
import { cn } from '@/lib/utils';

export default function WorkerDashboardPage() {
  const { user } = useAuthStore();
  const { data, isLoading } = useWorkerDashboard();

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
  const recentEscrows = data?.data?.recentEscrows || [];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Tableau de bord worker</h1>
        <p className="text-gray-500 mt-1">Bienvenue, {user?.firstName} ! Suivez vos gains et vos missions.</p>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500">Gains totaux</p>
                <p className="text-3xl font-bold text-gray-900">{formatCFA(stats.totalEarnings || 0)}</p>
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
                <p className="text-sm text-gray-500">En attente</p>
                <p className="text-3xl font-bold text-gray-900">{formatCFA(stats.pendingEarnings || 0)}</p>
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
                <p className="text-sm text-gray-500">Disponible</p>
                <p className="text-3xl font-bold text-gray-900">{formatCFA(stats.availableBalance || 0)}</p>
              </div>
              <div className="p-3 bg-blue-100 rounded-full">
                <TrendingUp className="h-6 w-6 text-blue-600" />
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500">Retraits totaux</p>
                <p className="text-3xl font-bold text-gray-900">{formatCFA(stats.totalWithdrawn || 0)}</p>
              </div>
              <div className="p-3 bg-purple-100 rounded-full">
                <Award className="h-6 w-6 text-purple-600" />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Main Content Tabs */}
      <Tabs defaultValue="earnings" className="space-y-4">
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="earnings">Revenus</TabsTrigger>
          <TabsTrigger value="jobs">Mes missions</TabsTrigger>
          <TabsTrigger value="escrows">Escrows</TabsTrigger>
          <TabsTrigger value="withdrawals">Retraits</TabsTrigger>
        </TabsList>

        <TabsContent value="earnings">
          <div id="worker-earnings-placeholder">
            <p className="text-center text-gray-500 py-8">Le composant WorkerEarningsDashboard sera affiché ici</p>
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
                        <div className="p-2 bg-green-100 rounded-lg">
                          <Briefcase className="h-5 w-5 text-green-600" />
                        </div>
                        <div>
                          <p className="font-medium">{job.title}</p>
                          <p className="text-sm text-gray-500">{job.client?.firstName} {job.client?.lastName} • {formatCFA(job.budget)}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-3">
                        <Badge variant="outline" className={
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
                Mes escrows
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {recentEscrows.length > 0 ? (
                  recentEscrows.map((escrow: any) => (
                    <div key={escrow.id} className="flex items-center justify-between p-4 border rounded-lg">
                      <div className="flex items-center gap-4">
                        <div className="p-2 bg-amber-100 rounded-lg">
                          <Clock className="h-5 w-5 text-amber-600" />
                        </div>
                        <div>
                          <p className="font-medium">{escrow.job?.title || 'Mission'}</p>
                          <p className="text-sm text-gray-500">Client: {escrow.client?.firstName} {escrow.client?.lastName}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-3">
                        <Badge variant="outline" className={
                          escrow.status === 'FUNDED' ? 'bg-green-100 text-green-800' :
                          escrow.status === 'HELD' ? 'bg-amber-100 text-amber-800' :
                          escrow.status === 'RELEASED' ? 'bg-emerald-100 text-emerald-800' :
                          escrow.status === 'DISPUTED' ? 'bg-red-100 text-red-800' :
                          'bg-gray-100 text-gray-800'
                        }>
                          {escrow.status}
                        </Badge>
                        <div className="text-right">
                          <p className="font-bold">{formatCFA(escrow.amount)}</p>
                          <p className="text-xs text-gray-500">Votre part: {formatCFA(escrow.workerAmount)}</p>
                        </div>
                      </div>
                    </div>
                  ))
                ) : (
                  <p className="text-center text-gray-500 py-8">Aucun escrow pour le moment</p>
                )}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="withdrawals">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <TrendingUp className="h-5 w-5" />
                Historique des retraits
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {stats.recentWithdrawals && stats.recentWithdrawals.length > 0 ? (
                  stats.recentWithdrawals.map((withdrawal: any) => (
                    <div key={withdrawal.id} className="flex items-center justify-between p-4 border rounded-lg">
                      <div className="flex items-center gap-4">
                        <div className={cn('p-2 rounded-lg', withdrawal.status === 'COMPLETED' ? 'bg-green-100' : withdrawal.status === 'PENDING' ? 'bg-amber-100' : 'bg-red-100')}>
                          <TrendingUp className={cn('h-5 w-5', withdrawal.status === 'COMPLETED' ? 'text-green-600' : withdrawal.status === 'PENDING' ? 'text-amber-600' : 'text-red-600')} />
                        </div>
                        <div>
                          <p className="font-medium">Retrait vers {withdrawal.provider}</p>
                          <p className="text-sm text-gray-500">{new Date(withdrawal.createdAt).toLocaleDateString('fr-BJ')}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-3">
                        <Badge variant="outline" className={
                          withdrawal.status === 'COMPLETED' ? 'bg-green-100 text-green-800' :
                          withdrawal.status === 'PENDING' ? 'bg-amber-100 text-amber-800' :
                          'bg-red-100 text-red-800'
                        }>
                          {withdrawal.status}
                        </Badge>
                        <p className="font-bold text-green-600">{formatCFA(withdrawal.amount)}</p>
                      </div>
                    </div>
                  ))
                ) : (
                  <p className="text-center text-gray-500 py-8">Aucun retrait pour le moment</p>
                )}
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}