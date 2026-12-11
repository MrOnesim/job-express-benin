import Link from "next/link";
import { Briefcase, MapPin, Star, Wallet } from "lucide-react";
import { Badge, Card } from "@/components/ui";
import { CategoryIcon } from "@/components/category-icon";
import { formatFcfa, formatSalary } from "@/lib/money";
import { CONTRACT_TYPE_LABEL, JOB_TYPE_LABEL, timeAgo } from "@/lib/labels";
import type { Job } from "@prisma/client";

type JobWithRelations = Job & {
  category: { name: string; icon: string };
  author: { company: string | null; firstName: string; lastName: string };
};

export function JobCard({ job }: { job: JobWithRelations }) {
  const isMission = job.type === "MISSION";
  const employerName = job.author.company ?? `${job.author.firstName} ${job.author.lastName}`;

  return (
    <Card
      className={
        "relative flex h-full flex-col p-5 transition hover:-translate-y-0.5 hover:shadow-lg " +
        (job.featured ? "ring-2 ring-gold-500/60" : "")
      }
    >
      {job.featured ? (
        <span className="absolute -top-2.5 right-4 inline-flex items-center gap-1 rounded-full bg-gold-500 px-2.5 py-0.5 text-[11px] font-bold text-stone-900 shadow-sm">
          <Star className="h-3 w-3 fill-stone-900" /> À la une
        </span>
      ) : null}

      <div className="mb-3 flex items-center justify-between gap-2">
        <Badge variant={isMission ? "gold" : "brand"}>
          {isMission ? <Wallet className="h-3 w-3" /> : <Briefcase className="h-3 w-3" />}
          {JOB_TYPE_LABEL[job.type]}
        </Badge>
        <span className="text-xs text-stone-400">{timeAgo(job.createdAt)}</span>
      </div>

      <Link href={`/jobs/${job.slug}`} className="group">
        <h3 className="text-lg font-bold leading-snug text-stone-900 group-hover:text-brand-700">
          {job.title}
        </h3>
      </Link>

      <p className="mt-1 text-sm font-medium text-stone-600">{employerName}</p>

      <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-sm text-stone-500">
        <span className="inline-flex items-center gap-1">
          <MapPin className="h-4 w-4 text-stone-400" />
          {job.city}
        </span>
        <span className="inline-flex items-center gap-1">
          <CategoryIcon name={job.category.icon} className="h-4 w-4 text-stone-400" />
          {job.category.name}
        </span>
        {job.contractType ? (
          <span className="hidden text-xs sm:inline">{CONTRACT_TYPE_LABEL[job.contractType]}</span>
        ) : null}
      </div>

      <div className="mt-4 flex items-end justify-between border-t border-stone-100 pt-4">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-wide text-stone-400">
            {isMission ? "Budget mission" : "Salaire mensuel"}
          </p>
          <p className="font-bold text-brand-700">
            {isMission ? formatFcfa(job.budget ?? 0) : formatSalary(job.salaryMin, job.salaryMax)}
          </p>
        </div>
        <Link
          href={`/jobs/${job.slug}`}
          className="rounded-lg bg-brand-50 px-3.5 py-2 text-sm font-semibold text-brand-700 transition hover:bg-brand-100"
        >
          Détails
        </Link>
      </div>
    </Card>
  );
}
