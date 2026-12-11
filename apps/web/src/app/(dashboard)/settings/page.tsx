'use client';

import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@job-express/ui';
import { Separator } from '@/components/ui/separator';
import { useAuthStore } from '@/store/auth.store';
import { Bell, Moon, Sun, Globe, Shield, Trash2, Loader2 } from 'lucide-react';
import { toast } from '@/hooks/use-toast';

export default function SettingsPage() {
  const { user, logout } = useAuthStore();
  const [notifications, setNotifications] = useState({
    email: true,
    push: true,
    jobAlerts: true,
    paymentAlerts: true,
    messageAlerts: true,
  });
  const [theme, setTheme] = useState<'light' | 'dark' | 'system'>('system');
  const [language, setLanguage] = useState<'fr' | 'en'>('fr');
  const [isLoading, setIsLoading] = useState(false);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Paramètres</h1>
        <p className="text-gray-500 mt-1">Personnalisez votre expérience Job Express</p>
      </div>

      <Tabs defaultValue="notifications" className="space-y-4">
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="notifications">Notifications</TabsTrigger>
          <TabsTrigger value="appearance">Apparence</TabsTrigger>
          <TabsTrigger value="account">Compte</TabsTrigger>
        </TabsList>

        <TabsContent value="notifications" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Bell className="h-5 w-5" />
                Préférences de notification
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-medium">Notifications par email</p>
                  <p className="text-sm text-gray-500">Recevez des emails pour les activités importantes</p>
                </div>
                <Switch checked={notifications.email} onCheckedChange={(checked) => setNotifications(prev => ({ ...prev, email: checked }))} />
              </div>
              <Separator />
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-medium">Notifications push</p>
                  <p className="text-sm text-gray-500">Recevez des notifications sur votre appareil</p>
                </div>
                <Switch checked={notifications.push} onCheckedChange={(checked) => setNotifications(prev => ({ ...prev, push: checked }))} />
              </div>
              <Separator />
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-medium">Alertes missions</p>
                  <p className="text-sm text-gray-500">Nouvelles missions correspondant à vos critères</p>
                </div>
                <Switch checked={notifications.jobAlerts} onCheckedChange={(checked) => setNotifications(prev => ({ ...prev, jobAlerts: checked }))} />
              </div>
              <Separator />
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-medium">Alertes paiement</p>
                  <p className="text-sm text-gray-500">Paiements reçus, retraits, litiges</p>
                </div>
                <Switch checked={notifications.paymentAlerts} onCheckedChange={(checked) => setNotifications(prev => ({ ...prev, paymentAlerts: checked }))} />
              </div>
              <Separator />
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-medium">Alertes messages</p>
                  <p className="text-sm text-gray-500">Nouveaux messages reçus</p>
                </div>
                <Switch checked={notifications.messageAlerts} onCheckedChange={(checked) => setNotifications(prev => ({ ...prev, messageAlerts: checked }))} />
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="appearance" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Sun className="h-5 w-5" />
                Thème
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-3 gap-4">
                {(['light', 'dark', 'system'] as const).map((t) => (
                  <Button
                    key={t}
                    variant={theme === t ? 'default' : 'outline'}
                    onClick={() => setTheme(t)}
                    className="h-auto py-4 flex flex-col items-center gap-2"
                  >
                    {t === 'light' && <Sun className="h-6 w-6" />}
                    {t === 'dark' && <Moon className="h-6 w-6" />}
                    {t === 'system' && <Globe className="h-6 w-6" />}
                    <span className="capitalize">{t}</span>
                  </Button>
                ))}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Globe className="h-5 w-5" />
                Langue
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex gap-4">
                {(['fr', 'en'] as const).map((lang) => (
                  <Button
                    key={lang}
                    variant={language === lang ? 'default' : 'outline'}
                    onClick={() => setLanguage(lang)}
                    className="flex-1"
                  >
                    {lang === 'fr' ? 'Français' : 'English'}
                  </Button>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="account" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Shield className="h-5 w-5" />
                Données du compte
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between p-4 border rounded-lg">
                <div>
                  <p className="font-medium">Exporter mes données</p>
                  <p className="text-sm text-gray-500">Téléchargez une copie de vos données personnelles</p>
                </div>
                <Button variant="outline">Exporter</Button>
              </div>
              <Separator />
              <div className="flex items-center justify-between p-4 border rounded-lg">
                <div>
                  <p className="font-medium">Supprimer mon compte</p>
                  <p className="text-sm text-gray-500">Supprimez définitivement votre compte et toutes vos données</p>
                </div>
                <Button variant="destructive" onClick={() => { if (confirm('Êtes-vous sûr de vouloir supprimer votre compte ? Cette action est irréversible.')) { handleDeleteAccount(); } }}>
                  <Trash2 className="h-4 w-4 mr-2" />
                  Supprimer
                </Button>
              </div>
            </CardContent>
          </Card>

          <Card className="border-red-200">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-red-600">
                <Trash2 className="h-5 w-5" />
                Zone de danger
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-gray-500 mb-4">Les actions ci-dessous sont irréversibles.</p>
              <Button variant="destructive" onClick={() => { if (confirm('Êtes-vous sûr de vouloir vous déconnecter de tous les appareils ?')) { logout(); window.location.href = '/auth/login'; } }}>
                Se déconnecter de tous les appareils
              </Button>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}

function handleDeleteAccount() {
  // Implementation would go here
  toast({ title: 'Information', description: 'La suppression de compte sera implémentée prochainement.', variant: 'destructive' });
}