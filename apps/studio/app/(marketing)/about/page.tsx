"use client";

import { HandHeart, Languages, Lock, Scale } from "lucide-react";
import { cn } from "@khabarcloud/ui";
import { useL } from "@/lib/i18n";
import { CountUp, Reveal, Tilt } from "@/components/marketing/motion";
import { CtaBand, Eyebrow, LinkArrow, PageHero, SectionHeader } from "@/components/marketing/sections";

// Coarse dotted India silhouette (shortcut: hand-drawn bitmap, not a real projection — decorative only).
const MAP = [
  "........##..............",
  ".......####.............",
  "......#####.............",
  ".....#######............",
  "....#########.....##....",
  "...############..####...",
  "..###############.###...",
  ".################.......",
  "#################.......",
  ".################.......",
  "..##############........",
  "...############.........",
  "....##########..........",
  ".....########...........",
  ".....#######............",
  "......######............",
  "......#####.............",
  ".......####.............",
  ".......###..............",
  "........##..............",
];
const CITIES: { x: number; y: number; en: string; hi: string; d: number; left?: boolean }[] = [
  { x: 6.6, y: 9.1, en: "Indore", hi: "इंदौर", d: 0, left: true },
  { x: 11.8, y: 6.6, en: "Lucknow", hi: "लखनऊ", d: 0.6 },
  { x: 4.9, y: 12.2, en: "Pune", hi: "पुणे", d: 1.2, left: true },
  { x: 9.6, y: 9.4, en: "Jabalpur", hi: "जबलपुर", d: 1.8 },
  { x: 6.2, y: 6, en: "Jaipur", hi: "जयपुर", d: 0.9 },
];

function IndiaMap() {
  const L = useL();
  const s = 14;
  return (
    <svg viewBox={`0 0 ${24 * s} ${20 * s}`} className="h-auto w-full" role="img" aria-label={L("Map of India marking our newsrooms in Indore, Lucknow, Pune, Jabalpur and Jaipur", "इंदौर, लखनऊ, पुणे, जबलपुर और जयपुर के न्यूज़रूम दिखाता भारत का नक्शा")}>
      {MAP.flatMap((row, y) => [...row].map((c, x) => (c === "#" ? <circle key={`${x}-${y}`} className="kc-pop" style={{ ["--i" as string]: (x + y) % 12 }} cx={x * s + s / 2} cy={y * s + s / 2} r={3.2} fill="var(--kc-line)" /> : null)))}
      {CITIES.map((c) => (
        <g key={c.en}>
          <circle className="kc-ping" style={{ ["--d" as string]: `${c.d}s` }} cx={c.x * s} cy={c.y * s} r={5} fill="#e11d48" />
          <circle cx={c.x * s} cy={c.y * s} r={5} fill="#e11d48" stroke="var(--kc-surface)" strokeWidth={2} />
          <text x={c.left ? c.x * s - 9 : c.x * s + 9} textAnchor={c.left ? "end" : "start"} y={c.y * s + 4} fontSize="11" fontWeight="700" fill="var(--kc-fg)">{L(c.en, c.hi)}</text>
        </g>
      ))}
    </svg>
  );
}

export default function AboutPage() {
  const L = useL();
  const timeline = [
    { y: "2023", t: L("Started in Indore", "इंदौर में शुरुआत"), b: L("Two engineers and a former city editor rebuild one Hindi daily's website.", "दो इंजीनियर और एक पूर्व सिटी संपादक ने एक हिन्दी दैनिक की वेबसाइट दोबारा बनाई।") },
    { y: "2024", t: L("The e-paper editor", "ई-पेपर एडिटर"), b: L("DTP vendors replaced by a browser editor that speaks Devanagari.", "DTP वेंडर की जगह देवनागरी समझने वाला ब्राउज़र एडिटर।") },
    { y: "2025", t: L("Ad desk & 500 newsrooms", "विज्ञापन डेस्क व 500 न्यूज़रूम"), b: L("Local ad booking across web and print; Lucknow and Pune teams join.", "वेब और प्रिंट पर स्थानीय विज्ञापन बुकिंग; लखनऊ और पुणे की टीमें जुड़ीं।") },
    { y: "2026", t: L("1,240 newsrooms", "1,240 न्यूज़रूम"), b: L("DPDP-ready platform, plugins and city editions for growing groups.", "DPDP के अनुरूप प्लेटफ़ॉर्म, प्लगइन और बढ़ते समूहों के लिए सिटी संस्करण।") },
  ];
  const values = [
    { icon: Languages, t: L("Bharat first", "पहले भारत"), b: L("Hindi and English first, every Indic script supported, built for budget phones on 4G.", "पहले हिन्दी और अंग्रेज़ी, हर भारतीय लिपि, 4G पर सस्ते फ़ोन के लिए बना।") },
    { icon: Lock, t: L("Your data, in India", "आपका डेटा, भारत में"), b: L("Stored in India, handled per the DPDP Act 2023, exportable any time.", "भारत में संग्रहीत, DPDP अधिनियम 2023 के अनुसार, कभी भी एक्सपोर्ट करें।") },
    { icon: Scale, t: L("Fair, rupee pricing", "उचित, रुपयों में क़ीमत"), b: L("Transparent plans, GST invoices, no lock-in and no surprise bills.", "पारदर्शी प्लान, GST बिल, न लॉक-इन, न अचानक बिल।") },
    { icon: HandHeart, t: L("Journalism matters", "पत्रकारिता ज़रूरी है"), b: L("Local news is how India learns about its roads, schools and mandis.", "स्थानीय ख़बरों से ही भारत अपनी सड़कों, स्कूलों और मंडियों के बारे में जानता है।") },
  ];
  const team = [
    { n: "Arjun Mehta", r: L("Co-founder, CEO", "सह-संस्थापक, CEO"), c: "#E11D48" },
    { n: "Kavita Sharma", r: L("Co-founder, former city editor", "सह-संस्थापक, पूर्व सिटी संपादक"), c: "#1E293B" },
    { n: "Farhan Siddiqui", r: L("Head of engineering", "इंजीनियरिंग प्रमुख"), c: "#0F766E" },
    { n: "Pallavi Deshpande", r: L("Print & e-paper lead", "प्रिंट व ई-पेपर प्रमुख"), c: "#B45309" },
    { n: "Rohit Verma", r: L("Publisher success, Lucknow", "प्रकाशक सफलता, लखनऊ"), c: "#7C3AED" },
    { n: "Sneha Kulkarni", r: L("Ad sales partnerships, Pune", "विज्ञापन साझेदारी, पुणे"), c: "#BE123C" },
  ];
  return (
    <>
      <PageHero eyebrow={L("About KhabarCloud", "KhabarCloud के बारे में")} title={L("Built for the newspapers that cover your mohalla", "आपके मोहल्ले की ख़बर देने वाले अख़बारों के लिए")}
        intro={L("India has thousands of district and city newspapers. Most still juggle a WordPress site, a DTP vendor for the e-paper and an ad register on paper.", "भारत में हज़ारों ज़िला और शहर स्तर के अख़बार हैं। ज़्यादातर अब भी वर्डप्रेस साइट, ई-पेपर के लिए DTP वेंडर और काग़ज़ के विज्ञापन रजिस्टर से काम चलाते हैं।")} />

      <section aria-labelledby="story" className="mx-auto grid max-w-7xl grid-cols-1 items-center gap-12 px-4 py-12 sm:px-6 lg:grid-cols-2">
        <div>
          <SectionHeader id="story" eyebrow={L("Our story", "हमारी कहानी")} title={L("One studio for the whole newsroom", "पूरे न्यूज़रूम के लिए एक स्टूडियो")} />
          <Reveal delay={100} className="mt-5 space-y-4 text-lg text-muted">
            <p>{L("KhabarCloud puts the website, the daily e-paper, the magazine and the ad desk into one studio. A reporter files from a phone, the editor approves, and the story appears on the site, in the e-paper and on WhatsApp within seconds.", "KhabarCloud वेबसाइट, दैनिक ई-पेपर, पत्रिका और विज्ञापन डेस्क को एक स्टूडियो में लाता है। संवाददाता फ़ोन से ख़बर भेजता है, संपादक मंज़ूर करता है और ख़बर कुछ सेकंड में साइट, ई-पेपर और WhatsApp पर पहुँच जाती है।")}</p>
            <p>{L("Our mission: give local newsrooms the same tools as national media houses, at a price that fits a team of five.", "हमारा मिशन: स्थानीय न्यूज़रूम को राष्ट्रीय मीडिया जैसे टूल देना, पाँच लोगों की टीम के बजट में।")}</p>
          </Reveal>
          <dl className="mt-8 grid grid-cols-3 gap-4">
            {[[<CountUp key="a" value={1240} />, L("newsrooms", "न्यूज़रूम")], [<CountUp key="b" value={14} />, L("states", "राज्य")], [<CountUp key="c" value={9} />, L("Indic scripts", "भारतीय लिपियाँ")]].map(([v, k], i) => (
              <Reveal key={String(k)} variant="up" delay={i * 90} className="flex flex-col-reverse border-l-2 border-brand pl-4">
                <dt className="text-sm text-muted">{k}</dt><dd className="text-3xl font-extrabold tracking-tight">{v}</dd>
              </Reveal>
            ))}
          </dl>
        </div>
        <Reveal variant="scale" className="relative mx-auto w-full max-w-lg rounded-3xl border border-line bg-surface p-6 shadow-[0_30px_80px_-40px_rgb(15_23_42/0.4)]">
          <IndiaMap />
        </Reveal>
      </section>

      <section aria-labelledby="journey" className="border-y border-line bg-surface">
        <div className="mx-auto max-w-7xl px-4 py-20 sm:px-6">
          <SectionHeader id="journey" center eyebrow={L("Journey", "सफ़र")} title={L("From one newspaper to 1,240 newsrooms", "एक अख़बार से 1,240 न्यूज़रूम तक")} />
          <Reveal variant="fade" className="relative mt-14">
            <span aria-hidden className="absolute left-5 top-0 h-full w-0.5 bg-line md:left-0 md:top-5 md:h-0.5 md:w-full" />
            <ol className="relative grid gap-10 md:grid-cols-4 md:gap-6">
            {timeline.map((s, i) => (
              <li key={s.y} className="relative pl-14 md:pl-0 md:pt-14">
                <span className="kc-pop absolute left-0 top-0 flex size-10 items-center justify-center rounded-full bg-brand text-xs font-bold text-white ring-8 ring-surface" style={{ ["--i" as string]: i * 2 }}>{s.y.slice(2)}</span>
                <p className="font-mono text-sm font-semibold text-brand">{s.y}</p>
                <h3 className="mt-1 text-lg font-bold">{s.t}</h3>
                <p className="mt-1 text-sm text-muted">{s.b}</p>
              </li>
            ))}
            </ol>
          </Reveal>
        </div>
      </section>

      <section aria-labelledby="values" className="mx-auto max-w-7xl px-4 py-20 sm:px-6">
        <SectionHeader id="values" eyebrow={L("What we believe", "हम क्या मानते हैं")} title={L("Values we build by", "हमारे मूल्य")} />
        <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {values.map((v, i) => (
            <Reveal key={v.t} variant={i % 2 ? "down" : "up"} delay={i * 90}>
              <Tilt className="h-full overflow-hidden rounded-3xl border border-line bg-surface p-6">
                <span className="flex size-12 items-center justify-center rounded-2xl bg-navy text-white"><v.icon className="size-5" aria-hidden /></span>
                <h3 className="mt-5 text-lg font-bold">{v.t}</h3>
                <p className="mt-2 text-sm text-muted">{v.b}</p>
              </Tilt>
            </Reveal>
          ))}
        </div>
      </section>

      <section aria-labelledby="team" className="mx-auto max-w-7xl px-4 pb-8 sm:px-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <SectionHeader id="team" eyebrow={L("Team", "टीम")} title={L("A small team in Indore, Lucknow and Pune", "इंदौर, लखनऊ और पुणे की एक छोटी टीम")} />
          <LinkArrow href="/contact">{L("Say hello", "हमें लिखें")}</LinkArrow>
        </div>
        <ul className="mt-10 grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-6">
          {team.map((m, i) => (
            <Reveal as="li" key={m.n} variant="scale" delay={i * 70} className="group rounded-3xl border border-line bg-surface p-5 text-center transition-transform hover:-translate-y-1">
              <span className={cn("mx-auto flex size-16 items-center justify-center rounded-full text-xl font-bold text-white transition-transform duration-300 group-hover:scale-110")} style={{ background: m.c }} aria-hidden>{m.n.split(" ").map((w) => w[0]).join("")}</span>
              <p className="mt-4 font-semibold">{m.n}</p>
              <p className="mt-0.5 text-xs text-muted">{m.r}</p>
            </Reveal>
          ))}
        </ul>
        <Eyebrow className="mt-8">{L("We are hiring Hindi-speaking engineers", "हम हिन्दी भाषी इंजीनियरों की भर्ती कर रहे हैं")}</Eyebrow>
      </section>
      <CtaBand />
    </>
  );
}
