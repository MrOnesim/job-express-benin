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
import { RadioGroup, RadioGroupItem } from '@radix-ui/react-radio-group';
import { User, Briefcase, Mail, Loader2, AlertCircle } from 'lucide-react';
import { toast } from '@/hooks/use-toast';
import { api } from '@/lib/api';
import { UserRole } from '@job-express/shared';

const registerSchema = z.object({
  phoneNumber: z.string().min(8, 'Numéro invalide').max(15),
  firstName: z.string().min(1, 'Prénom requis').max(50),
  lastName: z.string().min(1, 'Nom requis').max(50),
  email: z.string().email('Email invalide').optional().or(z.literal('')),
  role: z.enum([UserRole.WORKER, UserRole.CLIENT]),
  purpose: z.literal('REGISTRATION'),
});

type RegisterForm = z.infer<typeof registerSchema>;

const roleOptions = [
  { value: UserRole.WORKER, label: 'Je veux travailler', description: 'Trouver des missions près de chez moi', icon: Briefcase },
  { value: UserRole.CLIENT, label: 'J\'ai besoin de services', description: 'Publier des missions et embaucher', icon: User },
];

export default function RegisterPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const defaultRole = (searchParams.get('role') as UserRole) || UserRole.WORKER;
  const [isLoading, setIsLoading] = useState(false);
  const [sentOtp, setSentOtp] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
    setValue,
    watch,
  } = useForm<RegisterForm>({
    resolver: zodResolver(registerSchema),
    defaultValues: { role: defaultRole, purpose: 'REGISTRATION' },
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

  const onSubmit = async (data: RegisterForm) => {
    setIsLoading(true);
    try {
      const normalized = normalizePhone(data.phoneNumber);
      await api.sendOtp(normalized, 'REGISTRATION');
      setSentOtp(true);
      toast({
        title: 'Code envoyé',
        description: `Un code à 6 chiffres a été envoyé par SMS au ${formatPhone(normalized)}`,
      });
      router.push(`/auth/verify?phone=${encodeURIComponent(normalized)}&purpose=REGISTRATION&firstName=${encodeURIComponent(data.firstName)}&lastName=${encodeURIComponent(data.lastName)}&role=${data.role}&email=${encodeURIComponent(data.email || '')}`);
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
            <User className="h-7 w-7 text-primary" />
          </div>
          <CardTitle className="text-2xl">Créer un compte</CardTitle>
          <CardDescription>
            Rejoignez Job Express Bénin en quelques secondes
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
            {/* Role Selection */}
            <div>
              <Label className="block mb-3">Je suis :</Label>
              <RadioGroup onValueChange={(value) => setValue('role', value as UserRole)} defaultValue={defaultRole} className="grid gap-3">
                {roleOptions.map((option) => (
                  <label key={option.value} className="relative">
                    <RadioGroupItem value={option.value} className="sr-only" />
                    <div className={`
                      relative p-4 border-2 rounded-lg cursor-pointer transition-all
                      ${watch('role') === option.value
                        ? 'border-primary bg-primary/5'
                        : 'border-border hover:border-primary/50'
                      }
                    `}>
                      <div className="flex items-center gap-3">
                        <div className="h-10 w-10 rounded-lg bg-primary/10 flex items-center justify-center text-primary">
                          {React.createElement(option.icon, { className: 'h-5 w-5' })}
                        </div>
                        <div>
                          <div className="font-medium">{option.label}</div>
                          <div className="text-sm text-muted-foreground">{option.description}</div>
                        </div>
                      </div>
                    </div>
                  </label>
                ))}
              </RadioGroup>
            </div>

            <Separator />

            {/* Phone Number */}
            <div>
              <Label htmlFor="phoneNumber">Numéro de téléphone (Bénin) *</Label>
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

            {/* Name Fields */}
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="firstName">Prénom *</Label>
                <Input
                  id="firstName"
                  placeholder="Jean"
                  error={errors.firstName?.message}
                  disabled={sentOtp}
                  {...register('firstName')}
                />
              </div>
              <div>
                <Label htmlFor="lastName">Nom *</Label>
                <Input
                  id="lastName"
                  placeholder="Kouassi"
                  error={errors.lastName?.message}
                  disabled={sentOtp}
                  {...register('lastName')}
                />
              </div>
            </div>

            {/* Email (optional) */}
            <div>
              <Label htmlFor="email">Email (optionnel)</Label>
              <div className="relative mt-1.5">
                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  id="email"
                  type="email"
                  placeholder="jean@email.com"
                  className="pl-10"
                  error={errors.email?.message}
                  disabled={sentOtp}
                  {...register('email')}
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
              En créant un compte, vous acceptez nos{' '}
              <Link href="/terms" className="underline hover:text-foreground">Conditions d'utilisation</Link>
              {' '}et{' '}
              <Link href="/privacy" className="underline hover:text-foreground">Politique de confidentialité</Link>
            </p>

            <Separator>Ou</Separator>

            <Button type="button" variant="outline" className="w-full" onClick={() => router.push('/auth/login')}>
              Déjà un compte ? Se connecter
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}