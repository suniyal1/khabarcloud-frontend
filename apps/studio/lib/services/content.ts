import { request } from "@khabarcloud/api-client";
import { NOW, newId, type Article, type ArticleInput, type ArticleStatus, type Comment, type Db, type Poll, type Tag } from "@khabarcloud/mock-data";
import { ApiError } from "@khabarcloud/api-client";

// Newsroom service: articles, workflow, tags, comments, polls, live blogs. All writes go through request().

/** Timestamp for new records: never earlier than the fixed demo clock, so new items sort after the fixtures. */
export const stamp = () => new Date(Math.max(Date.now(), NOW)).toISOString();

/** Latin, URL-safe slug. Hindi titles mostly transliterate to nothing, so fall back to a dated slug the user can edit. */
export function slugify(title: string) {
  const s = title.normalize("NFKD").toLowerCase().replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 80);
  return s.length >= 3 ? s : `khabar-${new Date(Math.max(Date.now(), NOW)).toISOString().slice(0, 10)}`;
}

export const slugTaken = (db: Db, tenantId: string, slug: string, exceptId?: string | null) =>
  db.articles.some((a) => a.tenantId === tenantId && a.slug === slug && a.id !== exceptId);

/** First free variant of a slug: slug, slug-2, slug-3… */
export function uniqueSlug(db: Db, tenantId: string, slug: string, exceptId?: string | null) {
  let s = slug, n = 2;
  while (slugTaken(db, tenantId, s, exceptId)) s = `${slug}-${n++}`;
  return s;
}

function log(db: Db, tenantId: string, userId: string, action: string, target: string) {
  db.activity.unshift({ id: newId("act"), tenantId, at: stamp(), userId, action, target });
}

/** Author profile for a user in a tenant, created on first use so reporters can own their stories. */
export function ensureAuthor(db: Db, tenantId: string, userId: string) {
  let author = db.authors.find((a) => a.tenantId === tenantId && a.userId === userId);
  if (!author) {
    const user = db.users.find((u) => u.id === userId);
    author = { id: newId("au"), tenantId, userId, name: user?.name ?? "Staff", slug: slugify(user?.name ?? "staff") + "-" + userId.slice(-4), bio: "", beat: "Staff reporter", hue: user?.avatarHue ?? 200 };
    db.authors.push(author);
  }
  return author;
}

export interface ArticleExtras { gallery: Article["gallery"] }

export type SaveMode = "manual" | "autosave";

/** Create or update an article. Manual saves add a revision; autosaves only update the working copy. */
export function saveArticle(id: string | null, tenantId: string, userId: string, input: ArticleInput, extras: ArticleExtras, mode: SaveMode = "manual", note = "") {
  return request(mode === "autosave" ? "PATCH /articles/:id (autosave)" : id ? "PUT /articles/:id" : "POST /articles", (db) => {
    if (slugTaken(db, tenantId, input.slug, id)) throw new ApiError(409, "Slug already used", { slug: "This slug is already used by another story" });
    const at = stamp();
    const excerpt = input.excerpt || input.bodyHtml.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim().slice(0, 180);
    let a = id ? db.articles.find((x) => x.id === id) : undefined;
    if (id && !a) throw new ApiError(404, "Article not found");
    if (!a) {
      a = {
        id: newId("a"), tenantId, status: "draft", publishedAt: null, createdAt: at, views: 0, revisions: [], liveUpdates: [],
        ...input, excerpt, gallery: extras.gallery, updatedAt: at,
      };
      db.articles.unshift(a);
      log(db, tenantId, userId, "created a draft", a.title);
    } else {
      Object.assign(a, input, { excerpt, gallery: extras.gallery, updatedAt: at });
      if (a.status === "scheduled" && !input.scheduledAt) a.status = "draft";
    }
    if (mode === "manual") a.revisions.unshift({ id: newId("rev"), at, byUserId: userId, title: a.title, bodyHtml: a.bodyHtml, note: note || "Saved" });
    return a.id;
  }, mode === "autosave" ? 250 : 450);
}

export type WorkflowAction = "submit" | "withdraw" | "approve" | "reject" | "publish" | "schedule" | "unschedule" | "archive" | "restore";

const nextStatus: Record<WorkflowAction, ArticleStatus> = {
  submit: "review", withdraw: "draft", approve: "approved", reject: "draft", publish: "published", schedule: "scheduled", unschedule: "draft", archive: "archived", restore: "draft",
};

const verbs: Record<WorkflowAction, string> = {
  submit: "submitted for review", withdraw: "withdrew from review", approve: "approved", reject: "sent back to the reporter",
  publish: "published", schedule: "scheduled", unschedule: "unscheduled", archive: "archived", restore: "restored to draft",
};

/** Which workflow actions a role may take from a status. Publishing-type actions need articles.publish. */
export function allowedActions(status: ArticleStatus, canPublish: boolean): WorkflowAction[] {
  const writer: Partial<Record<ArticleStatus, WorkflowAction[]>> = { draft: ["submit"], review: ["withdraw"] };
  const editor: Partial<Record<ArticleStatus, WorkflowAction[]>> = {
    draft: ["publish", "schedule"], review: ["approve", "reject", "publish"], approved: ["publish", "schedule", "reject"],
    scheduled: ["publish", "unschedule"], published: ["archive"], archived: ["restore"],
  };
  return [...(writer[status] ?? []), ...(canPublish ? editor[status] ?? [] : [])];
}

export function transition(ids: string[], action: WorkflowAction, userId: string, scheduledAt?: string | null) {
  return request(`POST /articles/${action}`, (db) => {
    // Validate before touching anything: a throw inside request() must not leave half-applied changes.
    if (action === "schedule" && (!scheduledAt || Date.parse(scheduledAt) <= Math.max(Date.now(), NOW))) throw new ApiError(422, "Pick a time in the future", { scheduledAt: "Pick a time in the future" });
    let changed = 0;
    for (const id of ids) {
      const a = db.articles.find((x) => x.id === id);
      if (!a) continue;
      const at = stamp();
      a.status = nextStatus[action];
      a.updatedAt = at;
      if (action === "publish") { a.publishedAt = at; a.scheduledAt = null; }
      if (action === "schedule") a.scheduledAt = scheduledAt!;
      if (action === "unschedule") a.scheduledAt = null;
      a.revisions.unshift({ id: newId("rev"), at, byUserId: userId, title: a.title, bodyHtml: a.bodyHtml, note: verbs[action][0]!.toUpperCase() + verbs[action].slice(1) });
      log(db, a.tenantId, userId, verbs[action], a.title);
      if (action === "submit") db.notifications.unshift({ id: newId("n"), tenantId: a.tenantId, at, title: "Story waiting for review", body: a.title, kind: "info", read: false, href: `/articles/${a.id}` });
      changed++;
    }
    return changed;
  });
}

export function deleteArticles(ids: string[], userId: string) {
  return request("DELETE /articles", (db) => {
    const gone = db.articles.filter((a) => ids.includes(a.id));
    db.articles = db.articles.filter((a) => !ids.includes(a.id));
    db.comments = db.comments.filter((c) => !ids.includes(c.articleId));
    gone.forEach((a) => log(db, a.tenantId, userId, "deleted a story", a.title));
    return gone.length;
  });
}

export function createTag(tenantId: string, name: string) {
  return request("POST /tags", (db): Tag => {
    const clean = name.trim();
    const existing = db.tags.find((t) => t.tenantId === tenantId && t.name.toLowerCase() === clean.toLowerCase());
    if (existing) return existing;
    const tag = { id: newId("tag"), tenantId, name: clean, slug: slugify(clean) };
    db.tags.push(tag);
    return tag;
  }, 200);
}

// ---------- Comments ----------
export function setCommentStatus(ids: string[], status: Comment["status"]) {
  return request("PATCH /comments", (db) => {
    db.comments.forEach((c) => { if (ids.includes(c.id)) c.status = status; });
    return ids.length;
  }, 300);
}

export function deleteComments(ids: string[]) {
  return request("DELETE /comments", (db) => { db.comments = db.comments.filter((c) => !ids.includes(c.id)); return ids.length; }, 300);
}

// ---------- Polls ----------
export interface PollInput { question: string; options: { id?: string; label: string }[]; endsAt: string }

export function savePoll(tenantId: string, id: string | null, input: PollInput) {
  return request(id ? "PUT /polls/:id" : "POST /polls", (db) => {
    const opts = input.options.map((o) => {
      const prev = id ? db.polls.find((p) => p.id === id)?.options.find((x) => x.id === o.id) : undefined;
      return { id: o.id ?? newId("opt"), label: o.label.trim(), votes: prev?.votes ?? 0 };
    });
    if (id) {
      const p = db.polls.find((x) => x.id === id);
      if (!p) throw new ApiError(404, "Poll not found");
      Object.assign(p, { question: input.question.trim(), options: opts, endsAt: input.endsAt });
      return p.id;
    }
    const poll: Poll = { id: newId("poll"), tenantId, question: input.question.trim(), options: opts, status: "open", endsAt: input.endsAt };
    db.polls.unshift(poll);
    return poll.id;
  });
}

export function setPollStatus(id: string, status: Poll["status"]) {
  return request("PATCH /polls/:id", (db) => { const p = db.polls.find((x) => x.id === id); if (p) p.status = status; }, 300);
}

export function deletePoll(id: string) {
  return request("DELETE /polls/:id", (db) => { db.polls = db.polls.filter((p) => p.id !== id); }, 300);
}

// ---------- Live blogs ----------
export function createLiveBlog(tenantId: string, userId: string, title: string, categoryId: string, language: Article["language"]) {
  return request("POST /live-blogs", (db) => {
    const at = stamp();
    const author = ensureAuthor(db, tenantId, userId);
    const slug = uniqueSlug(db, tenantId, slugify(title));
    const a: Article = {
      id: newId("a"), tenantId, slug, title: title.trim(), subtitle: "", excerpt: "", bodyHtml: "", kind: "live", status: "draft", categoryId, tagIds: [], authorId: author.id,
      imageSeed: `live-${slug}`, imageAlt: title.trim(), gallery: [], videoUrl: "", liveUpdates: [], isBreaking: false, language, seoTitle: title.trim().slice(0, 70),
      seoDescription: "", canonicalUrl: "", publishedAt: null, updatedAt: at, createdAt: at, scheduledAt: null, views: 0, revisions: [],
    };
    db.articles.unshift(a);
    log(db, tenantId, userId, "started a live blog", a.title);
    return a.id;
  });
}

export function addLiveUpdate(articleId: string, text: string, pinned: boolean) {
  return request("POST /live-blogs/:id/updates", (db) => {
    const a = db.articles.find((x) => x.id === articleId);
    if (!a) throw new ApiError(404, "Live blog not found");
    a.liveUpdates.unshift({ at: stamp(), text: text.trim(), pinned });
    a.updatedAt = stamp();
  }, 300);
}

/** Updates are addressed by their timestamp + text, since the fixture shape has no id. */
const sameUpdate = (u: Article["liveUpdates"][number], key: { at: string; text: string }) => u.at === key.at && u.text === key.text;

export function togglePinUpdate(articleId: string, key: { at: string; text: string }) {
  return request("PATCH /live-blogs/:id/updates", (db) => {
    const u = db.articles.find((x) => x.id === articleId)?.liveUpdates.find((x) => sameUpdate(x, key));
    if (u) u.pinned = !u.pinned;
  }, 200);
}

export function deleteLiveUpdate(articleId: string, key: { at: string; text: string }) {
  return request("DELETE /live-blogs/:id/updates", (db) => {
    const a = db.articles.find((x) => x.id === articleId);
    if (a) a.liveUpdates = a.liveUpdates.filter((x) => !sameUpdate(x, key));
  }, 200);
}
