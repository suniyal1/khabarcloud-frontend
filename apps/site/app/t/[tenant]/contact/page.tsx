import type { Metadata } from "next";
import { Mail, Phone, MapPin } from "lucide-react";
import { t } from "@khabarcloud/i18n";
import { getSite, bi, pageMeta } from "@/lib/tenant";
import { Container, PageTitle } from "@/components/site/bits";
import { SimulatedForm } from "@/components/islands/engage";

type P = { params: Promise<{ tenant: string }> };

export async function generateMetadata({ params }: P): Promise<Metadata> {
  const { tenant: slug } = await params;
  const { tenant, ctx } = getSite(slug);
  return pageMeta(tenant, "/contact", t(ctx.locale, "contact"));
}

export default async function Contact({ params }: P) {
  const { tenant: slug } = await params;
  const { db, tenant, ctx } = getSite(slug);
  const L = bi(ctx);
  const bp = db.billingProfiles.find((b) => b.tenantId === tenant.id);
  return (
    <Container className="max-w-5xl">
      <PageTitle title={t(ctx.locale, "contact")} description={L("ख़बर की सूचना, विज्ञापन या सुझाव — हमें लिखें।", "News tips, advertising or feedback — write to us.")} />
      <div className="grid gap-8 md:grid-cols-5">
        <div className="md:col-span-3">
          <SimulatedForm locale={ctx.locale} refPrefix="MSG" submitLabel={L("संदेश भेजें", "Send message")} successTitle={L("आपका संदेश मिल गया। हम 2 कार्यदिवस में जवाब देंगे।", "Message received. We reply within 2 working days.")}
            fields={[
              { name: "name", label: L("नाम", "Name"), required: true, autoComplete: "name" },
              { name: "email", label: L("ईमेल", "Email"), type: "email", required: true, autoComplete: "email" },
              { name: "phone", label: L("मोबाइल (वैकल्पिक)", "Mobile (optional)"), type: "tel", autoComplete: "tel" },
              { name: "topic", label: L("विषय", "Topic"), type: "select", options: [L("ख़बर की सूचना", "News tip"), L("विज्ञापन", "Advertising"), L("सुधार / त्रुटि", "Correction"), L("अन्य", "Other")] },
              { name: "message", label: L("संदेश", "Message"), type: "textarea", required: true },
            ]} />
        </div>
        <address className="space-y-3 not-italic md:col-span-2">
          <p className="font-serif text-lg font-bold">{tenant.name}</p>
          <p className="flex gap-2 text-sm"><MapPin className="mt-0.5 size-4 shrink-0 text-[color-mix(in_srgb,var(--kc-primary)_65%,black)]" aria-hidden />{bp ? `${bp.address}, ${bp.city} ${bp.pin}` : tenant.city}</p>
          <p className="flex gap-2 text-sm"><Mail className="size-4 shrink-0 text-[color-mix(in_srgb,var(--kc-primary)_65%,black)]" aria-hidden />newsdesk@{tenant.customDomain ?? `${tenant.slug}.in`}</p>
          <p className="flex gap-2 text-sm"><Phone className="size-4 shrink-0 text-[color-mix(in_srgb,var(--kc-primary)_65%,black)]" aria-hidden />+91 731 400 0000</p>
          <p className="text-sm text-muted">{L("विज्ञापन के लिए", "Advertising")}: ads@{tenant.customDomain ?? `${tenant.slug}.in`}</p>
        </address>
      </div>
    </Container>
  );
}
