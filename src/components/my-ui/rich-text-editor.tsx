"use client";

import { useCallback, useEffect, useId, useRef, useState } from "react";
import { Button } from "./button";
import { useField } from "./field";
import { cn, safeId } from "./lib/utils";

/*
  Éditeur de texte riche léger (annonces, messages aux parents).
  Gras, italique, souligné, titre, listes, citation, lien, effacer la mise en forme.
  Raccourcis : Ctrl/⌘ + B, I, U, K (lien), Z (annuler).
  Le collage se fait en texte simple (pas de styles Word ou de scripts collés).

  SÉCURITÉ : avant d'enregistrer ou d'afficher le HTML, passez-le dans sanitizeHtml()
  (côté serveur aussi, avec une vraie bibliothèque comme DOMPurify ou sanitize-html).
*/

const ALLOWED = new Set(["P", "BR", "B", "STRONG", "I", "EM", "U", "S", "H3", "UL", "OL", "LI", "BLOCKQUOTE", "A"]);

/** Garde seulement les balises de l'éditeur, retire attributs et liens dangereux. */
export function sanitizeHtml(html: string): string {
  if (typeof window === "undefined") return "";
  const doc = new DOMParser().parseFromString(`<div>${html}</div>`, "text/html");
  const walk = (el: Element) => {
    for (const child of Array.from(el.children)) {
      walk(child);
      if (!ALLOWED.has(child.tagName)) {
        if (["SCRIPT", "STYLE", "IFRAME", "OBJECT", "EMBED"].includes(child.tagName)) child.remove();
        else child.replaceWith(...Array.from(child.childNodes));
        continue;
      }
      const href = child.tagName === "A" ? child.getAttribute("href") ?? "" : "";
      for (const a of Array.from(child.attributes)) child.removeAttribute(a.name);
      if (child.tagName === "A") {
        if (/^(https?:|mailto:|tel:)/i.test(href.trim())) {
          child.setAttribute("href", href.trim());
          child.setAttribute("target", "_blank");
          child.setAttribute("rel", "noopener noreferrer");
        } else child.replaceWith(...Array.from(child.childNodes));
      }
    }
  };
  const root = doc.body.firstElementChild!;
  walk(root);
  return root.innerHTML;
}

/** Texte brut (pour un SMS, un aperçu, un compteur). */
export function htmlToText(html: string): string {
  if (typeof window === "undefined") return "";
  const d = document.createElement("div");
  d.innerHTML = sanitizeHtml(html);
  d.querySelectorAll("br").forEach((br) => br.replaceWith("\n"));
  d.querySelectorAll("p, h3, li, blockquote").forEach((el) => el.append("\n"));
  d.querySelectorAll("li").forEach((li) => li.prepend("• "));
  return (d.textContent || "").replace(/[ \t]+\n/g, "\n").replace(/\n{2,}/g, "\n").trim();
}

type Cmd = "bold" | "italic" | "underline" | "strikeThrough" | "insertUnorderedList" | "insertOrderedList";

/** Styles du contenu (éditeur et affichage du HTML enregistré). */
export const proseClass =
  "text-sm leading-[22px] text-ink [&_p]:my-1.5 [&_h3]:mb-1 [&_h3]:mt-3 [&_h3]:text-base [&_h3]:font-semibold first:[&_h3]:mt-0 " +
  "[&_ul]:my-1.5 [&_ul]:list-disc [&_ul]:pl-5 [&_ol]:my-1.5 [&_ol]:list-decimal [&_ol]:pl-5 [&_li]:my-0.5 " +
  "[&_blockquote]:my-2 [&_blockquote]:border-l-[3px] [&_blockquote]:border-accent-300 [&_blockquote]:pl-3 [&_blockquote]:text-ink-2 " +
  "[&_a]:font-medium [&_a]:text-accent-700 [&_a]:underline [&_a]:underline-offset-2 [&_b]:font-semibold [&_strong]:font-semibold";

function ToolBtn({ label, keys, active, onClick, children }: { label: string; keys?: string; active?: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      aria-label={label}
      aria-pressed={active}
      data-tip={keys ? `${label} (${keys})` : label}
      onMouseDown={(e) => e.preventDefault()} // garde la sélection dans l'éditeur
      onClick={onClick}
      className="inline-flex h-8 min-w-8 cursor-pointer items-center justify-center rounded-md border-0 bg-transparent px-1.5 text-[13px] font-semibold text-ink-2 hover:bg-soft hover:text-ink aria-pressed:bg-accent-100 aria-pressed:text-accent-700"
    >
      {children}
    </button>
  );
}

const Svg = ({ d }: { d: string }) => (
  <svg viewBox="0 0 24 24" width={16} height={16} fill="none" stroke="currentColor" strokeWidth={1.9} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d={d} />
  </svg>
);

export function RichTextEditor({
  value,
  defaultValue = "",
  onChange,
  placeholder = "Écrivez votre message…",
  minHeight = 160,
  maxLength,
  id,
  className,
}: {
  /** HTML. Contrôlé : ne le changez que pour remplacer tout le contenu. */
  value?: string;
  defaultValue?: string;
  onChange?: (html: string) => void;
  placeholder?: string;
  minHeight?: number;
  /** Nombre de caractères conseillé (affiché, non bloquant) */
  maxLength?: number;
  id?: string;
  className?: string;
}) {
  const field = useField();
  const edId = id ?? field?.id ?? `rte${safeId(useId())}`;
  const ed = useRef<HTMLDivElement>(null);
  const savedRange = useRef<Range | null>(null);
  const [active, setActive] = useState<Record<string, boolean>>({});
  const [empty, setEmpty] = useState(true);
  const [count, setCount] = useState(0);
  const [linkOpen, setLinkOpen] = useState(false);
  const [link, setLink] = useState("https://");

  // Contenu initial, puis seulement quand `value` change de l'extérieur
  useEffect(() => {
    const el = ed.current;
    if (!el) return;
    const html = sanitizeHtml(value ?? defaultValue);
    if (el.innerHTML !== html && document.activeElement !== el) el.innerHTML = html;
    refresh();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);

  const refresh = useCallback(() => {
    const el = ed.current;
    if (!el) return;
    const text = el.innerText.replace(/\n/g, "").trim();
    setEmpty(!text && !el.querySelector("li"));
    setCount(text.length);
    try {
      setActive({
        bold: document.queryCommandState("bold"),
        italic: document.queryCommandState("italic"),
        underline: document.queryCommandState("underline"),
        insertUnorderedList: document.queryCommandState("insertUnorderedList"),
        insertOrderedList: document.queryCommandState("insertOrderedList"),
        h3: /h3/i.test(String(document.queryCommandValue("formatBlock"))),
        quote: /blockquote/i.test(String(document.queryCommandValue("formatBlock"))),
      });
    } catch {
      /* navigateur sans queryCommandState */
    }
  }, []);

  useEffect(() => {
    const onSel = () => {
      if (ed.current && ed.current.contains(document.getSelection()?.anchorNode ?? null)) refresh();
    };
    document.addEventListener("selectionchange", onSel);
    return () => document.removeEventListener("selectionchange", onSel);
  }, [refresh]);

  const emit = () => {
    refresh();
    onChange?.(sanitizeHtml(ed.current?.innerHTML ?? ""));
  };
  const exec = (cmd: string, arg?: string) => {
    ed.current?.focus();
    document.execCommand(cmd, false, arg);
    emit();
  };
  const block = (tag: "h3" | "blockquote") => {
    const cur = String(document.queryCommandValue("formatBlock")).toLowerCase();
    exec("formatBlock", cur === tag ? "p" : tag);
  };

  const openLink = () => {
    const sel = document.getSelection();
    if (sel && sel.rangeCount && ed.current?.contains(sel.anchorNode)) savedRange.current = sel.getRangeAt(0).cloneRange();
    const a = (sel?.anchorNode?.parentElement as HTMLElement | null)?.closest?.("a");
    setLink(a?.getAttribute("href") ?? "https://");
    setLinkOpen(true);
  };
  const applyLink = (remove = false) => {
    const sel = document.getSelection();
    ed.current?.focus();
    if (savedRange.current && sel) {
      sel.removeAllRanges();
      sel.addRange(savedRange.current);
    }
    if (remove) exec("unlink");
    else if (/^(https?:\/\/.+|mailto:.+|tel:.+)$/i.test(link.trim())) {
      if (sel && sel.isCollapsed) exec("insertHTML", `<a href="${link.trim().replace(/"/g, "&quot;")}">${link.trim().replace(/[<>&]/g, "")}</a>`);
      else exec("createLink", link.trim());
    }
    setLinkOpen(false);
  };

  const tools: Array<[Cmd, string, string, React.ReactNode]> = [
    ["bold", "Gras", "Ctrl B", <b key="b" className="font-bold">B</b>],
    ["italic", "Italique", "Ctrl I", <i key="i" className="font-serif">I</i>],
    ["underline", "Souligné", "Ctrl U", <u key="u">S</u>],
  ];

  return (
    <div
      className={cn(
        "overflow-hidden rounded-md border border-line-strong bg-card font-normal transition-[border-color,box-shadow]",
        "focus-within:border-accent focus-within:shadow-[0_0_0_3px_var(--accent-200)]",
        field?.invalid && "border-danger",
        className,
      )}
    >
      <div role="toolbar" aria-label="Mise en forme" aria-controls={edId} className="flex flex-wrap items-center gap-0.5 border-b border-line bg-head px-1.5 py-1">
        {tools.map(([cmd, label, keys, icon]) => (
          <ToolBtn key={cmd} label={label} keys={keys} active={active[cmd]} onClick={() => exec(cmd)}>
            {icon}
          </ToolBtn>
        ))}
        <span className="mx-1 h-5 w-px bg-line" aria-hidden="true" />
        <ToolBtn label="Titre" active={active.h3} onClick={() => block("h3")}>
          T
        </ToolBtn>
        <ToolBtn label="Liste à puces" active={active.insertUnorderedList} onClick={() => exec("insertUnorderedList")}>
          <Svg d="M9 6h11M9 12h11M9 18h11M4.5 6h.01M4.5 12h.01M4.5 18h.01" />
        </ToolBtn>
        <ToolBtn label="Liste numérotée" active={active.insertOrderedList} onClick={() => exec("insertOrderedList")}>
          <Svg d="M10 6h10M10 12h10M10 18h10M4 4.5h1.5V9M4 9h3M4 14.5c.5-.7 2.8-.9 2.8.6 0 1.2-2.8 2-2.8 3.4h3" />
        </ToolBtn>
        <ToolBtn label="Citation" active={active.quote} onClick={() => block("blockquote")}>
          <Svg d="M7 7h4v4c0 3-1.5 5-4 6M15 7h4v4c0 3-1.5 5-4 6" />
        </ToolBtn>
        <ToolBtn label="Lien" keys="Ctrl K" active={linkOpen} onClick={openLink}>
          <Svg d="M10 14a4 4 0 005.7 0l3-3a4 4 0 00-5.7-5.7l-1 1M14 10a4 4 0 00-5.7 0l-3 3a4 4 0 005.7 5.7l1-1" />
        </ToolBtn>
        <span className="mx-1 h-5 w-px bg-line" aria-hidden="true" />
        <ToolBtn label="Effacer la mise en forme" onClick={() => (exec("removeFormat"), exec("formatBlock", "p"))}>
          <Svg d="M4 7V5h12v2M10 5l-3 14M6 19h4M15 14l5 5M20 14l-5 5" />
        </ToolBtn>
        <ToolBtn label="Annuler" keys="Ctrl Z" onClick={() => exec("undo")}>
          <Svg d="M9 14L4 9l5-5M4 9h10a6 6 0 010 12h-3" />
        </ToolBtn>
      </div>

      {linkOpen && (
        <div className="flex flex-wrap items-center gap-2 border-b border-line bg-accent-50 px-2.5 py-2">
          <label htmlFor={`${edId}-link`} className="text-xs font-semibold text-ink-2">
            Lien
          </label>
          <input
            id={`${edId}-link`}
            autoFocus
            value={link}
            onChange={(e) => setLink(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                applyLink();
              } else if (e.key === "Escape") {
                e.preventDefault();
                e.stopPropagation();
                setLinkOpen(false);
                ed.current?.focus();
              }
            }}
            placeholder="https://… ou tel:+243…"
            className="h-8 min-w-0 flex-1 rounded-md border border-line-strong bg-card px-2.5 text-[13px] text-ink outline-none focus:border-accent"
          />
          <Button size="sm" onClick={() => applyLink()}>
            Appliquer
          </Button>
          <Button size="sm" variant="ghost" onClick={() => applyLink(true)}>
            Retirer
          </Button>
        </div>
      )}

      <div className="relative">
        {empty && <span className="pointer-events-none absolute left-3.5 top-3 text-sm text-faint">{placeholder}</span>}
        <div
          ref={ed}
          id={edId}
          role="textbox"
          aria-multiline="true"
          aria-labelledby={field && !id ? `${edId}-label` : undefined}
          aria-describedby={field?.describedBy}
          contentEditable
          suppressContentEditableWarning
          spellCheck
          lang="fr"
          onInput={emit}
          onKeyDown={(e) => {
            if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
              e.preventDefault();
              openLink();
            }
          }}
          onPaste={(e) => {
            e.preventDefault();
            const text = e.clipboardData.getData("text/plain");
            document.execCommand("insertText", false, text);
          }}
          onFocus={() => {
            try {
              document.execCommand("defaultParagraphSeparator", false, "p");
            } catch {
              /* rien */
            }
          }}
          style={{ minHeight }}
          className={cn("max-h-[420px] overflow-y-auto px-3.5 py-2.5 outline-none", proseClass)}
        />
      </div>
      {maxLength && (
        <div className={cn("border-t border-line-soft px-3.5 py-1.5 text-right text-xs tabular-nums", count > maxLength ? "font-semibold text-bad-ink" : "text-muted")}>
          {count} / {maxLength}
        </div>
      )}
    </div>
  );
}

/** Affiche du HTML enregistré, nettoyé, avec les mêmes styles que l'éditeur. */
export function RichTextView({ html, className }: { html: string; className?: string }) {
  const [safe, setSafe] = useState("");
  useEffect(() => setSafe(sanitizeHtml(html)), [html]);
  return <div className={cn(proseClass, className)} dangerouslySetInnerHTML={{ __html: safe }} />;
}
