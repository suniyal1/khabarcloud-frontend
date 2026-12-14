import { EpaperReaderPage, epaperMetadata, type EpaperProps } from "@/components/site/epaper-page";

export const generateMetadata = (p: EpaperProps) => epaperMetadata(p, "newspaper");
export default function EditionPage(p: EpaperProps) {
  return EpaperReaderPage(p, "newspaper");
}
