import { delay } from "@khabarcloud/api-client";
import { epaperService } from "@/lib/services/epaper";

// Simulated publish job (PDF §8 example): POST /editions/{id}/publish → 202 { jobId, status: "rendering" },
// then polling the job until "done". Each page "renders" as a print PDF page plus WebP images and a hotspot map.

export interface JobProgress { jobId: string; status: "rendering" | "published" | "failed"; done: number; total: number; log: string[] }

export async function runRenderJob(editionId: string, version: number, total: number, onProgress: (p: JobProgress) => void) {
  const jobId = `render-${editionId}-v${version}`;
  const log: string[] = [`202 Accepted { "jobId": "${jobId}", "status": "rendering", "pages": ${total} }`];
  onProgress({ jobId, status: "rendering", done: 0, total, log: [...log] });
  await epaperService.startRender(editionId);
  for (let i = 1; i <= total; i++) {
    await delay(220);
    log.push(`p${i}: print PDF page · p${i}@1x.webp · p${i}@2x.webp · hotspots`);
    onProgress({ jobId, status: "rendering", done: i, total, log: [...log] });
  }
  await delay(300);
  log.push(`200 OK { "status": "done", "pdfUrl": ".../ep/${editionId}/v${version}/edition.pdf" }`);
  await epaperService.finishRender(editionId, true);
  onProgress({ jobId, status: "published", done: total, total, log: [...log] });
}
