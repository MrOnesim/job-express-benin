import { z } from 'zod';
import { DisputeStatus } from '@prisma/client';

export const resolveDisputeSchema = z.object({
  disputeId: z.string().cuid(),
  resolution: z.object({
    winner: z.enum(['WORKER', 'CLIENT', 'SPLIT']),
    workerAmount: z.number().int().nonnegative(),
    clientAmount: z.number().int().nonnegative(),
    reasoning: z.string().min(50).max(5000),
  }),
});

export type ResolveDisputeDto = z.infer<typeof resolveDisputeSchema>;