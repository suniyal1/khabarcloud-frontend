"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import type { z } from "zod";
import {
  Save, Send, CheckCircle2, Globe, CalendarClock, Archive, RotateCcw, Trash2, Eye, ImagePlus, Paperclip, X, ArrowUp, ArrowDown, Zap, Undo2, Lock, Loader2, CircleCheck, CircleDot,
} from "lucide-react";
import { articleInput, articleKind, categories as listCategories, mutate, type Article, type ArticleInput, type MediaAsset } from "@khabarcloud/mock-data";
import { ApiError } from "@khabarcloud/api-client";
import {
  Badge, Button, Card, CardBody, CardHeader, Dialog, Field, Input, PageHeader, Select, SimulatedNote, Switch, Tabs, TabsContent, TabsList, TabsTrigger, Textarea, buttonVariants, cn, toast,
} from "@khabarcloud/ui";
import { useCurrent } from "@/lib/session";
import { useL, bytes, dateFmt } from "@/lib/i18n";
import { RichEditor } from "./rich-editor";
import { MediaPicker } from "./media-picker";
import { mediaSrc } from "./media-src";
import { LiveUpdatesPanel } from "./live-updates";
import { RevisionHistory } from "./revision-history";
import { StatusBadge, kindMeta, toLocalInput, fromLocalInput, useRelTime } from "./ui";
import { allowedActions, createTag, deleteArticles, ensureAuthor, saveArticle, slugTaken, slugify, transition, uniqueSlug, type WorkflowAction } from "@/lib/services/content";

type FormIn = z.input<typeof articleInput>;

const actionMeta: Record<WorkflowAction, { en: string; hi: string; icon: React.ComponentType; variant: "primary" | "outline" | "secondary" }> = {
  submit: { en: "Submit for review", hi: "समीक्षा हेतु भेजें", icon: Send, variant: "secondary" },
  withdraw: { en: "Withdraw", hi: "वापस लें", icon: Undo2, variant: "outline" },
  approve: { en: "Approve", hi: "स्वीकृत करें", icon: CheckCircle2, variant: "secondary" },
  reject: { en: "Send back", hi: "वापस भेजें", icon: Undo2, variant: "outline" },
  publish: { en: "Publish", hi: "प्रकाशित करें", icon: Globe, variant: "primary" },
  schedule: { en: "Schedule", hi: "शेड्यूल करें", icon: CalendarClock, variant: "outline" },
  unschedule: { en: "Unschedule", hi: "शेड्यूल हटाएँ", icon: Undo2, variant: "outline" },
  archive: { en: "Archive", hi: "संग्रहित करें", icon: Archive, variant: "outline" },
  restore: { en: "Restore to draft", hi: "ड्राफ़्ट में लौटाएँ", icon: RotateCcw, variant: "outline" },
};

function toForm(a: Article): FormIn {
  return {
    title: a.title, subtitle: a.subtitle, slug: a.slug, kind: a.kind, categoryId: a.categoryId, tagIds: a.tagIds, authorId: a.authorId, bodyHtml: a.bodyHtml,
    excerpt: a.excerpt, imageSeed: a.imageSeed, imageAlt: a.imageAlt, isBreaking: a.isBreaking, seoTitle: a.seoTitle, seoDescription: a.seoDescription,
    canonicalUrl: a.canonicalUrl, scheduledAt: a.scheduledAt, videoUrl: a.videoUrl, language: a.language,
  };
}

const youtubeEmbed = (url: string) => {
  const m = url.match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?v=|embed\/|shorts\/))([\w-]{6,})/);
  return m ? `https://www.youtube-nocookie.com/embed/${m[1]}` : null;
};

export function ArticleEditor({ id, initialKind }: { id: string | null; initialKind?: Article["kind"] }) {
  const { db, user, tenant, can } = useCurrent();
  const L = useL();
  const rel = useRelTime();
  const router = useRouter();
  const article = id ? db.articles.find((a) => a.id === id && a.tenantId === tenant?.id) ?? null : null;
  const cats = tenant ? listCategories(db, tenant.id) : [];
  const authors = db.authors.filter((a) => a.tenantId === tenant?.id);
  const myAuthor = authors.find((a) => a.userId === user?.id);
  const canPublish = can("articles.publish");

  // Reporters need an author profile before they can file a story.
  React.useEffect(() => {
    if (tenant && user && !myAuthor) mutate((d) => { ensureAuthor(d, tenant.id, user.id); });
  }, [tenant, user, myAuthor]);

  const form = useForm<FormIn, unknown, ArticleInput>({
    resolver: zodResolver(articleInput),
    mode: "onTouched",
    defaultValues: article ? toForm(article) : {
      title: "", subtitle: "", slug: "", kind: initialKind ?? "story", categoryId: cats[0]?.id ?? "", tagIds: [], authorId: myAuthor?.id ?? "",
      bodyHtml: "", excerpt: "", imageSeed: "", imageAlt: "", isBreaking: false, seoTitle: "", seoDescription: "", canonicalUrl: "", scheduledAt: null, videoUrl: "",
      language: tenant?.language ?? "hi-IN",
    },
  });
  const { register, control, watch, setValue, getValues, setError, handleSubmit, reset, formState: { errors, isDirty } } = form;
  const [gallery, setGallery] = React.useState<Article["gallery"]>(article?.gallery ?? []);
  const [galleryDirty, setGalleryDirty] = React.useState(false);
  const [slugTouched, setSlugTouched] = React.useState(!!article);
  const [saving, setSaving] = React.useState<"idle" | "saving" | "autosaving">("idle");
  const [savedAt, setSavedAt] = React.useState<string | null>(article?.updatedAt ?? null);
  const [picker, setPicker] = React.useState<null | { kind: MediaAsset["kind"]; multiple?: boolean; onPick: (a: MediaAsset[]) => void; title: string }>(null);
  const [confirmDelete, setConfirmDelete] = React.useState(false);
  const [tagText, setTagText] = React.useState("");
  const [tab, setTab] = React.useState("content");

  React.useEffect(() => { if (!getValues("authorId") && myAuthor) setValue("authorId", myAuthor.id); }, [myAuthor, getValues, setValue]);

  const v = watch();
  const status = article?.status ?? "draft";
  const isOwn = !!myAuthor && v.authorId === myAuthor.id;
  const editable = canPublish || (!article || (isOwn && (status === "draft" || status === "review")));
  const dirty = isDirty || galleryDirty;

  // Auto slug from headline until the user edits the slug.
  const title = v.title;
  React.useEffect(() => { if (!slugTouched && title) setValue("slug", slugify(title), { shouldDirty: true }); }, [title, slugTouched, setValue]);
  const slugClash = !!tenant && !!v.slug && slugTaken(db, tenant.id, v.slug, id);

  const persist = React.useCallback(async (values: ArticleInput, mode: "manual" | "autosave", note = "") => {
    if (!tenant || !user) return null;
    setSaving(mode === "autosave" ? "autosaving" : "saving");
    // Snapshot what is being saved; anything typed during the request stays dirty instead of being overwritten.
    const snap = getValues();
    try {
      const savedId = await saveArticle(id, tenant.id, user.id, values, { gallery }, mode, note);
      reset(snap, { keepValues: true });
      setGalleryDirty(false);
      setSavedAt(new Date().toISOString());
      return savedId;
    } catch (e) {
      if (e instanceof ApiError && e.fields?.slug) { setError("slug", { message: L("This slug is already used by another story", "यह स्लग किसी और ख़बर में है") }); setTab("content"); }
      toast(L("Could not save", "सेव नहीं हुआ"), { tone: "error", description: e instanceof Error ? e.message : undefined });
      return null;
    } finally { setSaving("idle"); }
  }, [tenant, user, id, gallery, reset, setError, getValues, L]);

  // Autosave drafts and stories in review a few seconds after the last change.
  React.useEffect(() => {
    if (!id || !dirty || !editable || !(status === "draft" || status === "review")) return;
    const t = setTimeout(() => {
      const parsed = articleInput.safeParse(getValues());
      if (parsed.success && !slugTaken(db, tenant!.id, parsed.data.slug, id)) void persist(parsed.data, "autosave");
    }, 3000);
    return () => clearTimeout(t);
  }, [v, dirty, id, editable, status, getValues, persist, db, tenant]);

  // Warn before leaving with unsaved changes.
  React.useEffect(() => {
    if (!dirty) return;
    const h = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", h);
    return () => window.removeEventListener("beforeunload", h);
  }, [dirty]);

  if (!tenant || !user) return null;

  const onSaveDraft = handleSubmit(async (values) => {
    const savedId = await persist(values, "manual", id ? "Edited" : "First draft");
    if (!savedId) return;
    toast(L("Saved", "सेव हुआ"), { description: L("A revision was added to the history.", "इतिहास में संशोधन जुड़ा।") });
    if (!id) router.replace(`/articles/${savedId}`);
  }, () => toast(L("Fix the highlighted fields", "चिह्नित फ़ील्ड ठीक करें"), { tone: "error" }));

  const runAction = (action: WorkflowAction) => handleSubmit(async (values) => {
    if (action === "schedule" && !values.scheduledAt) { setError("scheduledAt", { message: L("Pick a date and time", "तारीख़ और समय चुनें") }); return; }
    const savedId = dirty || !id ? await persist(values, "manual", "Saved before workflow change") : id;
    if (!savedId) return;
    try {
      await transition([savedId], action, user.id, values.scheduledAt);
      toast(L(`${actionMeta[action].en} — done`, `${actionMeta[action].hi} — हो गया`), {
        description: action === "publish" ? L("Live on the site within seconds.", "कुछ ही सेकंड में साइट पर।") : action === "schedule" && values.scheduledAt ? L(`Goes live ${dateFmt(values.scheduledAt, true)}`, `${dateFmt(values.scheduledAt, true)} पर प्रकाशित होगी`) : undefined,
      });
      if (!id) router.replace(`/articles/${savedId}`);
    } catch (e) {
      if (e instanceof ApiError && e.fields?.scheduledAt) setError("scheduledAt", { message: L("Pick a time in the future", "भविष्य का समय चुनें") });
      toast(L("Action failed", "कार्रवाई विफल"), { tone: "error", description: e instanceof Error ? e.message : undefined });
    }
  }, () => toast(L("Fix the highlighted fields", "चिह्नित फ़ील्ड ठीक करें"), { tone: "error" }))();

  const doDelete = async () => {
    if (!id) return;
    await deleteArticles([id], user.id);
    toast(L("Story deleted", "ख़बर हटाई गई"));
    router.push("/articles");
  };

  const addTag = async () => {
    const name = tagText.trim();
    if (name.length < 2) return;
    const tag = await createTag(tenant.id, name);
    if (!v.tagIds?.includes(tag.id)) setValue("tagIds", [...(v.tagIds ?? []), tag.id], { shouldDirty: true });
    setTagText("");
  };
  const tenantTags = db.tags.filter((t) => t.tenantId === tenant.id);
  const cat = cats.find((c) => c.id === v.categoryId);
  const domain = tenant.customDomain ?? `${tenant.slug}.khabarcloud.site`;
  const seoTitle = v.seoTitle || v.title || L("Headline", "शीर्षक");
  const seoDesc = v.seoDescription || v.excerpt || v.subtitle || "";
  const actions = editable || canPublish ? allowedActions(status, canPublish) : [];
  const ytEmbed = v.kind === "video" && v.videoUrl ? youtubeEmbed(v.videoUrl) : null;

  const autosaveLabel = saving === "autosaving" ? L("Autosaving…", "ऑटोसेव हो रहा है…") : saving === "saving" ? L("Saving…", "सेव हो रहा है…")
    : dirty ? L("Unsaved changes", "बिना सेव किए बदलाव") : savedAt ? L(`All changes saved · ${rel(savedAt)}`, `सभी बदलाव सेव · ${rel(savedAt)}`) : L("Not saved yet", "अभी सेव नहीं");

  return (
    <form onSubmit={(e) => { e.preventDefault(); void onSaveDraft(); }} noValidate>
      <PageHeader
        eyebrow={<Link href="/articles" className="hover:underline">{L("Articles", "ख़बरें")}</Link>}
        title={article ? L("Edit story", "ख़बर संपादित करें") : L("New story", "नई ख़बर")}
        description={<span className="inline-flex flex-wrap items-center gap-2"><StatusBadge status={status} />
          <span className="inline-flex items-center gap-1 text-xs" role="status" aria-live="polite">
            {saving !== "idle" ? <Loader2 className="size-3.5 animate-spin" aria-hidden /> : dirty ? <CircleDot className="size-3.5 text-amber" aria-hidden /> : <CircleCheck className="size-3.5 text-success" aria-hidden />}{autosaveLabel}
          </span></span>}
        actions={<>
          {id && <a href={`/articles/${id}/preview`} target="_blank" rel="noreferrer" className={buttonVariants({ variant: "outline" })}><Eye aria-hidden />{L("Preview", "पूर्वावलोकन")}</a>}
          {editable && <Button type="submit" variant="outline" loading={saving === "saving"}><Save aria-hidden />{L("Save draft", "ड्राफ़्ट सेव करें")}</Button>}
        </>}
      />

      {!editable && (
        <div className="mb-4 flex items-start gap-2 rounded-lg border border-line bg-surface-2 p-3 text-sm" role="note">
          <Lock className="mt-0.5 size-4 shrink-0" aria-hidden />
          {L("Read-only for your role: reporters can edit their own drafts and stories in review. An editor can change published stories.", "आपकी भूमिका के लिए केवल पढ़ें: संवाददाता अपने ड्राफ़्ट और समीक्षा वाली ख़बरें ही बदल सकते हैं।")}
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="min-w-0">
          <Tabs value={tab} onValueChange={setTab}>
            <TabsList>
              <TabsTrigger value="content">{L("Content", "सामग्री")}</TabsTrigger>
              <TabsTrigger value="seo">{L("SEO & social", "एसईओ व सोशल")}{(errors.seoTitle || errors.seoDescription) && <span className="ml-1 text-danger">!</span>}</TabsTrigger>
              <TabsTrigger value="history" disabled={!article}>{L("History", "इतिहास")}{article && <span className="ml-1 text-muted">({article.revisions.length})</span>}</TabsTrigger>
            </TabsList>

            <TabsContent value="content"><fieldset disabled={!editable} className="min-w-0 space-y-5">
              <Field label={L("Headline", "शीर्षक")} htmlFor="title" required error={errors.title?.message} hint={L(`${v.title?.length ?? 0}/160`, `${v.title?.length ?? 0}/160`)}>
                <Textarea id="title" rows={2} className="min-h-0 font-serif text-xl font-bold" aria-invalid={!!errors.title} {...register("title")} placeholder={L("e.g. Indore metro trial run extended to Radisson Square", "जैसे इंदौर मेट्रो का ट्रायल रन रेडिसन चौराहे तक")} />
              </Field>
              <Field label={L("Subheadline", "उपशीर्षक")} htmlFor="subtitle" error={errors.subtitle?.message}>
                <Textarea id="subtitle" rows={2} className="min-h-0" {...register("subtitle")} />
              </Field>
              <Field label={L("Slug (web address)", "स्लग (वेब पता)")} htmlFor="slug" required
                error={errors.slug?.message ?? (slugClash ? L("Another story already uses this slug", "यह स्लग किसी और ख़बर में है") : undefined)}
                hint={`${domain}/${cat?.slug ?? "news"}/${v.slug || "…"}`}>
                <div className="flex gap-2">
                  <Input id="slug" aria-invalid={!!errors.slug || slugClash} {...register("slug", { onChange: () => setSlugTouched(true) })} />
                  {slugClash && <Button type="button" variant="outline" onClick={() => setValue("slug", uniqueSlug(db, tenant.id, v.slug, id), { shouldDirty: true, shouldValidate: true })}>{L("Make unique", "अद्वितीय बनाएँ")}</Button>}
                  {slugTouched && <Button type="button" variant="ghost" onClick={() => { setSlugTouched(false); setValue("slug", slugify(v.title ?? ""), { shouldDirty: true }); }}>{L("From headline", "शीर्षक से")}</Button>}
                </div>
              </Field>

              <Field label={L("Story type", "ख़बर का प्रकार")} htmlFor="kind">
                <div role="radiogroup" aria-label={L("Story type", "ख़बर का प्रकार")} className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                  {articleKind.options.map((k) => (
                    <label key={k} className={cn("flex min-h-11 cursor-pointer items-center justify-center rounded-lg border px-3 text-sm font-medium has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-brand", v.kind === k ? "border-brand bg-brand-50 text-brand-600 dark:bg-rose-950 dark:text-rose-300" : "border-line hover:bg-surface-2")}>
                      <input type="radio" value={k} className="sr-only" {...register("kind")} />{L(kindMeta[k].en, kindMeta[k].hi)}
                    </label>
                  ))}
                </div>
              </Field>

              {v.kind === "video" && (
                <Card><CardBody className="space-y-3">
                  <Field label={L("Video URL", "वीडियो URL")} htmlFor="videoUrl" hint={L("YouTube links are recommended on every plan; native video uses your storage.", "हर प्लान पर YouTube लिंक बेहतर हैं; अपना वीडियो स्टोरेज लेता है।")}
                    error={v.videoUrl && !/^https:\/\//.test(v.videoUrl) ? L("Use an https:// link", "https:// लिंक दें") : undefined}>
                    <div className="flex gap-2">
                      <Input id="videoUrl" {...register("videoUrl")} placeholder="https://youtu.be/…" />
                      <Button type="button" variant="outline" onClick={() => setPicker({ kind: "video", title: L("Choose a video", "वीडियो चुनें"), onPick: ([m]) => m && setValue("videoUrl", `https://media.khabarcloud.site/${tenant.slug}/${m.name}`, { shouldDirty: true }) })}>{L("From library", "लाइब्रेरी से")}</Button>
                    </div>
                  </Field>
                  {ytEmbed && <iframe src={ytEmbed} title={L("Video preview", "वीडियो पूर्वावलोकन")} className="aspect-video w-full rounded-lg border border-line" sandbox="allow-scripts allow-same-origin allow-presentation" allow="encrypted-media; picture-in-picture" loading="lazy" />}
                </CardBody></Card>
              )}

              {v.kind === "gallery" && (
                <Card>
                  <CardHeader title={L("Gallery photos", "गैलरी फ़ोटो")} description={L(`${gallery.length} photos · add captions for every photo`, `${gallery.length} फ़ोटो · हर फ़ोटो का कैप्शन लिखें`)}
                    action={<Button type="button" size="sm" variant="outline" onClick={() => setPicker({ kind: "image", multiple: true, title: L("Add gallery photos", "गैलरी फ़ोटो जोड़ें"), onPick: (ms) => { setGallery((g) => [...g, ...ms.map((m) => ({ seed: m.seed, caption: m.alt }))]); setGalleryDirty(true); } })}><ImagePlus aria-hidden />{L("Add photos", "फ़ोटो जोड़ें")}</Button>} />
                  <CardBody>
                    {gallery.length === 0 ? <p className="text-sm text-muted">{L("No photos yet.", "अभी कोई फ़ोटो नहीं।")}</p> : (
                      <ol className="space-y-2">
                        {gallery.map((g, i) => (
                          <li key={`${g.seed}-${i}`} className="flex items-center gap-3">
                            <img src={mediaSrc(g.seed, 160)} alt="" width={80} height={45} className="h-12 w-20 shrink-0 rounded object-cover" loading="lazy" />
                            <Input aria-label={L(`Caption for photo ${i + 1}`, `फ़ोटो ${i + 1} का कैप्शन`)} value={g.caption} onChange={(e) => { const c = e.target.value; setGallery((arr) => arr.map((x, j) => (j === i ? { ...x, caption: c } : x))); setGalleryDirty(true); }} />
                            <Button type="button" size="iconSm" variant="ghost" disabled={i === 0} aria-label={L("Move up", "ऊपर")} onClick={() => { setGallery((arr) => { const a = [...arr]; [a[i - 1], a[i]] = [a[i]!, a[i - 1]!]; return a; }); setGalleryDirty(true); }}><ArrowUp /></Button>
                            <Button type="button" size="iconSm" variant="ghost" disabled={i === gallery.length - 1} aria-label={L("Move down", "नीचे")} onClick={() => { setGallery((arr) => { const a = [...arr]; [a[i + 1], a[i]] = [a[i]!, a[i + 1]!]; return a; }); setGalleryDirty(true); }}><ArrowDown /></Button>
                            <Button type="button" size="iconSm" variant="ghost" aria-label={L("Remove photo", "फ़ोटो हटाएँ")} onClick={() => { setGallery((arr) => arr.filter((_, j) => j !== i)); setGalleryDirty(true); }}><X /></Button>
                          </li>
                        ))}
                      </ol>
                    )}
                  </CardBody>
                </Card>
              )}

              {v.kind === "live" && (
                <Card>
                  <CardHeader title={L("Live updates", "लाइव अपडेट")} action={article && <Link href={`/live-blogs/${article.id}`} className="text-sm font-medium text-brand hover:underline">{L("Open live desk", "लाइव डेस्क खोलें")}</Link>} />
                  <CardBody>{article ? <LiveUpdatesPanel article={article} editable={editable} /> : <p className="text-sm text-muted">{L("Save the story once to start posting live updates.", "लाइव अपडेट के लिए पहले ख़बर एक बार सेव करें।")}</p>}</CardBody>
                </Card>
              )}

              <div>
                <p className="mb-1.5 text-sm font-medium" id="body-label">{L("Story", "ख़बर")}</p>
                <Controller control={control} name="bodyHtml" render={({ field }) => (
                  <RichEditor readOnly={!editable} label={L("Story body", "ख़बर का मुख्य भाग")} value={field.value ?? ""} onChange={field.onChange}
                    onImageRequest={(insert) => setPicker({ kind: "image", title: L("Insert image", "चित्र जोड़ें"), onPick: ([m]) => m && insert(mediaSrc(m.seed, 960), m.alt || m.name) })} />
                )} />
                <div className="mt-2 flex flex-wrap gap-2">
                  <Button type="button" size="sm" variant="outline" onClick={() => setPicker({ kind: "document", multiple: true, title: L("Attach documents", "दस्तावेज़ जोड़ें"), onPick: (ms) => attach(ms) })}><Paperclip aria-hidden />{L("Attach document", "दस्तावेज़ जोड़ें")}</Button>
                  <Button type="button" size="sm" variant="outline" onClick={() => setPicker({ kind: "audio", multiple: true, title: L("Attach audio", "ऑडियो जोड़ें"), onPick: (ms) => attach(ms) })}><Paperclip aria-hidden />{L("Attach audio", "ऑडियो जोड़ें")}</Button>
                </div>
              </div>
            </fieldset></TabsContent>

            <TabsContent value="seo"><fieldset disabled={!editable} className="min-w-0 space-y-5">
              <Field label={L("Summary / excerpt", "सारांश")} htmlFor="excerpt" error={errors.excerpt?.message} hint={L(`${v.excerpt?.length ?? 0}/300 · shown on cards and in shares`, `${v.excerpt?.length ?? 0}/300 · कार्ड व शेयर में दिखता है`)}>
                <Textarea id="excerpt" {...register("excerpt")} />
              </Field>
              <Field label={L("SEO title", "एसईओ शीर्षक")} htmlFor="seoTitle" error={errors.seoTitle?.message} hint={L(`${v.seoTitle?.length ?? 0}/70 · empty uses the headline`, `${v.seoTitle?.length ?? 0}/70 · खाली हो तो शीर्षक`)}>
                <div className="flex gap-2">
                  <Input id="seoTitle" aria-invalid={!!errors.seoTitle} {...register("seoTitle")} />
                  <Button type="button" variant="outline" onClick={() => setValue("seoTitle", (v.title ?? "").slice(0, 70), { shouldDirty: true, shouldValidate: true })}>{L("Use headline", "शीर्षक लें")}</Button>
                </div>
              </Field>
              <Field label={L("Meta description", "मेटा विवरण")} htmlFor="seoDescription" error={errors.seoDescription?.message} hint={L(`${v.seoDescription?.length ?? 0}/160`, `${v.seoDescription?.length ?? 0}/160`)}>
                <Textarea id="seoDescription" aria-invalid={!!errors.seoDescription} {...register("seoDescription")} />
              </Field>
              <Field label={L("Canonical URL", "कैनोनिकल URL")} htmlFor="canonicalUrl" hint={L("Only if this story first appeared elsewhere.", "केवल तब, जब ख़बर पहले कहीं और छपी हो।")}>
                <Input id="canonicalUrl" {...register("canonicalUrl")} placeholder="https://" />
              </Field>
              <div className="grid gap-4 xl:grid-cols-2">
                <div>
                  <p className="mb-2 text-sm font-medium">{L("Google preview", "Google पूर्वावलोकन")}</p>
                  <div className="rounded-lg border border-line bg-white p-4 text-left dark:bg-slate-900">
                    <p className="truncate text-xs text-slate-600 dark:text-slate-400">{domain} › {cat?.slug ?? "news"}</p>
                    <p className="line-clamp-1 text-lg text-[#1a0dab] dark:text-[#8ab4f8]">{seoTitle.slice(0, 70)}</p>
                    <p className="line-clamp-2 text-sm text-slate-700 dark:text-slate-300">{seoDesc.slice(0, 160) || L("Add a description so Google shows a useful snippet.", "विवरण जोड़ें ताकि Google उपयोगी अंश दिखाए।")}</p>
                  </div>
                </div>
                <div>
                  <p className="mb-2 text-sm font-medium">{L("WhatsApp / social card", "व्हाट्सऐप / सोशल कार्ड")}</p>
                  <div className="overflow-hidden rounded-lg border border-line bg-surface">
                    {v.imageSeed ? <img src={mediaSrc(v.imageSeed, 640)} alt="" width={640} height={336} className="aspect-[1.91/1] w-full object-cover" /> : <div className="flex aspect-[1.91/1] items-center justify-center bg-surface-2 text-xs text-muted">{L("Auto share image from headline", "शीर्षक से ऑटो शेयर इमेज")}</div>}
                    <div className="p-3">
                      <p className="text-xs uppercase text-muted">{domain}</p>
                      <p className="line-clamp-2 font-semibold">{seoTitle}</p>
                      <p className="line-clamp-1 text-sm text-muted">{seoDesc}</p>
                    </div>
                  </div>
                </div>
              </div>
            </fieldset></TabsContent>

            <TabsContent value="history">
              {article && <RevisionHistory article={article} current={{ title: v.title ?? "", bodyHtml: v.bodyHtml ?? "" }} editable={editable}
                onRestore={(r) => { setValue("title", r.title, { shouldDirty: true }); setValue("bodyHtml", r.bodyHtml, { shouldDirty: true }); setTab("content"); toast(L("Revision loaded into the editor", "संशोधन एडिटर में लोड हुआ"), { description: L("Save to keep it.", "रखने के लिए सेव करें।"), tone: "info" }); }} />}
            </TabsContent>
          </Tabs>
        </div>

        {/* Sidebar */}
        <div className="space-y-4">
          <Card>
            <CardHeader title={L("Publish", "प्रकाशन")} description={article?.publishedAt ? L(`Published ${dateFmt(article.publishedAt, true)}`, `${dateFmt(article.publishedAt, true)} को प्रकाशित`) : undefined} />
            <CardBody className="space-y-3">
              {(canPublish && editable) && (
                <Field label={L("Publish at (IST)", "प्रकाशन समय (IST)")} htmlFor="scheduledAt" error={errors.scheduledAt?.message} hint={L("Used by Schedule.", "शेड्यूल के लिए।")}>
                  <Controller control={control} name="scheduledAt" render={({ field }) => (
                    <Input id="scheduledAt" type="datetime-local" value={toLocalInput(field.value ?? null)} onChange={(e) => field.onChange(fromLocalInput(e.target.value))} />
                  )} />
                </Field>
              )}
              {status === "scheduled" && article?.scheduledAt && <p className="text-sm"><CalendarClock className="mr-1 inline size-4" aria-hidden />{L(`Goes live ${dateFmt(article.scheduledAt, true)}`, `${dateFmt(article.scheduledAt, true)} को प्रकाशित होगी`)}</p>}
              <div className="flex flex-col gap-2">
                {actions.map((a) => {
                  const M = actionMeta[a];
                  return <Button key={a} type="button" variant={M.variant} disabled={saving !== "idle"} onClick={() => runAction(a)}><M.icon />{L(M.en, M.hi)}</Button>;
                })}
                {!canPublish && <p className="text-xs text-muted">{L("Reporters submit stories; an editor approves and publishes them.", "संवाददाता ख़बर भेजते हैं; संपादक स्वीकृत कर प्रकाशित करते हैं।")}</p>}
                {id && can("articles.delete") && <Button type="button" variant="ghost" className="text-danger" onClick={() => setConfirmDelete(true)}><Trash2 aria-hidden />{L("Delete", "हटाएँ")}</Button>}
              </div>
            </CardBody>
          </Card>

          <fieldset disabled={!editable}>
            <Card>
              <CardHeader title={L("Details", "विवरण")} />
              <CardBody className="space-y-4">
                <Field label={L("Section", "सेक्शन")} htmlFor="categoryId" required error={errors.categoryId?.message}>
                  <Select id="categoryId" {...register("categoryId")}>{cats.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</Select>
                </Field>
                <Field label={L("Author", "लेखक")} htmlFor="authorId" required error={errors.authorId?.message} hint={!canPublish ? L("Reporters file under their own byline.", "संवाददाता अपने नाम से ख़बर भेजते हैं।") : undefined}>
                  <Select id="authorId" {...register("authorId")} disabled={!canPublish}>
                    <option value="">{L("Choose…", "चुनें…")}</option>
                    {authors.map((a) => <option key={a.id} value={a.id}>{a.name}{a.beat ? ` — ${a.beat}` : ""}</option>)}
                  </Select>
                </Field>
                <div>
                  <label htmlFor="tag-input" className="mb-1.5 block text-sm font-medium">{L("Tags", "टैग")}</label>
                  <ul className="mb-2 flex flex-wrap gap-1.5" aria-label={L("Selected tags", "चुने गए टैग")}>
                    {(v.tagIds ?? []).map((tid) => (
                      <li key={tid}><Badge className="py-1">{tenantTags.find((t) => t.id === tid)?.name ?? tid}
                        <button type="button" className="ml-0.5 rounded-full p-0.5 hover:bg-line" aria-label={L("Remove tag", "टैग हटाएँ")} onClick={() => setValue("tagIds", (v.tagIds ?? []).filter((x) => x !== tid), { shouldDirty: true })}><X className="size-3" aria-hidden /></button></Badge></li>
                    ))}
                  </ul>
                  <div className="flex gap-2">
                    <Input id="tag-input" list="tag-list" value={tagText} onChange={(e) => setTagText(e.target.value)} placeholder={L("Type and press Enter", "लिखें और Enter दबाएँ")}
                      onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); void addTag(); } }} />
                    <Button type="button" variant="outline" onClick={() => void addTag()} disabled={tagText.trim().length < 2}>{L("Add", "जोड़ें")}</Button>
                  </div>
                  <datalist id="tag-list">{tenantTags.map((t) => <option key={t.id} value={t.name} />)}</datalist>
                  <p className="mt-1 text-xs text-muted">{L("New tags are created automatically.", "नए टैग अपने आप बनते हैं।")}</p>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <label htmlFor="isBreaking" className="flex items-center gap-2 text-sm font-medium"><Zap className="size-4 text-brand" aria-hidden />{L("Breaking news", "ब्रेकिंग न्यूज़")}</label>
                  <Controller control={control} name="isBreaking" render={({ field }) => <Switch id="isBreaking" checked={!!field.value} onCheckedChange={field.onChange} label={L("Breaking news", "ब्रेकिंग न्यूज़")} disabled={!editable} />} />
                </div>
                <Field label={L("Language", "भाषा")} htmlFor="language">
                  <Select id="language" {...register("language")}><option value="hi-IN">हिन्दी</option><option value="en-IN">English</option></Select>
                </Field>
              </CardBody>
            </Card>
          </fieldset>

          <fieldset disabled={!editable}>
            <Card>
              <CardHeader title={L("Featured image", "मुख्य चित्र")} />
              <CardBody className="space-y-3">
                {v.imageSeed ? (
                  <div className="relative">
                    <img src={mediaSrc(v.imageSeed, 640)} alt={v.imageAlt ?? ""} width={640} height={360} className="aspect-video w-full rounded-lg object-cover" />
                    <Button type="button" size="iconSm" variant="outline" className="absolute right-2 top-2" aria-label={L("Remove image", "चित्र हटाएँ")} onClick={() => setValue("imageSeed", "", { shouldDirty: true })}><X /></Button>
                  </div>
                ) : <div className="flex aspect-video items-center justify-center rounded-lg border border-dashed border-line text-sm text-muted">{L("No image", "कोई चित्र नहीं")}</div>}
                <Button type="button" variant="outline" className="w-full" onClick={() => setPicker({ kind: "image", title: L("Choose featured image", "मुख्य चित्र चुनें"), onPick: ([m]) => { if (!m) return; setValue("imageSeed", m.seed, { shouldDirty: true }); if (!getValues("imageAlt")) setValue("imageAlt", m.alt, { shouldDirty: true }); } })}>
                  <ImagePlus aria-hidden />{L("Choose from library", "लाइब्रेरी से चुनें")}
                </Button>
                <Field label={L("Alt text", "ऑल्ट टेक्स्ट")} htmlFor="imageAlt" error={errors.imageAlt?.message} hint={v.imageSeed && !v.imageAlt ? L("Describe the photo for screen-reader users.", "स्क्रीन रीडर उपयोगकर्ताओं के लिए फ़ोटो का वर्णन लिखें।") : undefined}>
                  <Input id="imageAlt" {...register("imageAlt")} />
                </Field>
              </CardBody>
            </Card>
          </fieldset>
          {article && <p className="px-1 text-xs text-muted">{L(`Created ${dateFmt(article.createdAt, true)} · ${article.views.toLocaleString("en-IN")} views`, `${dateFmt(article.createdAt, true)} को बनी · ${article.views.toLocaleString("en-IN")} व्यू`)}</p>}
          <SimulatedNote />
        </div>
      </div>

      {picker && <MediaPicker open onOpenChange={(o) => !o && setPicker(null)} tenantId={tenant.id} kind={picker.kind} multiple={picker.multiple} title={picker.title} onPick={picker.onPick} />}
      <Dialog open={confirmDelete} onOpenChange={setConfirmDelete} title={L("Delete this story?", "यह ख़बर हटाएँ?")} size="sm"
        description={L("The story, its revisions and comments are removed. This cannot be undone. Archive it instead to keep a copy.", "ख़बर, इसके संशोधन और टिप्पणियाँ हट जाएँगी। यह वापस नहीं होगा। प्रति रखने के लिए संग्रहित करें।")}
        footer={<><Button type="button" variant="outline" onClick={() => setConfirmDelete(false)}>{L("Cancel", "रद्द करें")}</Button><Button type="button" variant="danger" onClick={doDelete}>{L("Delete permanently", "स्थायी रूप से हटाएँ")}</Button></>} />
    </form>
  );

  function attach(ms: MediaAsset[]) {
    // Attachments are appended to the body as download links, which is how the public article renders them.
    const links = ms.map((m) => `<p><a href="https://media.khabarcloud.site/${tenant!.slug}/${encodeURIComponent(m.name)}">${L("Attachment", "संलग्नक")}: ${m.name} (${bytes(m.bytes)})</a></p>`).join("");
    setValue("bodyHtml", (getValues("bodyHtml") ?? "") + links, { shouldDirty: true });
    toast(L(`${ms.length} attached at the end of the story`, `${ms.length} संलग्नक ख़बर के अंत में जुड़े`));
  }
}
