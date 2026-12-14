"use client";

import { ProseSection } from "@/components/marketing/chrome";
import { useL } from "@/lib/i18n";

export default function TermsPage() {
  const L = useL();
  const sections: [string, string][] = [
    [L("1. The service", "1. सेवा"), L("KhabarCloud provides hosted software to publish news websites, e-papers, magazines and advertisements. These terms apply to every publisher account and its team members.", "KhabarCloud न्यूज़ वेबसाइट, ई-पेपर, पत्रिका और विज्ञापन प्रकाशित करने के लिए होस्टेड सॉफ़्टवेयर देता है। ये शर्तें हर प्रकाशक खाते और उसके टीम सदस्यों पर लागू हैं।")],
    [L("2. Your account", "2. आपका खाता"), L("You must verify a mobile number or email. Owners and admins must use two-factor authentication. You are responsible for the actions of people you invite.", "आपको मोबाइल नंबर या ईमेल सत्यापित करना होगा। मालिक और एडमिन के लिए दो-चरणीय सत्यापन अनिवार्य है। आपके आमंत्रित लोगों के कार्यों की ज़िम्मेदारी आपकी है।")],
    [L("3. Your content", "3. आपकी सामग्री"), L("You own what you publish and grant us only the licence needed to host and display it. You confirm you hold rights to the text, photos and video you upload and that your content follows Indian law, including the IT Rules, 2021.", "आप जो प्रकाशित करते हैं उसके मालिक आप हैं; हमें केवल होस्ट और प्रदर्शित करने का लाइसेंस मिलता है। आप पुष्टि करते हैं कि अपलोड किए टेक्स्ट, फ़ोटो और वीडियो के अधिकार आपके पास हैं और सामग्री IT नियम 2021 सहित भारतीय क़ानून के अनुरूप है।")],
    [L("4. Acceptable use", "4. स्वीकार्य उपयोग"), L("No spam sites, copied articles, malware, illegal content or file hosting unrelated to publishing. Free sites stay out of search engines until five original stories are published. We may suspend sites after a verified abuse report.", "स्पैम साइट, कॉपी की गई ख़बरें, मैलवेयर, अवैध सामग्री या प्रकाशन से असंबंधित फ़ाइल होस्टिंग वर्जित है। फ़्री साइटें पाँच मूल ख़बरें प्रकाशित होने तक सर्च इंजन से बाहर रहती हैं। सत्यापित शिकायत पर साइट निलंबित की जा सकती है।")],
    [L("5. Plans, payment and GST", "5. प्लान, भुगतान और GST"), L("Prices are in INR excluding 18% GST. Subscriptions renew automatically through UPI Autopay or card. If a payment fails you get a 7-day grace period before the account moves to read-only.", "क़ीमतें INR में हैं, 18% GST अतिरिक्त। सदस्यता UPI ऑटोपे या कार्ड से अपने-आप नवीनीकृत होती है। भुगतान विफल होने पर खाता रीड-ओनली होने से पहले 7 दिन की छूट मिलती है।")],
    [L("6. Limits", "6. सीमाएँ"), L("Storage, seats, editions and file sizes depend on your plan. At 100% storage new uploads stop; nothing is deleted.", "स्टोरेज, सीटें, संस्करण और फ़ाइल आकार आपके प्लान पर निर्भर हैं। 100% स्टोरेज पर नए अपलोड रुकते हैं; कुछ हटाया नहीं जाता।")],
    [L("7. Cancellation", "7. रद्दीकरण"), L("Cancel anytime; the plan runs until the end of the paid period. We keep your data for 30 days after cancellation so you can export it.", "कभी भी रद्द करें; प्लान भुगतान अवधि के अंत तक चलता है। रद्दीकरण के बाद 30 दिन डेटा रखा जाता है ताकि आप एक्सपोर्ट कर सकें।")],
    [L("8. Liability and law", "8. दायित्व और क़ानून"), L("Our total liability is limited to the fees paid in the previous 12 months. These terms are governed by Indian law and courts in Indore, Madhya Pradesh have jurisdiction.", "हमारा कुल दायित्व पिछले 12 महीनों में चुकाए शुल्क तक सीमित है। ये शर्तें भारतीय क़ानून के अधीन हैं और क्षेत्राधिकार इंदौर, मध्य प्रदेश की अदालतों का है।")],
  ];
  return (
    <ProseSection eyebrow={L("Legal", "क़ानूनी")} title={L("Terms of service", "सेवा की शर्तें")} intro={L("Last updated 1 December 2026. Demo text for the prototype — not legal advice.", "अंतिम अपडेट 1 दिसंबर 2026। प्रोटोटाइप का डेमो टेक्स्ट — क़ानूनी सलाह नहीं।")}>
      {sections.map(([h, p]) => <section key={h}><h2>{h}</h2><p>{p}</p></section>)}
    </ProseSection>
  );
}
