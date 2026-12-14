import { simpleList } from "@/components/site/simple-list";

const p = simpleList("/videos", { kind: "video" }, { title: ["वीडियो", "Videos"], description: ["शहर और प्रदेश की वीडियो रिपोर्ट।", "Video reports from the city and the region."], empty: ["अभी कोई वीडियो नहीं", "No videos yet"] });
export const generateMetadata = p.generateMetadata;
export default p.Page;
