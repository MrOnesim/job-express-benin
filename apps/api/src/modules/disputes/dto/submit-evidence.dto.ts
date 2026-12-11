import { z } from 'zod';

export const submitEvidenceSchema = z.object({
  disputeId: z.string().cuid(),
  type: z.enum(['TEXT', 'IMAGE', 'FILE', 'LINK']),
  content: z.string().min(1).max(5000),
  description: z.string().max(500).optional(),
});

export type SubmitEvidenceDto = z.infer<typeof submitEvidenceSchema>;