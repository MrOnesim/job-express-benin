'use client';

import { WorkerEarningsDashboard } from '@/components/payments/WorkerEarningsDashboard';

export default function WorkerEarningsPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Mes revenus</h1>
        <p className="text-gray-500 mt-1">Suivez vos gains, effectuez des retraits et consultez votre historique.</p>
      </div>
      <WorkerEarningsDashboard />
    </div>
  );
}