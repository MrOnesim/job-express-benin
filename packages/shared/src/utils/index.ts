// Shared utilities for Job Express Bénin

import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'
import { format, formatDistanceToNow, parseISO, isValid } from 'date-fns'
import { fr } from 'date-fns/locale'

/**
 * Merge class names with tailwind-merge
 */
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

/**
 * Format date for display
 */
export function formatDate(date: Date | string, pattern = 'dd/MM/yyyy'): string {
  const d = typeof date === 'string' ? parseISO(date) : date
  if (!isValid(d)) return 'Invalid date'
  return format(d, pattern, { locale: fr })
}

/**
 * Format date and time for display
 */
export function formatDateTime(date: Date | string, pattern = 'dd/MM/yyyy HH:mm'): string {
  const d = typeof date === 'string' ? parseISO(date) : date
  if (!isValid(d)) return 'Invalid date'
  return format(d, pattern, { locale: fr })
}

/**
 * Format relative time (e.g., "2 hours ago")
 */
export function formatRelativeTime(date: Date | string): string {
  const d = typeof date === 'string' ? parseISO(date) : date
  if (!isValid(d)) return 'Invalid date'
  return formatDistanceToNow(d, { addSuffix: true, locale: fr })
}

/**
 * Format currency (CFA Franc)
 */
export function formatCurrency(amount: number, currency = 'XOF', locale = 'fr-BJ'): string {
  return new Intl.NumberFormat(locale, {
    style: 'currency',
    currency,
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount)
}

/**
 * Format salary range
 */
export function formatSalaryRange(min?: number, max?: number, currency = 'XOF'): string {
  if (!min && !max) return 'Non spécifié'
  if (min && max) {
    if (min === max) return formatCurrency(min, currency)
    return `${formatCurrency(min, currency)} - ${formatCurrency(max, currency)}`
  }
  if (min) return `À partir de ${formatCurrency(min, currency)}`
  return `Jusqu'à ${formatCurrency(max!, currency)}`
}

/**
 * Format phone number for Benin (+229 XX XX XX XX)
 */
export function formatPhoneNumber(phone: string): string {
  const cleaned = phone.replace(/\D/g, '')
  if (cleaned.startsWith('229')) {
    const num = cleaned.slice(3)
    if (num.length === 8) {
      return `+229 ${num.slice(0, 2)} ${num.slice(2, 4)} ${num.slice(4, 6)} ${num.slice(6, 8)}`
    }
  }
  if (cleaned.length === 8) {
    return `+229 ${cleaned.slice(0, 2)} ${cleaned.slice(2, 4)} ${cleaned.slice(4, 6)} ${cleaned.slice(6, 8)}`
  }
  return phone
}

/**
 * Alias for formatPhoneNumber for display purposes
 */
export function formatPhoneForDisplay(phone: string): string {
  return formatPhoneNumber(phone)
}

/**
 * Validate Benin phone number
 */
export function validatePhoneNumber(phone: string): boolean {
  const cleaned = phone.replace(/\D/g, '')
  return /^(229)?[0-9]{8}$/.test(cleaned)
}

/**
 * Generate slug from string
 */
export function generateSlug(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[àáâãäå]/g, 'a')
    .replace(/[èéêë]/g, 'e')
    .replace(/[ìíîï]/g, 'i')
    .replace(/[òóôõö]/g, 'o')
    .replace(/[ùúûü]/g, 'u')
    .replace(/[ç]/g, 'c')
    .replace(/[ñ]/g, 'n')
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
}

/**
 * Truncate text with ellipsis
 */
export function truncate(text: string, maxLength: number): string {
  if (text.length <= maxLength) return text
  return text.slice(0, maxLength).trim() + '...'
}

/**
 * Capitalize first letter of each word
 */
export function capitalizeWords(text: string): string {
  return text
    .split(' ')
    .map(word => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
    .join(' ')
}

/**
 * Get initials from name
 */
export function getInitials(firstName: string, lastName: string): string {
  return `${firstName.charAt(0)}${lastName.charAt(0)}`.toUpperCase()
}

/**
 * Generate random string
 */
export function generateRandomString(length: number, charset = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789'): string {
  let result = ''
  for (let i = 0; i < length; i++) {
    result += charset.charAt(Math.floor(Math.random() * charset.length))
  }
  return result
}

/**
 * Deep clone object
 */
export function deepClone<T>(obj: T): T {
  return JSON.parse(JSON.stringify(obj))
}

/**
 * Omit keys from object
 */
export function omit<T extends object, K extends keyof T>(obj: T, keys: K[]): Omit<T, K> {
  const result = { ...obj }
  keys.forEach(key => delete result[key])
  return result
}

/**
 * Pick keys from object
 */
export function pick<T extends object, K extends keyof T>(obj: T, keys: K[]): Pick<T, K> {
  const result = {} as Pick<T, K>
  keys.forEach(key => {
    if (key in obj) result[key] = obj[key]
  })
  return result
}

/**
 * Debounce function
 */
export function debounce<T extends (...args: unknown[]) => unknown>(
  func: T,
  wait: number
): (...args: Parameters<T>) => void {
  let timeout: NodeJS.Timeout | null = null
  return (...args: Parameters<T>) => {
    if (timeout) clearTimeout(timeout)
    timeout = setTimeout(() => func(...args), wait)
  }
}

/**
 * Throttle function
 */
export function throttle<T extends (...args: unknown[]) => unknown>(
  func: T,
  limit: number
): (...args: Parameters<T>) => void {
  let inThrottle = false
  return (...args: Parameters<T>) => {
    if (!inThrottle) {
      func(...args)
      inThrottle = true
      setTimeout(() => (inThrottle = false), limit)
    }
  }
}

/**
 * Sleep utility
 */
export function sleep(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms))
}

/**
 * Retry function with exponential backoff
 */
export async function retry<T>(
  fn: () => Promise<T>,
  maxAttempts = 3,
  baseDelay = 1000
): Promise<T> {
  let lastError: Error
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      return await fn()
    } catch (error) {
      lastError = error as Error
      if (attempt === maxAttempts) throw lastError
      await sleep(baseDelay * Math.pow(2, attempt - 1))
    }
  }
  throw lastError!
}

/**
 * Parse query string to object
 */
export function parseQueryString(query: string): Record<string, string> {
  const params = new URLSearchParams(query)
  const result: Record<string, string> = {}
  params.forEach((value, key) => {
    result[key] = value
  })
  return result
}

/**
 * Build query string from object
 */
export function buildQueryString(params: Record<string, unknown>): string {
  const searchParams = new URLSearchParams()
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') {
      if (Array.isArray(value)) {
        value.forEach(v => searchParams.append(key, String(v)))
      } else {
        searchParams.set(key, String(value))
      }
    }
  })
  return searchParams.toString()
}

/**
 * Get file extension
 */
export function getFileExtension(filename: string): string {
  return filename.slice(((filename.lastIndexOf('.') - 1) >>> 0) + 2)
}

/**
 * Format file size
 */
export function formatFileSize(bytes: number): string {
  if (bytes === 0) return '0 Bytes'
  const k = 1024
  const sizes = ['Bytes', 'KB', 'MB', 'GB', 'TB']
  const i = Math.floor(Math.log(bytes) / Math.log(k))
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i]
}

/**
 * Validate file type
 */
export function validateFileType(file: File, allowedTypes: string[]): boolean {
  return allowedTypes.includes(file.type)
}

/**
 * Validate file size
 */
export function validateFileSize(file: File, maxSizeMB: number): boolean {
  return file.size <= maxSizeMB * 1024 * 1024
}

/**
 * Convert object to FormData
 */
export function objectToFormData(obj: Record<string, unknown>, formData = new FormData(), prefix = ''): FormData {
  Object.entries(obj).forEach(([key, value]) => {
    const formKey = prefix ? `${prefix}[${key}]` : key
    if (value instanceof File) {
      formData.append(formKey, value)
    } else if (value instanceof Date) {
      formData.append(formKey, value.toISOString())
    } else if (Array.isArray(value)) {
      value.forEach((v, i) => {
        if (typeof v === 'object' && v !== null) {
          objectToFormData(v, formData, `${formKey}[${i}]`)
        } else {
          formData.append(`${formKey}[]`, String(v))
        }
      })
    } else if (typeof value === 'object' && value !== null) {
      objectToFormData(value as Record<string, unknown>, formData, formKey)
    } else if (value !== undefined && value !== null) {
      formData.append(formKey, String(value))
    }
  })
  return formData
}

/**
 * Check if running in browser
 */
export const isBrowser = typeof window !== 'undefined'

/**
 * Check if running on server
 */
export const isServer = !isBrowser

/**
 * Get environment variable with fallback
 */
export function getEnv(key: string, fallback = ''): string {
  return process.env[key] || fallback
}

/**
 * Check if development environment
 */
export const isDevelopment = process.env.NODE_ENV === 'development'

/**
 * Check if production environment
 */
export const isProduction = process.env.NODE_ENV === 'production'

/**
 * Check if test environment
 */
export const isTest = process.env.NODE_ENV === 'test'

/**
 * Normalize Benin phone number to +229XXXXXXXX format
 */
export function normalizeBeninPhone(phone: string): string {
  const cleaned = phone.replace(/\D/g, '');
  if (cleaned.startsWith('229')) {
    return `+${cleaned}`;
  }
  if (cleaned.length === 8) {
    return `+229${cleaned}`;
  }
  return phone;
}

/**
 * Calculate platform fee (5% by default)
 */
export function calculatePlatformFee(amount: number, feePercent = 5): number {
  return Math.round(amount * (feePercent / 100));
}

/**
 * JobFilters type for API compatibility
 */
export interface JobFilters {
  category?: string;
  subcategory?: string;
  minBudget?: number;
  maxBudget?: number;
  budgetType?: string;
  latitude?: number;
  longitude?: number;
  radius?: number;
  isUrgent?: boolean;
  search?: string;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
  page: number;
  limit: number;
}

/**
 * Get category info with label, icon, and color
 */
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