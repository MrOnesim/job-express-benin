'use client';

import { create } from 'zustand';
import { Job, JobCategory, PaginationMeta } from '@job-express/shared';

interface JobFilters {
  category?: JobCategory;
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

interface JobState {
  jobs: Job[];
  currentJob: Job | null;
  filters: JobFilters;
  pagination: PaginationMeta | null;
  isLoading: boolean;
  error: string | null;
  setJobs: (jobs: Job[]) => void;
  setCurrentJob: (job: Job | null) => void;
  addJob: (job: Job) => void;
  updateJob: (id: string, data: Partial<Job>) => void;
  removeJob: (id: string) => void;
  setFilters: (filters: Partial<JobFilters>) => void;
  setPagination: (pagination: PaginationMeta) => void;
  setLoading: (loading: boolean) => void;
  setError: (error: string | null) => void;
  clearFilters: () => void;
}

const defaultFilters: JobFilters = {
  page: 1,
  limit: 20,
  sortBy: 'createdAt',
  sortOrder: 'desc',
};

export const useJobStore = create<JobState>((set) => ({
  jobs: [],
  currentJob: null,
  filters: defaultFilters,
  pagination: null,
  isLoading: false,
  error: null,

  setJobs: (jobs) => set({ jobs }),

  setCurrentJob: (currentJob) => set({ currentJob }),

  addJob: (job) => set((state) => ({ jobs: [job, ...state.jobs] })),

  updateJob: (id, data) =>
    set((state) => ({
      jobs: state.jobs.map((job) => (job.id === id ? { ...job, ...data } : job)),
      currentJob: state.currentJob?.id === id ? { ...state.currentJob, ...data } : state.currentJob,
    })),

  removeJob: (id) =>
    set((state) => ({
      jobs: state.jobs.filter((job) => job.id !== id),
      currentJob: state.currentJob?.id === id ? null : state.currentJob,
    })),

  setFilters: (filters) =>
    set((state) => ({
      filters: { ...state.filters, ...filters },
    })),

  setPagination: (pagination) => set({ pagination }),

  setLoading: (isLoading) => set({ isLoading }),

  setError: (error) => set({ error }),

  clearFilters: () => set({ filters: defaultFilters }),
}));