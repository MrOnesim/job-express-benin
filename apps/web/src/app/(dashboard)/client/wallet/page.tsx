'use client';

import { ClientWallet } from '@/components/payments/ClientWallet';

export default function ClientWalletPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Mon portefeuille</h1>
        <p className="text-gray-500 mt-1">Gérez votre solde, vos moyens de paiement et votre historique de transactions.</p>
      </div>
      <ClientWallet />
    </div>
  );
}