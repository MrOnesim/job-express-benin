'use client';

import { useState, useEffect } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Loader2, Phone, AlertCircle, CheckCircle } from 'lucide-react';
import { toast } from '@/hooks/use-toast';
import { api } from '@/lib/api';
import { formatPhoneForDisplay } from '@/lib/utils';

const verifySchema = z.object({
  code: z.string().length(6, 'Le code doit contenir 6 chiffres').regex(/^\d{6}$/, 'Code invalide'),
});

type VerifyForm = z.infer<typeof verifySchema>;

export default function VerifyPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [isLoading, setIsLoading] = useState(false);
  const [resendLoading, setResendLoading] = useState(false);
  const [countdown, setCountdown] = useState(60);
  const [canResend, setCanResend] = useState(false);

  const phone = searchParams.get('phone');
  const purpose = searchParams.get('purpose') as 'REGISTRATION' | 'LOGIN' | 'PASSWORD_RESET' | 'PHONE_CHANGE';
  const firstName = searchParams.get('firstName');
  const lastName = searchParams.get('lastName');
  const role = searchParams.get('role') as 'WORKER' | 'CLIENT' | null;
  const email = searchParams.get('email') || undefined;

  const {
    register,
    handleSubmit,
    formState: { errors },
    setValue,
    watch,
  } = useForm<VerifyForm>({
    resolver: zodResolver(verifySchema),
  });

  // Countdown timer
  useEffect(() => {
    const timer = setInterval(() => {
      setCountdown((prev) => {
        if (prev <= 1) {
          setCanResend(true);
          clearInterval(timer);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, []);

  const onSubmit = async (data: VerifyForm) => {
    if (!phone) {
      toast({ variant: 'destructive', title: 'Erreur', description: 'Session expirée, veuillez recommencer' });
      router.push('/auth/login');
      return;
    }

    setIsLoading(true);
    try {
      const userData = purpose === 'REGISTRATION' && firstName && lastName && role
        ? { firstName, lastName, role, email }
        : undefined;

      const result = await api.verifyOtp({
        phoneNumber: phone,
        code: data.code,
        purpose,
        ...userData,
      });

      toast({
        title: 'Connexion réussie',
        description: purpose === 'REGISTRATION' ? 'Bienvenue sur Job Express Bénin !' : 'Vous êtes maintenant connecté',
      });

      // Redirect based on role
      if (purpose === 'REGISTRATION' && role === 'WORKER') {
        router.push('/dashboard/worker/profile');
      } else if (purpose === 'REGISTRATION' && role === 'CLIENT') {
        router.push('/dashboard/client/profile');
      } else {
        router.push('/dashboard');
      }
    } catch (error: any) {
      const message = error.response?.data?.error?.message || 'Code invalide ou expiré';
      toast({ variant: 'destructive', title: 'Erreur', description: message });
    } finally {
      setIsLoading(false);
    }
  };

  const handleResend = async () => {
    if (!phone || !canResend) return;

    setResendLoading(true);
    try {
      await api.sendOtp(phone, purpose);
      setCanResend(false);
      setCountdown(60);
      toast({ title: 'Code renvoyé', description: 'Un nouveau code a été envoyé par SMS' });
    } catch (error: any) {
      const message = error.response?.data?.error?.message || 'Erreur lors du renvoi';
      toast({ variant: 'destructive', title: 'Erreur', description: message });
    } finally {
      setResendLoading(false);
    }
  };

  const handleCodeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value.replace(/\D/g, '').slice(0, 6);
    e.target.value = value;
    setValue('code', value, { shouldValidate: true });
  };

  if (!phone) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Card className="w-full max-w-md">
          <CardContent className="p-6 text-center">
            <AlertCircle className="h-12 w-12 text-destructive mx-auto mb-4" />
            <h3 className="text-lg font-semibold mb-2">Session expirée</h3>
            <p className="text-muted-foreground mb-4">Veuillez recommencer la procédure de connexion.</p>
            <Button onClick={() => router.push('/auth/login')}>Retour à la connexion</Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-brand-50 px-4 py-12">
      <Card className="w-full max-w-md">
        <CardHeader className="text-center">
          <div className="mx-auto mb-4 h-12 w-12 bg-primary/10 rounded-xl flex items-center justify-center">
            <Phone className="h-7 w-7 text-primary" />
          </div>
          <CardTitle className="text-2xl">Vérification par SMS</CardTitle>
          <CardDescription>
            Nous avons envoyé un code à 6 chiffres au <strong>{formatPhoneForDisplay(phone)}</strong>
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
            <div className="grid grid-cols-6 gap-3" role="group" aria-label="Code de vérification à 6 chiffres">
              {[...Array(6)].map((_, i) => (
                <Input
                  key={i}
                  type="text"
                  maxLength={1}
                  inputMode="numeric"
                  pattern="[0-9]*"
                  autoComplete="one-time-code"
                  className="text-center text-2xl font-medium h-14 w-14"
                  onChange={handleCodeChange}
                  value={watch('code')[i] || ''}
                  onKeyDown={(e) => {
                    if (e.key === 'Backspace' && !e.currentTarget.value && i > 0) {
                      (e.currentTarget.previousElementSibling as HTMLElement | null)?.focus();
                    } else if (e.key !== 'Backspace' && e.currentTarget.value && i < 5) {
                      (e.currentTarget.nextElementSibling as HTMLElement | null)?.focus();
                    }
                  }}
                />
              ))}
            </div>

            {errors.code && (
              <p className="text-sm text-destructive text-center" role="alert">
                {errors.code.message}
              </p>
            )}

            <Button type="submit" className="w-full" size="lg" loading={isLoading} disabled={watch('code').length < 6}>
              {isLoading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Vérification...
                </>
              ) : (
                'Vérifier et continuer'
              )}
            </Button>

            <div className="text-center">
              {canResend ? (
                <Button type="button" variant="ghost" className="w-full" onClick={handleResend} loading={resendLoading}>
                  Renvoyer le code
                </Button>
              ) : (
                <p className="text-sm text-muted-foreground">
                  Renvoyer dans <span className="font-medium">{countdown}s</span>
                </p>
              )}
            </div>

            <p className="text-center text-xs text-muted-foreground">
              Vous n\'avez pas reçu le code ? Vérifiez vos messages ou{' '}
              <button type="button" className="text-primary underline" onClick={handleResend} disabled={!canResend || resendLoading}>
                renvoyez-le
              </button>
            </p>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}