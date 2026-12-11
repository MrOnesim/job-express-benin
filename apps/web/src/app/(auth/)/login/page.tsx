'use client';

import { useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import { Label } from '@/components/ui/label';
import { AlertCircle, Phone, Mail, Loader2 } from 'lucide-react';
import { toast } from '@/hooks/use-toast';
import { api } from '@/lib/api';

const loginSchema = z.object({
  phoneNumber: z.string().min(8, 'Numéro invalide').max(15),
  purpose: z.enum(['LOGIN', 'PASSWORD_RESET']).default('LOGIN'),
});

type LoginForm = z.infer<typeof loginSchema>;

export default function LoginPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const purpose = (searchParams.get('purpose') as 'LOGIN' | 'PASSWORD_RESET') || 'LOGIN';
  const [isLoading, setIsLoading] = useState(false);
  const [sentOtp, setSentOtp] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
    setValue,
    watch,
  } = useForm<LoginForm>({
    resolver: zodResolver(loginSchema),
    defaultValues: { purpose },
  });

  const phoneNumber = watch('phoneNumber');

  const normalizePhone = (phone: string) => {
    const cleaned = phone.replace(/\s|-/g, '');
    if (cleaned.startsWith('+229')) return cleaned;
    if (cleaned.startsWith('00229')) return '+' + cleaned.slice(2);
    if (cleaned.length === 8 && /^\d{8}$/.test(cleaned)) return '+229' + cleaned;
    if (cleaned.length === 9 && cleaned.startsWith('0') && /^0\d{8}$/.test(cleaned)) return '+229' + cleaned.slice(1);
    return cleaned;
  };

  const formatPhone = (phone: string) => {
    const cleaned = phone.replace(/\D/g, '');
    if (cleaned.length <= 8) return cleaned;
    if (cleaned.length <= 10) return `+229 ${cleaned.slice(0, 2)} ${cleaned.slice(2, 4)} ${cleaned.slice(4, 6)} ${cleaned.slice(6, 8)}`;
    return phone;
  };

  const handlePhoneChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value.replace(/\D/g, '');
    const formatted = formatPhone(value);
    e.target.value = formatted;
    setValue('phoneNumber', formatted, { shouldValidate: true });
  };

  const onSubmit = async (data: LoginForm) => {
    setIsLoading(true);
    try {
      const normalized = normalizePhone(data.phoneNumber);
      await api.sendOtp(normalized, data.purpose);
      setSentOtp(true);
      toast({
        title: 'Code envoyé',
        description: `Un code à 6 chiffres a été envoyé par SMS au ${formatPhone(normalized)}`,
      });
      router.push(`/auth/verify?phone=${encodeURIComponent(normalized)}&purpose=${data.purpose}`);
    } catch (error: any) {
      const message = error.response?.data?.error?.message || 'Erreur lors de l\'envoi du code';
      toast({
        variant: 'destructive',
        title: 'Erreur',
        description: message,
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-brand-50 px-4 py-12">
      <Card className="w-full max-w-md">
        <CardHeader className="text-center">
          <div className="mx-auto mb-4 h-12 w-12 bg-primary/10 rounded-xl flex items-center justify-center">
            <Phone className="h-7 w-7 text-primary" />
          </div>
          <CardTitle className="text-2xl">Connexion</CardTitle>
          <CardDescription>
            {purpose === 'PASSWORD_RESET'
              ? 'Entrez votre numéro pour réinitialiser votre mot de passe'
              : 'Entrez votre numéro de téléphone pour recevoir un code de connexion'}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
            <div>
              <Label htmlFor="phoneNumber">Numéro de téléphone (Bénin)</Label>
              <div className="relative mt-1.5">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground">
                  +229
                </span>
                <Input
                  id="phoneNumber"
                  type="tel"
                  placeholder="XX XX XX XX"
                  value={phoneNumber}
                  onChange={handlePhoneChange}
                  className="pl-12"
                  maxLength={17}
                  autoComplete="tel"
                  disabled={sentOtp}
                  error={errors.phoneNumber?.message}
                />
              </div>
            </div>

            <Button type="submit" className="w-full" size="lg" loading={isLoading || sentOtp}>
              {sentOtp ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Code envoyé...
                </>
              ) : (
                'Envoyer le code par SMS'
              )}
            </Button>

            <p className="text-center text-sm text-muted-foreground">
              En continuant, vous acceptez nos{' '}
              <Link href="/terms" className="underline hover:text-foreground">Conditions d'utilisation</Link>
              {' '}et{' '}
              <Link href="/privacy" className="underline hover:text-foreground">Politique de confidentialité</Link>
            </p>

            <Separator>Ou</Separator>

            <Button type="button" variant="outline" className="w-full" onClick={() => router.push('/auth/register')}>
              Créer un compte
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}