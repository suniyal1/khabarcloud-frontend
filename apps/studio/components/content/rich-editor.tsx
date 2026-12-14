"use client";

import * as React from "react";
import { useEditor, EditorContent, useEditorState, type Editor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Image from "@tiptap/extension-image";
import TextAlign from "@tiptap/extension-text-align";
import { CharacterCount, Placeholder } from "@tiptap/extensions";
import {
  Bold, Italic, Underline, Heading2, Heading3, List, ListOrdered, Quote, Link2, ImagePlus, AlignLeft, AlignCenter, AlignRight, Undo2, Redo2, Pilcrow,
} from "lucide-react";
import { Button, Dialog, Field, Input, cn } from "@khabarcloud/ui";
import { useL } from "@/lib/i18n";

export interface RichEditorProps {
  value: string;
  onChange?: (html: string) => void;
  /** Called when the image button is pressed; call `insert` with the chosen image. */
  onImageRequest?: (insert: (src: string, alt: string) => void) => void;
  placeholder?: string;
  label: string;
  className?: string;
  minHeight?: number;
  readOnly?: boolean;
}

function ToolButton({ label, active, onClick, disabled, children }: { label: string; active?: boolean; onClick: () => void; disabled?: boolean; children: React.ReactNode }) {
  return (
    <button type="button" onClick={onClick} disabled={disabled} aria-label={label} aria-pressed={active} title={label}
      className={cn("flex size-9 items-center justify-center rounded-md text-fg/80 hover:bg-surface-2 hover:text-fg disabled:opacity-40 [&_svg]:size-4",
        active && "bg-brand-50 text-brand-600 dark:bg-rose-950 dark:text-rose-300")}>
      {children}
    </button>
  );
}

function Toolbar({ editor, onImage, onLink }: { editor: Editor; onImage?: () => void; onLink: () => void }) {
  const L = useL();
  const s = useEditorState({
    editor,
    selector: ({ editor: e }) => ({
      bold: e.isActive("bold"), italic: e.isActive("italic"), underline: e.isActive("underline"),
      h2: e.isActive("heading", { level: 2 }), h3: e.isActive("heading", { level: 3 }), p: e.isActive("paragraph"),
      ul: e.isActive("bulletList"), ol: e.isActive("orderedList"), quote: e.isActive("blockquote"), link: e.isActive("link"),
      left: e.isActive({ textAlign: "left" }), center: e.isActive({ textAlign: "center" }), right: e.isActive({ textAlign: "right" }),
      undo: e.can().undo(), redo: e.can().redo(),
    }),
  });
  const c = () => editor.chain().focus();
  const sep = <span className="mx-1 h-6 w-px bg-line" aria-hidden />;
  return (
    <div role="toolbar" aria-label={L("Formatting", "फ़ॉर्मैटिंग")} className="flex flex-wrap items-center gap-0.5 border-b border-line bg-surface-2/50 p-1">
      <ToolButton label={L("Paragraph", "अनुच्छेद")} active={s.p} onClick={() => c().setParagraph().run()}><Pilcrow /></ToolButton>
      <ToolButton label={L("Heading 2", "शीर्षक 2")} active={s.h2} onClick={() => c().toggleHeading({ level: 2 }).run()}><Heading2 /></ToolButton>
      <ToolButton label={L("Heading 3", "शीर्षक 3")} active={s.h3} onClick={() => c().toggleHeading({ level: 3 }).run()}><Heading3 /></ToolButton>
      {sep}
      <ToolButton label={L("Bold", "बोल्ड")} active={s.bold} onClick={() => c().toggleBold().run()}><Bold /></ToolButton>
      <ToolButton label={L("Italic", "इटैलिक")} active={s.italic} onClick={() => c().toggleItalic().run()}><Italic /></ToolButton>
      <ToolButton label={L("Underline", "अंडरलाइन")} active={s.underline} onClick={() => c().toggleUnderline().run()}><Underline /></ToolButton>
      {sep}
      <ToolButton label={L("Bulleted list", "बुलेट सूची")} active={s.ul} onClick={() => c().toggleBulletList().run()}><List /></ToolButton>
      <ToolButton label={L("Numbered list", "क्रमांकित सूची")} active={s.ol} onClick={() => c().toggleOrderedList().run()}><ListOrdered /></ToolButton>
      <ToolButton label={L("Quote", "उद्धरण")} active={s.quote} onClick={() => c().toggleBlockquote().run()}><Quote /></ToolButton>
      {sep}
      <ToolButton label={L("Link", "लिंक")} active={s.link} onClick={onLink}><Link2 /></ToolButton>
      {onImage && <ToolButton label={L("Insert image", "चित्र जोड़ें")} onClick={onImage}><ImagePlus /></ToolButton>}
      {sep}
      <ToolButton label={L("Align left", "बाएँ")} active={s.left} onClick={() => c().setTextAlign("left").run()}><AlignLeft /></ToolButton>
      <ToolButton label={L("Align centre", "बीच में")} active={s.center} onClick={() => c().setTextAlign("center").run()}><AlignCenter /></ToolButton>
      <ToolButton label={L("Align right", "दाएँ")} active={s.right} onClick={() => c().setTextAlign("right").run()}><AlignRight /></ToolButton>
      {sep}
      <ToolButton label={L("Undo", "पूर्ववत")} disabled={!s.undo} onClick={() => c().undo().run()}><Undo2 /></ToolButton>
      <ToolButton label={L("Redo", "फिर से करें")} disabled={!s.redo} onClick={() => c().redo().run()}><Redo2 /></ToolButton>
    </div>
  );
}

/** Tiptap article body editor with toolbar and word/character count. */
export function RichEditor({ value, onChange, onImageRequest, placeholder, label, className, minHeight = 320, readOnly }: RichEditorProps) {
  const L = useL();
  const [linkOpen, setLinkOpen] = React.useState(false);
  const [href, setHref] = React.useState("");
  const editor = useEditor({
    immediatelyRender: false,
    extensions: [
      StarterKit.configure({ heading: { levels: [2, 3] }, link: { openOnClick: false, autolink: true, protocols: ["http", "https", "mailto"] } }),
      Image.configure({ HTMLAttributes: { loading: "lazy" } }),
      TextAlign.configure({ types: ["heading", "paragraph"] }),
      CharacterCount,
      Placeholder.configure({ placeholder: placeholder ?? L("Write the story…", "ख़बर लिखें…") }),
    ],
    content: value,
    editable: !readOnly,
    editorProps: { attributes: { class: "kc-prose focus:outline-none px-4 py-3", "aria-label": label, role: "textbox", "aria-multiline": "true" } },
    onUpdate: ({ editor: e }) => onChange?.(e.getHTML()),
  });

  // Keep external resets (e.g. restoring a revision) in sync without fighting the cursor while typing.
  React.useEffect(() => {
    if (editor && value !== editor.getHTML()) editor.commands.setContent(value, { emitUpdate: false });
  }, [value, editor]);

  React.useEffect(() => { editor?.setEditable(!readOnly); }, [editor, readOnly]);

  const counts = useEditorState({ editor, selector: ({ editor: e }) => ({ words: e?.storage.characterCount.words() ?? 0, chars: e?.storage.characterCount.characters() ?? 0 }) });

  const openLink = () => {
    setHref(editor?.getAttributes("link").href ?? "");
    setLinkOpen(true);
  };
  const applyLink = () => {
    if (!editor) return;
    const url = href.trim();
    if (!url) editor.chain().focus().extendMarkRange("link").unsetLink().run();
    else if (/^(https?:\/\/|mailto:|\/)/.test(url)) editor.chain().focus().extendMarkRange("link").setLink({ href: url }).run();
    setLinkOpen(false);
  };
  const linkValid = !href.trim() || /^(https?:\/\/|mailto:|\/)/.test(href.trim());

  return (
    <div className={cn("overflow-hidden rounded-lg border border-line bg-surface focus-within:border-brand focus-within:ring-2 focus-within:ring-brand/20", className)}>
      {editor && !readOnly ? (
        <Toolbar editor={editor} onLink={openLink} onImage={onImageRequest ? () => onImageRequest((src, alt) => editor.chain().focus().setImage({ src, alt }).run()) : undefined} />
      ) : !readOnly ? (
        <div className="h-11 border-b border-line bg-surface-2/50" aria-hidden />
      ) : null}
      <div style={{ minHeight }} className="[&_.ProseMirror]:min-h-[inherit] [&_p.is-editor-empty:first-child::before]:pointer-events-none [&_p.is-editor-empty:first-child::before]:float-left [&_p.is-editor-empty:first-child::before]:h-0 [&_p.is-editor-empty:first-child::before]:text-muted [&_p.is-editor-empty:first-child::before]:content-[attr(data-placeholder)]">
        <EditorContent editor={editor} style={{ minHeight }} />
      </div>
      <div className="flex justify-end gap-3 border-t border-line px-3 py-1.5 text-xs text-muted" aria-live="polite">
        <span>{L(`${counts?.words ?? 0} words`, `${counts?.words ?? 0} शब्द`)}</span>
        <span>{L(`${counts?.chars ?? 0} characters`, `${counts?.chars ?? 0} अक्षर`)}</span>
      </div>
      <Dialog open={linkOpen} onOpenChange={setLinkOpen} title={L("Insert link", "लिंक जोड़ें")} size="sm"
        footer={<><Button variant="outline" onClick={() => setLinkOpen(false)}>{L("Cancel", "रद्द करें")}</Button><Button onClick={applyLink} disabled={!linkValid}>{L("Apply", "लागू करें")}</Button></>}>
        <Field label="URL" htmlFor="kc-link-url" hint={L("Leave empty to remove the link.", "लिंक हटाने के लिए खाली छोड़ें।")} error={linkValid ? undefined : L("Use an https://, mailto: or /path link", "https://, mailto: या /path लिंक दें")}>
          <Input id="kc-link-url" value={href} onChange={(e) => setHref(e.target.value)} placeholder="https://" onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); if (linkValid) applyLink(); } }} />
        </Field>
      </Dialog>
    </div>
  );
}
