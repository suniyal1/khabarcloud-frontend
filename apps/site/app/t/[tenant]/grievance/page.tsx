import type { Metadata } from "next";
import { t } from "@khabarcloud/i18n";
import { getSite, bi, pageMeta } from "@/lib/tenant";
import { Container, PageTitle } from "@/components/site/bits";
import { SimulatedForm } from "@/components/islands/engage";

type P = { params: Promise<{ tenant: string }> };

export async function generateMetadata({ params }: P): Promise<Metadata> {
  const { tenant: slug } = await params;
  const { tenant, ctx } = getSite(slug);
  return pageMeta(tenant, "/grievance", t(ctx.locale, "grievance"), bi(ctx)("आईटी (मध्यवर्ती दिशानिर्देश और डिजिटल मीडिया आचार संहिता) नियम, 2021 के अंतर्गत शिकायत निवारण।", "Grievance redressal under the IT (Intermediary Guidelines and Digital Media Ethics Code) Rules, 2021."));
}

export default async function Grievance({ params }: P) {
  const { tenant: slug } = await params;
  const { db, tenant, ctx } = getSite(slug);
  const L = bi(ctx);
  const officer = db.users.find((u) => u.id === `u-owner-${tenant.id}`);
  const domain = tenant.customDomain ?? `${tenant.slug}.in`;
  return (
    <Container className="max-w-4xl">
      <PageTitle title={t(ctx.locale, "grievance")} description={L("आईटी (मध्यवर्ती दिशानिर्देश और डिजिटल मीडिया आचार संहिता) नियम, 2021 के नियम 18 के अनुसार", "As required by Rule 18 of the IT (Intermediary Guidelines and Digital Media Ethics Code) Rules, 2021")} />
      <section className="rounded-[var(--kc-radius)] border border-line bg-surface p-5">
        <h2 className="font-serif text-lg font-bold">{L("शिकायत अधिकारी", "Grievance Officer")}</h2>
        <dl className="mt-3 grid gap-x-6 gap-y-2 text-sm sm:grid-cols-[max-content_1fr]">
          <dt className="font-semibold">{L("नाम", "Name")}</dt><dd>{officer?.name ?? tenant.nameLatin}</dd>
          <dt className="font-semibold">{L("पद", "Designation")}</dt><dd>{L("प्रबंध संपादक", "Managing Editor")}</dd>
          <dt className="font-semibold">{L("ईमेल", "Email")}</dt><dd>grievance@{domain}</dd>
          <dt className="font-semibold">{L("पता", "Address")}</dt><dd>{tenant.nameLatin}, {tenant.city}</dd>
          <dt className="font-semibold">{L("समय", "Hours")}</dt><dd>{L("सोमवार–शनिवार, सुबह 10 से शाम 6 बजे", "Monday–Saturday, 10 am – 6 pm")}</dd>
        </dl>
      </section>
      <section className="kc-prose mt-6">
        <h2>{L("प्रक्रिया और समय-सीमा", "Process and timelines")}</h2>
        <ol>
          <li>{L("शिकायत मिलने के 24 घंटे के भीतर पावती दी जाएगी।", "Every complaint is acknowledged within 24 hours.")}</li>
          <li>{L("शिकायत का निपटारा 15 दिनों के भीतर किया जाएगा।", "Complaints are resolved within 15 days of receipt.")}</li>
          <li>{L("निर्णय से असंतुष्ट होने पर आप स्व-नियामक निकाय के पास अपील कर सकते हैं।", "If you are not satisfied with the decision, you may appeal to the self-regulating body.")}</li>
        </ol>
      </section>
      <section className="mt-6">
        <h2 className="mb-4 font-serif text-lg font-bold">{L("शिकायत दर्ज करें", "File a complaint")}</h2>
        <SimulatedForm locale={ctx.locale} refPrefix="GRV" submitLabel={L("शिकायत भेजें", "Submit complaint")} successTitle={L("शिकायत दर्ज हो गई। 24 घंटे में पावती मिलेगी।", "Complaint registered. You will be acknowledged within 24 hours.")}
          fields={[
            { name: "name", label: L("नाम", "Name"), required: true, autoComplete: "name" },
            { name: "email", label: L("ईमेल", "Email"), type: "email", required: true, autoComplete: "email" },
            { name: "url", label: L("संबंधित ख़बर का लिंक", "Link to the content"), required: true },
            { name: "type", label: L("शिकायत का प्रकार", "Type of complaint"), type: "select", options: [L("तथ्यात्मक त्रुटि", "Factual error"), L("मानहानि", "Defamation"), L("कॉपीराइट", "Copyright"), L("निजता", "Privacy"), L("अन्य", "Other")] },
            { name: "details", label: L("विवरण", "Details"), type: "textarea", required: true },
          ]} />
      </section>
    </Container>
  );
}
