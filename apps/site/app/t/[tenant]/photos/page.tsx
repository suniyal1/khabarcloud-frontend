import { simpleList } from "@/components/site/simple-list";

const p = simpleList("/photos", { kind: "gallery" }, { title: ["फ़ोटो गैलरी", "Photo galleries"], description: ["तस्वीरों में ख़बरें।", "The news in pictures."], empty: ["अभी कोई फ़ोटो गैलरी नहीं", "No photo galleries yet"] });
export const generateMetadata = p.generateMetadata;
export default p.Page;
