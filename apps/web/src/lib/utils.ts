import { type ClassValue, clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatPhoneNumber(phone: string): string {
  const cleaned = phone.replace(/\D/g, '');
  if (cleaned.startsWith('229')) {
    return `+${cleaned.slice(0, 3)} ${cleaned.slice(3, 5)} ${cleaned.slice(5, 7)} ${cleaned.slice(7, 9)} ${cleaned.slice(9, 11)}`;
  }
  if (cleaned.length === 8) {
    return `+229 ${cleaned.slice(0, 2)} ${cleaned.slice(2, 4)} ${cleaned.slice(4, 6)} ${cleaned.slice(6, 8)}`;
  }
  return phone;
}

export function formatPhoneForDisplay(phone: string): string {
  return formatPhoneNumber(phone);
}

export function parsePhoneNumber(phone: string): string {
  return phone.replace(/\D/g, '');
}

export function formatFCFA(amount: number): string {
  return new Intl.NumberFormat('fr-BJ', {
    style: 'currency',
    currency: 'XOF',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount);
}

export function formatRelativeTime(date: string | Date): string {
  const now = new Date();
  const then = new Date(date);
  const diffMs = now.getTime() - then.getTime();
  const diffMins = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMs / 3600000);
  const diffDays = Math.floor(diffMs / 86400000);

  if (diffMins < 1) return 'À l\'instant';
  if (diffMins < 60) return `Il y a ${diffMins} min`;
  if (diffHours < 24) return `Il y a ${diffHours}h`;
  if (diffDays < 7) return `Il y a ${diffDays}j`;
  return then.toLocaleDateString('fr-BJ', { day: 'numeric', month: 'short' });
}

export function calculateDistance(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

export function formatDate(date: string | Date): string {
  return new Date(date).toLocaleDateString('fr-BJ', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}

export function formatDateTime(date: string | Date): string {
  return new Date(date).toLocaleString('fr-BJ', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function truncate(str: string, length: number): string {
  if (str.length <= length) return str;
  return str.slice(0, length) + '...';
}

export function getInitials(firstName: string, lastName: string): string {
  return `${firstName?.[0] || ''}${lastName?.[0] || ''}`.toUpperCase();
}

export function slugify(str: string): string {
  return str
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, '')
    .replace(/[\s_-]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export function isValidBeninPhone(phone: string): boolean {
  const cleaned = phone.replace(/\D/g, '');
  return /^(229)?(9[0-9]|6[0-9]|5[0-9]|4[0-9]|7[0-9])[0-9]{6}$/.test(cleaned);
}

export function generateOTP(length = 6): string {
  return Math.floor(10 ** (length - 1) + Math.random() * 9 * 10 ** (length - 1)).toString();
}

export function getCategoryInfo(category: string) {
  const categories: Record<string, { label: string; icon: string; color: string }> = {
    CLEANING: { label: 'Ménage & Nettoyage', icon: '🧹', color: 'bg-blue-100 text-blue-800' },
    REPAIR: { label: 'Réparation & Bricolage', icon: '🔧', color: 'bg-orange-100 text-orange-800' },
    GARDENING: { label: 'Jardinage & Extérieur', icon: '🌱', color: 'bg-green-100 text-green-800' },
    MOVING: { label: 'Déménagement & Transport', icon: '📦', color: 'bg-purple-100 text-purple-800' },
    CHILDCARE: { label: 'Garde d\'enfants', icon: '👶', color: 'bg-pink-100 text-pink-800' },
    TUTORING: { label: 'Cours & Soutien scolaire', icon: '📚', color: 'bg-indigo-100 text-indigo-800' },
    DELIVERY: { label: 'Livraison & Courses', icon: '🛒', color: 'bg-teal-100 text-teal-800' },
    EVENTS: { label: 'Événements & Animation', icon: '🎉', color: 'bg-red-100 text-red-800' },
    BEAUTY: { label: 'Beauté & Bien-être', icon: '💄', color: 'bg-rose-100 text-rose-800' },
    TECH: { label: 'Informatique & Tech', icon: '💻', color: 'bg-gray-100 text-gray-800' },
    OTHER: { label: 'Autres services', icon: '📋', color: 'bg-slate-100 text-slate-800' },
  };
  return categories[category] || categories.OTHER;
}

export const JOB_CATEGORIES = [
  { key: 'CLEANING', label: 'Ménage & Nettoyage', icon: '🧹', color: 'bg-blue-100 text-blue-800' },
  { key: 'REPAIR', label: 'Réparation & Bricolage', icon: '🔧', color: 'bg-orange-100 text-orange-800' },
  { key: 'GARDENING', label: 'Jardinage & Extérieur', icon: '🌱', color: 'bg-green-100 text-green-800' },
  { key: 'MOVING', label: 'Déménagement & Transport', icon: '📦', color: 'bg-purple-100 text-purple-800' },
  { key: 'CHILDCARE', label: 'Garde d\'enfants', icon: '👶', color: 'bg-pink-100 text-pink-800' },
  { key: 'TUTORING', label: 'Cours & Soutien scolaire', icon: '📚', color: 'bg-indigo-100 text-indigo-800' },
  { key: 'DELIVERY', label: 'Livraison & Courses', icon: '🛒', color: 'bg-teal-100 text-teal-800' },
  { key: 'EVENTS', label: 'Événements & Animation', icon: '🎉', color: 'bg-red-100 text-red-800' },
  { key: 'BEAUTY', label: 'Beauté & Bien-être', icon: '💄', color: 'bg-rose-100 text-rose-800' },
  { key: 'TECH', label: 'Informatique & Tech', icon: '💻', color: 'bg-gray-100 text-gray-800' },
  { key: 'OTHER', label: 'Autres services', icon: '📋', color: 'bg-slate-100 text-slate-800' },
] as const;