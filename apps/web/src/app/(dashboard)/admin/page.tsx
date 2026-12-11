'use client';

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@job-express/ui';
import { Users, Briefcase, DollarSign, Gavel, TrendingUp, AlertTriangle } from 'lucide-react';
import { formatCFA } from '@job-express/shared/constants';
import { useAuthStore } from '@/store/auth.store';
import { DisputeManager } from '@/components/payments/DisputeManager';

export default function AdminDashboardPage() {
  const { user } = useAuthStore();

  // Mock data for admin dashboard
  const stats = {
    totalUsers: 1250,
    totalJobs: 342,
    totalVolume: 45000000,
    pendingDisputes: 12,
    totalClients: 850,
    totalWorkers: 400,
  };

  const recentDisputes = [
    { id: '1', jobTitle: 'Développement site web', client: 'Jean Dupont', worker: 'Marie Kouassi', amount: 500000, status: 'OPEN', createdAt: '2024-01-15' },
    { id: '2', jobTitle: 'Design logo', client: 'Pierre Martin', worker: 'Ahmed Diallo', amount: 150000, status: 'UNDER_REVIEW', createdAt: '2024-01-14' },
    { id: '3', jobTitle: 'Rédaction articles', client: 'Sophie Bernard', worker: 'Fatou Ndiaye', amount: 200000, status: 'OPEN', createdAt: '2024-01-13' },
  ];

  const recentTransactions = [
    { id: '1', type: 'ESCROW_FUNDED', amount: 500000, jobTitle: 'Développement site web', date: '2024-01-15' },
    { id: '2', type: 'PAYMENT_RELEASED', amount: 450000, jobTitle: 'Design logo', date: '2024-01-14' },
    { id: '3', type: 'WITHDRAWAL_COMPLETED', amount: 200000, jobTitle: 'Rédaction articles', date: '2024-01-13' },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Tableau de bord admin</h1>
        <p className="text-gray-500 mt-1">Vue d'ensemble de la plateforme Job Express Bénin</p>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-6 gap-4">
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500">Utilisateurs totaux</p>
                <p className="text-3xl font-bold text-gray-900">{stats.totalUsers.toLocaleString()}</p>
              </div>
              <div className="p-3 bg-blue-100 rounded-full">
                <Users className="h-6 w-6 text-blue-600" />
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500">Clients</p>
                <p className="text-3xl font-bold text-gray-900">{stats.totalClients.toLocaleString()}</p>
              </div>
              <div className="p-3 bg-green-100 rounded-full">
                <Users className="h-6 w-6 text-green-600" />
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500">Workers</p>
                <p className="text-3xl font-bold text-gray-900">{stats.totalWorkers.toLocaleString()}</p>
              </div>
              <div className="p-3 bg-purple-100 rounded-full">
                <Users className="h-6 w-6 text-purple-600" />
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500">Missions totales</p>
                <p className="text-3xl font-bold text-gray-900">{stats.totalJobs.toLocaleString()}</p>
              </div>
              <div className="p-3 bg-amber-100 rounded-full">
                <Briefcase className="h-6 w-6 text-amber-600" />
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500">Volume total</p>
                <p className="text-3xl font-bold text-gray-900">{formatCFA(stats.totalVolume)}</p>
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
                <p className="text-sm text-gray-500">Litiges en cours</p>
                <p className="text-3xl font-bold text-red-600">{stats.pendingDisputes}</p>
              </div>
              <div className="p-3 bg-red-100 rounded-full">
                <AlertTriangle className="h-6 w-6 text-red-600" />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Main Content Tabs */}
      <Tabs defaultValue="disputes" className="space-y-4">
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="disputes">Litiges ({stats.pendingDisputes})</TabsTrigger>
          <TabsTrigger value="transactions">Transactions</TabsTrigger>
          <TabsTrigger value="users">Utilisateurs</TabsTrigger>
        </TabsList>

        <TabsContent value="disputes">
          <DisputeManager userRole="ADMIN" />
        </TabsContent>

        <TabsContent value="transactions">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <TrendingUp className="h-5 w-5" />
                Transactions récentes
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="text-left text-sm text-gray-500 border-b">
                      <th className="pb-3 font-medium">Type</th>
                      <th className="pb-3 font-medium">Mission</th>
                      <th className="pb-3 font-medium">Montant</th>
                      <th className="pb-3 font-medium">Date</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y">
                    {recentTransactions.map((tx) => (
                      <tr key={tx.id} className="hover:bg-gray-50">
                        <td className="py-3">
                          <Badge variant="outline" className={
                            tx.type === 'ESCROW_FUNDED' ? 'bg-blue-100 text-blue-800' :
                            tx.type === 'PAYMENT_RELEASED' ? 'bg-green-100 text-green-800' :
                            'bg-purple-100 text-purple-800'
                          }>
                            {tx.type.replace('_', ' ')}
                          </Badge>
                        </td>
                        <td className="py-3 font-medium">{tx.jobTitle}</td>
                        <td className="py-3 font-bold">{formatCFA(tx.amount)}</td>
                        <td className="py-3 text-gray-500">{new Date(tx.date).toLocaleDateString('fr-BJ')}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="users">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Users className="h-5 w-5" />
                Gestion des utilisateurs
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-gray-500">Interface de gestion des utilisateurs à venir</p>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}