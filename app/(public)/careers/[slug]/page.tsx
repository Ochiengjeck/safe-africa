import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { formatDate, stripHtml } from "@/lib/format";
import { Badge } from "@/components/ui/badge";
import { RichTextContent } from "@/components/rich-text/content";
import { ApplicationForm } from "./application-form";
import { defaultApplicationFields, vacancyTypeLabel, type FormField } from "@/lib/careers/form-fields";
import { ArrowLeft, ArrowRight, Download } from "lucide-react";

export const revalidate = 600;

export async function generateStaticParams() {
  try {
    const vacancies = await prisma.vacancy.findMany({ where: { status: "OPEN", deletedAt: null }, select: { slug: true } });
    return vacancies.map((vacancy) => ({ slug: vacancy.slug }));
  } catch {
    // DB unreachable at build time — generate pages on demand instead.
    return [];
  }
}

export async function generateMetadata(props: { params: Promise<{ slug: string }> }) {
  const { slug } = await props.params;
  const vacancy = await prisma.vacancy.findUnique({ where: { slug } });
  return vacancy
    ? {
        title: `${vacancy.title} — Careers`,
        description: (vacancy.summary || stripHtml(vacancy.description)).slice(0, 160),
        alternates: { canonical: `/careers/${slug}` },
      }
    : {};
}

export default async function VacancyPage(props: { params: Promise<{ slug: string }> }) {
  const { slug } = await props.params;
  const vacancy = await prisma.vacancy.findUnique({ where: { slug }, include: { form: true } });
  // DRAFT vacancies are not public.
  if (!vacancy || vacancy.deletedAt || vacancy.status === "DRAFT") notFound();

  const fields = (vacancy.form?.fields as FormField[] | undefined) ?? defaultApplicationFields();
  const requireCv = vacancy.form?.requireCv ?? true;
  const resumeStrict = vacancy.resumeStrict || (vacancy.form?.resumeStrict ?? false);
  const resumeTemplateUrl = vacancy.resumeTemplateUrl || vacancy.form?.resumeTemplateUrl;

  const jobPostingLd = vacancy.status === "OPEN" && {
    "@context": "https://schema.org",
    "@type": "JobPosting",
    title: vacancy.title,
    description: vacancy.description,
    datePosted: vacancy.createdAt.toISOString(),
    ...(vacancy.deadline && { validThrough: vacancy.deadline.toISOString() }),
    employmentType:
      vacancy.type === "INTERNSHIP" ? "INTERN" : vacancy.type === "CONSULTANCY" ? "CONTRACTOR" : "FULL_TIME",
    hiringOrganization: {
      "@type": "Organization",
      name: "SAFE Africa Ltd",
      sameAs: "https://www.safeafrika.com",
      logo: "https://www.safeafrika.com/safe-africa-logo.png",
    },
    jobLocation: {
      "@type": "Place",
      address: { "@type": "PostalAddress", addressLocality: vacancy.location, addressCountry: "KE" },
    },
  };

  return (
    <main className="mx-auto max-w-4xl px-4 py-14 sm:py-16">
      {jobPostingLd && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jobPostingLd) }}
        />
      )}
      <Link href="/careers" className="inline-flex items-center gap-1 text-sm font-medium text-primary hover:underline">
        <ArrowLeft className="h-4 w-4" /> All vacancies
      </Link>
      <div className="mt-4 flex flex-wrap items-center gap-3">
        <h1 className="font-display text-2xl font-bold sm:text-3xl">{vacancy.title}</h1>
        <Badge variant={vacancy.status === "OPEN" ? "default" : "outline"}>
          {vacancy.status === "OPEN" ? "Open" : "Closed"}
        </Badge>
      </div>
      <p className="mt-2 text-muted-foreground">
        {vacancyTypeLabel(vacancy.type)} · {vacancy.location}
        {vacancy.deadline && <> · Apply by {formatDate(vacancy.deadline)}</>}
      </p>

      {vacancy.attachmentUrl && (
        <a
          href={vacancy.attachmentUrl}
          target="_blank"
          rel="noreferrer"
          className="mt-4 inline-flex items-center gap-2 rounded-md border bg-card px-4 py-2 text-sm font-medium transition-colors hover:border-primary/40 hover:text-primary"
        >
          <Download className="h-4 w-4" /> Download the full call (PDF)
        </a>
      )}

      <RichTextContent html={vacancy.description} className="prose prose-neutral dark:prose-invert mt-8 max-w-none" />

      {vacancy.status === "OPEN" ? (
        <section className="mt-12 rounded-xl border bg-card p-6 shadow-sm sm:p-8">
          <h2 className="font-display text-xl font-semibold">Apply for this position</h2>
          {vacancy.externalApply ? (
            <div className="mt-4 space-y-3">
              {vacancy.applyInstructions && (
                <p className="whitespace-pre-line text-muted-foreground">{vacancy.applyInstructions}</p>
              )}
              {vacancy.applyEmail && (
                <a
                  href={`mailto:${vacancy.applyEmail}`}
                  className="inline-flex items-center gap-1 text-sm font-medium text-primary hover:underline"
                >
                  {vacancy.applyEmail}
                </a>
              )}
            </div>
          ) : (
            <ApplicationForm
              vacancyId={vacancy.id}
              fields={fields}
              requireCv={requireCv}
              resumeStrict={resumeStrict}
              resumeTemplateUrl={resumeTemplateUrl}
            />
          )}
        </section>
      ) : (
        <div className="mt-12 rounded-xl border border-dashed p-8 text-center">
          <p className="text-muted-foreground">This vacancy is closed and no longer accepting applications.</p>
          <Link href="/careers/talent-pool" className="mt-3 inline-flex items-center gap-1 text-sm font-medium text-primary hover:underline">
            Join our talent pool to hear about future openings <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      )}
    </main>
  );
}
