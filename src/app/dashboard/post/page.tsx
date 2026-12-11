import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { redirect } from "next/navigation";
import { PostJobForm } from "@/components/forms/post-job-form";

export const dynamic = "force-dynamic";

export default async function PostJobPage() {
  const session = await getSession();
  if (!session) redirect("/login?next=/dashboard/post");

  const categories = await prisma.category.findMany({ orderBy: { order: "asc" } });

  return (
    <div>
      <h1 className="text-2xl font-extrabold tracking-tight text-stone-900">Publier une annonce</h1>
      <p className="mt-1 text-sm text-stone-500">
        Une offre d&apos;emploi salariée ou une mission rémunérée — la publication est gratuite.
      </p>
      <div className="mt-6 max-w-2xl">
        <PostJobForm
          categories={categories.map((c) => ({ slug: c.slug, name: c.name, icon: c.icon }))}
        />
      </div>
    </div>
  );
}
