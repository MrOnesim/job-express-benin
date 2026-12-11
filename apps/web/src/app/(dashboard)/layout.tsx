'use client';

import { ReactNode } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Separator } from '@/components/ui/separator';
import { useAuthStore } from '@/store/auth.store';
import { LogOut, LayoutDashboard, Wallet, Briefcase, User, Settings, Menu, X, CreditCard, TrendingUp, Gavel } from 'lucide-react';
import { getInitials } from '@/lib/utils';
import { UserRole } from '@job-express/shared';
import { useState } from 'react';

interface DashboardLayoutProps {
  children: ReactNode;
}

function getNavigation(role?: UserRole) {
  const baseNavigation = [
    { name: 'Tableau de bord', href: '/dashboard', icon: LayoutDashboard },
    { name: 'Mes missions', href: '/dashboard/jobs', icon: Briefcase },
  ];

  if (role === UserRole.CLIENT) {
    return [
      ...baseNavigation,
      { name: 'Portefeuille', href: '/dashboard/client/wallet', icon: Wallet },
      { name: 'Litiges', href: '/dashboard/client/disputes', icon: Gavel },
    ];
  }

  if (role === UserRole.WORKER) {
    return [
      ...baseNavigation,
      { name: 'Revenus', href: '/dashboard/worker/earnings', icon: TrendingUp },
      { name: 'Litiges', href: '/dashboard/worker/disputes', icon: Gavel },
    ];
  }

  if (role === UserRole.ADMIN) {
    return [
      ...baseNavigation,
      { name: 'Administration', href: '/dashboard/admin', icon: Settings },
    ];
  }

  return baseNavigation;
}

export default function DashboardLayout({ children }: DashboardLayoutProps) {
  const pathname = usePathname();
  const { user, logout } = useAuthStore();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);

  const navigation = getNavigation(user?.role);
  const handleLogout = () => {
    logout();
    window.location.href = '/auth/login';
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Mobile header */}
      <header className="lg:hidden bg-white border-b sticky top-0 z-40">
        <div className="flex h-16 items-center justify-between px-4">
          <Link href="/dashboard" className="flex items-center gap-2 font-heading text-xl font-bold text-primary">
            <Briefcase className="h-6 w-6" />
            <span>Job Express</span>
          </Link>
          <Button variant="ghost" size="icon" onClick={() => setMobileMenuOpen(true)}>
            <Menu className="h-6 w-6" />
          </Button>
        </div>
      </header>

      <div className="flex">
        {/* Sidebar */}
        <aside
          className={cn(
            'fixed inset-y-0 left-0 z-50 w-64 bg-white border-r transform transition-transform duration-200 lg:translate-x-0',
            mobileMenuOpen ? 'translate-x-0' : '-translate-x-full'
          )}
          aria-label="Sidebar"
        >
          <div className="flex h-16 items-center justify-between px-4 border-b lg:hidden">
            <Link href="/dashboard" className="flex items-center gap-2 font-heading text-xl font-bold text-primary">
              <Briefcase className="h-6 w-6" />
              <span>Job Express</span>
            </Link>
            <Button variant="ghost" size="icon" onClick={() => setMobileMenuOpen(false)}>
              <X className="h-6 w-6" />
            </Button>
          </div>

          <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto" role="navigation" aria-label="Main navigation">
            {navigation.map((item) => {
              const isActive = pathname === item.href || pathname.startsWith(item.href + '/');
              return (
                <Link
                  key={item.name}
                  href={item.href}
                  className={cn(
                    'flex items-center gap-3 px-3 py-2.5 text-sm font-medium rounded-lg transition-colors',
                    isActive
                      ? 'bg-primary text-primary-foreground'
                      : 'text-gray-700 hover:bg-gray-100 hover:text-gray-900'
                  )}
                  onClick={() => setMobileMenuOpen(false)}
                >
                  <item.icon className="h-5 w-5 flex-shrink-0" aria-hidden="true" />
                  {item.name}
                </Link>
              );
            })}
          </nav>

          <div className="p-4 border-t">
            <div className="flex items-center gap-3">
              <Avatar className="h-10 w-10">
                <AvatarImage src={user?.profilePhotoUrl || ''} alt={user?.firstName || ''} />
                <AvatarFallback>
                  {getInitials(user?.firstName || '', user?.lastName || '')}
                </AvatarFallback>
              </Avatar>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium truncate">{user?.firstName} {user?.lastName}</p>
                <p className="text-xs text-gray-500 capitalize">{user?.role?.toLowerCase()}</p>
              </div>
            </div>
            <Separator className="my-3" />
            <Button
              variant="outline"
              className="w-full justify-start gap-2"
              onClick={handleLogout}
            >
              <LogOut className="h-4 w-4" />
              Déconnexion
            </Button>
          </div>
        </aside>

        {/* Mobile overlay */}
        {mobileMenuOpen && (
          <div
            className="fixed inset-0 z-40 bg-black/50 lg:hidden"
            onClick={() => setMobileMenuOpen(false)}
            aria-hidden="true"
          />
        )}

        {/* Main content */}
        <main className="flex-1 lg:ml-64">
          <div className="p-4 lg:p-6 lg:pl-8">
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}