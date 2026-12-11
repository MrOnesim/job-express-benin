import { z } from 'zod';
import { DisputeReason } from '@prisma/client';

export const createDisputeSchema = z.object({
  escrowAccountId: z.string().cuid(),
  reason: z.nativeEnum(DisputeReason),
  description: z.string().min(20).max(2000),
});

export type CreateDisputeDto = z.infer<typeof createDisputeSchema>;