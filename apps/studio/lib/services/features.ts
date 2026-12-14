import { request } from "@khabarcloud/api-client";
import type { Db } from "@khabarcloud/mock-data";
import { ruleOf, type FeatureWithDraft, type Rule } from "@/components/business/features/rule";
import { writeAudit } from "./admin";

const find = (db: Db, tenantId: string, key: string) => {
  const f = db.features.find((x) => x.tenantId === tenantId && x.key === key) as FeatureWithDraft | undefined;
  if (!f) throw new Error("Feature not found");
  return f;
};

/** Make sure the live version has a snapshot so it can be rolled back to later. */
function ensureBaseline(f: FeatureWithDraft) {
  const entry = f.history.find((h) => h.version === f.version);
  if (entry) entry.snapshot ??= ruleOf(f);
  else f.history.push({ version: f.version, at: f.publishedAt, by: "—", summary: "Published version", snapshot: ruleOf(f) });
}

function apply(f: FeatureWithDraft, r: Rule, by: string, summary: string, keepDraft = false) {
  ensureBaseline(f);
  Object.assign(f, structuredClone(r));
  f.version += 1;
  f.status = "published";
  f.publishedAt = new Date().toISOString();
  f.history.push({ version: f.version, at: f.publishedAt, by, summary, snapshot: structuredClone(r) });
  if (keepDraft && f.draft) f.draft.enabled = r.enabled; // quick on/off must not throw away an unpublished draft
  else { delete f.draft; f.status = "published"; }
  if (keepDraft && f.draft) f.status = "draft";
}

export const featureService = {
  saveDraft: (tenantId: string, key: string, draft: Rule) =>
    request("features.saveDraft", (db) => { const f = find(db, tenantId, key); f.draft = structuredClone(draft); f.status = "draft"; }),
  discardDraft: (tenantId: string, key: string) =>
    request("features.discardDraft", (db) => { const f = find(db, tenantId, key); delete f.draft; f.status = "published"; }, 200),
  publish: (tenantId: string, key: string, by: string, summary: string) =>
    request("features.publish", (db) => {
      const f = find(db, tenantId, key);
      apply(f, f.draft ?? ruleOf(f), by, summary || "Published changes");
      writeAudit(db, { actor: by, action: "feature.publish", target: `${tenantId}/${key} v${f.version}` });
    }),
  toggle: (tenantId: string, key: string, enabled: boolean, by: string) =>
    request("features.toggle", (db) => {
      const f = find(db, tenantId, key);
      apply(f, { ...ruleOf(f), enabled }, by, enabled ? "Switched on" : "Switched off", true);
      writeAudit(db, { actor: by, action: enabled ? "feature.enable" : "feature.disable", target: `${tenantId}/${key}` });
    }, 250),
  rollback: (tenantId: string, key: string, version: number, by: string) =>
    request("features.rollback", (db) => {
      const f = find(db, tenantId, key);
      const snap = f.history.find((h) => h.version === version)?.snapshot;
      if (!snap) throw new Error("No snapshot for that version");
      apply(f, snap, by, `Rolled back to v${version}`);
      writeAudit(db, { actor: by, action: "feature.rollback", target: `${tenantId}/${key} → v${version}` });
    }),
};
