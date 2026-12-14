"use client";

import { ProseSection } from "@/components/marketing/chrome";
import { useL } from "@/lib/i18n";

export default function PrivacyPage() {
  const L = useL();
  const sections: [string, React.ReactNode][] = [
    [L("Who we are", "हम कौन हैं"), L("KhabarCloud is the Data Fiduciary for publisher accounts (owners and team members). For readers of a publisher's website, the publisher is the Data Fiduciary and KhabarCloud acts as its Data Processor under the Digital Personal Data Protection Act, 2023 (DPDP Act).", "प्रकाशक खातों (मालिक और टीम सदस्य) के लिए KhabarCloud डेटा फ़िड्यूशरी है। किसी प्रकाशक की वेबसाइट के पाठकों के लिए वह प्रकाशक डेटा फ़िड्यूशरी है और KhabarCloud डिजिटल व्यक्तिगत डेटा संरक्षण अधिनियम, 2023 (DPDP) के तहत डेटा प्रोसेसर है।")],
    [L("What we collect", "हम क्या एकत्र करते हैं"), L("Name, email, mobile number, publication details, billing details including GSTIN, sign-in and device logs, and the content you upload. We never store full card numbers — payments are handled by Razorpay or Stripe.", "नाम, ईमेल, मोबाइल नंबर, प्रकाशन विवरण, GSTIN सहित बिलिंग विवरण, साइन-इन व डिवाइस लॉग और आपकी अपलोड की गई सामग्री। हम पूरा कार्ड नंबर कभी स्टोर नहीं करते — भुगतान Razorpay या Stripe संभालते हैं।")],
    [L("Consent and purpose", "सहमति और उद्देश्य"), L("We process personal data only for a specified purpose after a clear, itemised notice in English or any Eighth Schedule language you choose. You can withdraw consent at any time from Settings, as easily as you gave it; withdrawal does not affect processing done before it.", "हम स्पष्ट, बिंदुवार सूचना (अंग्रेज़ी या आपकी चुनी आठवीं अनुसूची की भाषा में) के बाद केवल निर्दिष्ट उद्देश्य के लिए व्यक्तिगत डेटा प्रोसेस करते हैं। आप सेटिंग्स से कभी भी सहमति वापस ले सकते हैं, उतनी ही आसानी से जितनी से दी थी; इससे पहले की प्रोसेसिंग प्रभावित नहीं होती।")],
    [L("Your rights as a Data Principal", "डेटा प्रिंसिपल के रूप में आपके अधिकार"), (
      <ul key="rights">
        <li>{L("Access a summary of your personal data and how it is processed.", "अपने व्यक्तिगत डेटा और उसकी प्रोसेसिंग का सारांश पाना।")}</li>
        <li>{L("Correct, complete, update or erase your personal data.", "अपना डेटा सुधारना, पूरा करना, अपडेट करना या मिटाना।")}</li>
        <li>{L("Grievance redressal within the timelines set by the DPDP Rules.", "DPDP नियमों में तय समय में शिकायत निवारण।")}</li>
        <li>{L("Nominate a person to exercise your rights in case of death or incapacity.", "मृत्यु या अक्षमता की स्थिति में अधिकारों के उपयोग के लिए व्यक्ति नामित करना।")}</li>
      </ul>
    )],
    [L("Children's data", "बच्चों का डेटा"), L("Studio accounts are for adults only. Where a publisher's reader features may be used by children, verifiable parental consent is required, and we do not track, behaviourally monitor or target advertising at children.", "स्टूडियो खाते केवल वयस्कों के लिए हैं। जहाँ प्रकाशक के रीडर फ़ीचर बच्चे इस्तेमाल कर सकते हैं, वहाँ सत्यापन योग्य अभिभावक सहमति आवश्यक है; हम बच्चों को ट्रैक, व्यवहार-निगरानी या लक्षित विज्ञापन नहीं करते।")],
    [L("Where data is stored", "डेटा कहाँ रखा जाता है"), L("Primary databases and backups are hosted in India. Media is served through a global CDN for speed; any cross-border transfer follows the DPDP Act and is never to a country restricted by the Government of India.", "मुख्य डेटाबेस और बैकअप भारत में होस्ट हैं। गति के लिए मीडिया वैश्विक CDN से दिया जाता है; कोई भी सीमा-पार ट्रांसफ़र DPDP अधिनियम के अनुसार होता है और भारत सरकार द्वारा प्रतिबंधित देश को कभी नहीं।")],
    [L("Security and breach notice", "सुरक्षा और उल्लंघन सूचना"), L("We use encryption in transit and at rest, tenant isolation, two-factor authentication for owners and admins, and audited admin access. If a personal data breach occurs we will inform the Data Protection Board of India and every affected person without delay, describing what happened, the likely impact and what we are doing about it.", "हम ट्रांज़िट और स्टोरेज में एन्क्रिप्शन, टेनेंट अलगाव, मालिक व एडमिन के लिए दो-चरणीय सत्यापन और ऑडिट वाली एडमिन पहुँच इस्तेमाल करते हैं। व्यक्तिगत डेटा उल्लंघन होने पर हम भारतीय डेटा संरक्षण बोर्ड और हर प्रभावित व्यक्ति को बिना देरी सूचित करेंगे — क्या हुआ, संभावित प्रभाव और हमारे कदम।")],
    [L("Retention", "डेटा अवधि"), L("We keep account data while your subscription is active and for 30 days after cancellation, then erase it unless the law (for example GST record-keeping) requires us to keep invoices longer.", "सदस्यता सक्रिय रहने तक और रद्दीकरण के 30 दिन बाद तक डेटा रखा जाता है, फिर मिटा दिया जाता है — जब तक क़ानून (जैसे GST रिकॉर्ड) बिल लंबे समय तक रखने को न कहे।")],
    [L("Grievance Officer", "शिकायत अधिकारी"), L("Grievance Officer, KhabarCloud, 3rd floor, Vijay Nagar, Indore 452010 · privacy@khabarcloud.in · We acknowledge within 24 hours and resolve within 30 days. If unsatisfied, you may approach the Data Protection Board of India.", "शिकायत अधिकारी, KhabarCloud, तीसरी मंज़िल, विजय नगर, इंदौर 452010 · privacy@khabarcloud.in · 24 घंटे में पावती और 30 दिन में समाधान। असंतुष्ट होने पर आप भारतीय डेटा संरक्षण बोर्ड से संपर्क कर सकते हैं।")],
  ];
  return (
    <ProseSection eyebrow={L("Legal", "क़ानूनी")} title={L("Privacy policy", "गोपनीयता नीति")} intro={L("Written for the Digital Personal Data Protection Act, 2023. Last updated 1 December 2026. Demo text for the prototype — not legal advice.", "डिजिटल व्यक्तिगत डेटा संरक्षण अधिनियम, 2023 के अनुसार। अंतिम अपडेट 1 दिसंबर 2026। प्रोटोटाइप का डेमो टेक्स्ट — क़ानूनी सलाह नहीं।")}>
      {sections.map(([h, body]) => <section key={h}><h2>{h}</h2>{typeof body === "string" ? <p>{body}</p> : body}</section>)}
    </ProseSection>
  );
}
