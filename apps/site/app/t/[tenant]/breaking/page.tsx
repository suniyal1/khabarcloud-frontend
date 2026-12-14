import { simpleList } from "@/components/site/simple-list";

const p = simpleList("/breaking", { breaking: true }, { title: ["ब्रेकिंग न्यूज़", "Breaking news"], description: ["अभी-अभी आई बड़ी ख़बरें।", "Major stories as they break."], empty: ["अभी कोई ब्रेकिंग ख़बर नहीं", "No breaking news right now"] });
export const generateMetadata = p.generateMetadata;
export default p.Page;
