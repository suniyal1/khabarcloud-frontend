import { EpaperReaderPage, epaperMetadata, type EpaperProps } from "@/components/site/epaper-page";

// Magazine flipbook: same viewer, A4 ratio from the magazine publication, hard cover pages.
export const generateMetadata = (p: EpaperProps) => epaperMetadata(p, "magazine");
export default function MagazinePage(p: EpaperProps) {
  return EpaperReaderPage(p, "magazine");
}
