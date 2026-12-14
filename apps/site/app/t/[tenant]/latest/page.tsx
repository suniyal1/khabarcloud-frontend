import { simpleList } from "@/components/site/simple-list";

const p = simpleList("/latest", {}, { title: ["ताज़ा ख़बरें", "Latest news"], description: ["हर पल की ख़बर, सबसे नई सबसे ऊपर।", "Every story, newest first."], empty: ["अभी कोई ख़बर प्रकाशित नहीं हुई", "No stories published yet"] });
export const generateMetadata = p.generateMetadata;
export default p.Page;
