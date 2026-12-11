import { z } from "zod";
import { MIN_MISSION_BUDGET } from "@/lib/money";

export const CITIES = [
  "Cotonou",
  "Porto-Novo",
  "Abomey-Calavi",
  "Parakou",
  "Bohicon",
  "Natitingou",
  "Djougou",
  "Lokossa",
  "Ouidah",
  "Abomey",
] as const;

export const registerSchema = z
  .object({
    firstName: z.string().trim().min(2, "Prénom trop court").max(60),
    lastName: z.string().trim().min(2, "Nom trop court").max(60),
    email: z.string().trim().toLowerCase().email("Email invalide"),
    phone: z
      .string()
      .trim()
      .regex(/^\+?229\s?\d{2}[\s.-]?\d{2}[\s.-]?\d{2}[\s.-]?\d{2}$/, "Téléphone béninois attendu (+229 XX XX XX XX)"),
    password: z.string().min(8, "8 caractères minimum").max(100),
    role: z.enum(["CANDIDATE", "EMPLOYER"]),
    company: z.string().trim().max(120).optional().or(z.literal("")),
    city: z.enum(CITIES),
  })
  .refine((v) => v.role !== "EMPLOYER" || (v.company && v.company.length >= 2), {
    message: "Le nom de l'entreprise est requis pour un compte employeur",
    path: ["company"],
  });

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email("Email invalide"),
  password: z.string().min(1, "Mot de passe requis"),
});

const contractTypes = ["FULL_TIME", "PART_TIME", "CONTRACT", "INTERNSHIP", "FREELANCE"] as const;
const experienceLevels = ["BEGINNER", "INTERMEDIATE", "ADVANCED", "EXPERT"] as const;
const providers = ["MTN_MONEY", "MOOV_MONEY", "CELTIIS_CASH"] as const;

export type MobileMoneyProvider = (typeof providers)[number];

export const createJobSchema = z
  .object({
    type: z.enum(["OFFER", "MISSION"]),
    title: z.string().trim().min(5, "Titre trop court").max(120),
    description: z.string().trim().min(30, "Décrivez l'annonce en au moins 30 caractères").max(5000),
    requirements: z.string().trim().max(3000).optional().or(z.literal("")),
    categorySlug: z.string().min(1, "Catégorie requise"),
    city: z.enum(CITIES),
    deadline: z.string().datetime().optional().or(z.literal("")),
    // OFFER
    contractType: z.enum(contractTypes).optional(),
    experienceLevel: z.enum(experienceLevels).optional(),
    salaryMin: z.number().int().positive().optional(),
    salaryMax: z.number().int().positive().optional(),
    // MISSION
    budget: z.number().int().min(MIN_MISSION_BUDGET, `Budget minimum : ${MIN_MISSION_BUDGET} FCFA`).optional(),
  })
  .superRefine((v, ctx) => {
    if (v.type === "OFFER") {
      if (!v.contractType) {
        ctx.addIssue({ code: z.ZodIssueCode.custom, path: ["contractType"], message: "Type de contrat requis" });
      }
      if (v.salaryMin && v.salaryMax && v.salaryMin > v.salaryMax) {
        ctx.addIssue({ code: z.ZodIssueCode.custom, path: ["salaryMax"], message: "Doit être ≥ au salaire minimum" });
      }
    }
    if (v.type === "MISSION" && !v.budget) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, path: ["budget"], message: "Budget requis pour une mission" });
    }
  });

export const applySchema = z.object({
  coverLetter: z.string().trim().min(20, "Message de motivation trop court").max(2000).optional().or(z.literal("")),
  proposedBudget: z.number().int().min(MIN_MISSION_BUDGET).optional(),
});

export const applicationDecisionSchema = z.object({
  action: z.enum(["ACCEPT", "REJECT", "WITHDRAW"]),
});

export const fundSchema = z.object({
  provider: z.enum(providers),
  phone: z
    .string()
    .trim()
    .regex(/^\+?229[\s.-]?\d{2}[\s.-]?\d{2}[\s.-]?\d{2}[\s.-]?\d{2}$/, "Numéro mobile money béninois invalide"),
});

export const confirmSchema = z.object({ reference: z.string().trim().min(6) });

export const disputeSchema = z.object({
  reason: z.enum(["WORK_NOT_DELIVERED", "POOR_QUALITY", "SCOPE_CHANGE", "COMMUNICATION", "OTHER"]),
  description: z.string().trim().min(20, "Décrivez le litige (20 caractères min.)").max(2000),
});

export const resolveDisputeSchema = z.object({
  outcome: z.enum(["RELEASE", "REFUND"]),
  note: z.string().trim().max(1000).optional().or(z.literal("")),
});

export const ratingSchema = z.object({
  jobId: z.string().min(1),
  score: z.number().int().min(1).max(5),
  comment: z.string().trim().max(1000).optional().or(z.literal("")),
});

export type RegisterInput = z.infer<typeof registerSchema>;
export type CreateJobInput = z.infer<typeof createJobSchema>;

