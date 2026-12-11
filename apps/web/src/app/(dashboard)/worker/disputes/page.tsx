'use client';

import { DisputeManager } from '@/components/payments/DisputeManager';

export default function WorkerDisputesPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Mes litiges</h1>
        <p className="text-gray-500 mt-1">Gérez et suivez vos litiges en cours.</p>
      </div>
      <DisputeManager userRole="WORKER" />
    </div>
  );
}