import { simpleList } from "@/components/site/simple-list";

const p = simpleList("/live", { kind: "live" }, { title: ["लाइव ब्लॉग", "Live blogs"], description: ["घटनाओं पर पल-पल के अपडेट।", "Minute-by-minute coverage of developing stories."], empty: ["अभी कोई लाइव कवरेज नहीं", "No live coverage right now"] });
export const generateMetadata = p.generateMetadata;
export default p.Page;
