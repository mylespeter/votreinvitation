"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Avatar, type AvatarTone } from "./avatar";
import { IconButton } from "./button";
import { Icon } from "./icon";
import { cn } from "./lib/utils";

/*
  Fil de messages entre parents et école.
  Les messages viennent de votre API ; onSend reçoit le texte (et les fichiers)
  et vous ajoutez le message avec status "sending", puis "sent" / "read" / "failed".
*/

export interface ChatMessage {
  id: string;
  from: "me" | "them";
  /** Nom affiché au-dessus du 1er message d'une série (côté « them ») */
  author?: string;
  text: string;
  at: Date | string;
  status?: "sending" | "sent" | "read" | "failed";
  attachments?: Array<{ name: string; size?: string; href?: string }>;
}

const toD = (v: Date | string) => (v instanceof Date ? v : new Date(v));
const hm = (d: Date) => d.toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" });
const dayKey = (d: Date) => `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;

function dayLabel(d: Date, now: Date) {
  const diff = Math.round((new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime() - new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime()) / 864e5);
  if (diff === 0) return "Aujourd'hui";
  if (diff === 1) return "Hier";
  const s = d.toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" });
  return s.charAt(0).toUpperCase() + s.slice(1);
}

/** Heure courte pour une liste de conversations : « 09:12 », « Hier », « 3 nov. » */
export function shortWhen(at: Date | string, now = new Date()) {
  const d = toD(at);
  const l = dayLabel(d, now);
  if (l === "Aujourd'hui") return hm(d);
  if (l === "Hier") return "Hier";
  return d.toLocaleDateString("fr-FR", { day: "numeric", month: "short" });
}

export function MessageThread({
  title,
  subtitle,
  avatar,
  messages,
  onSend,
  onRetry,
  onBack,
  suggestions,
  allowFiles = true,
  placeholder = "Écrire un message…",
  now: nowProp,
  actions,
  className,
}: {
  title: React.ReactNode;
  subtitle?: React.ReactNode;
  avatar?: { name: string; tone?: AvatarTone; online?: boolean };
  messages: ChatMessage[];
  onSend: (text: string, files: File[]) => void;
  onRetry?: (m: ChatMessage) => void;
  /** Bouton retour (téléphone : revenir à la liste) */
  onBack?: () => void;
  /** Réponses rapides proposées au-dessus du champ */
  suggestions?: string[];
  allowFiles?: boolean;
  placeholder?: string;
  now?: Date;
  /** Boutons en haut à droite */
  actions?: React.ReactNode;
  className?: string;
}) {
  const [text, setText] = useState("");
  const [files, setFiles] = useState<File[]>([]);
  const [now, setNow] = useState<Date | null>(nowProp ?? null);
  const scroller = useRef<HTMLDivElement>(null);
  const area = useRef<HTMLTextAreaElement>(null);
  const fileInput = useRef<HTMLInputElement>(null);
  const nearBottom = useRef(true);

  useEffect(() => setNow(nowProp ?? new Date()), [nowProp]);

  // Reste en bas quand un message arrive (sauf si l'utilisateur lit plus haut)
  useLayoutEffect(() => {
    const el = scroller.current;
    if (el && nearBottom.current) el.scrollTop = el.scrollHeight;
  }, [messages.length]);

  // Hauteur automatique du champ
  useLayoutEffect(() => {
    const a = area.current;
    if (!a) return;
    a.style.height = "auto";
    a.style.height = `${Math.min(120, a.scrollHeight)}px`;
  }, [text]);

  const send = (t = text) => {
    const v = t.trim();
    if (!v && !files.length) return;
    nearBottom.current = true;
    onSend(v, files);
    setText("");
    setFiles([]);
    area.current?.focus();
  };

  const rows: React.ReactNode[] = [];
  let lastDay = "";
  messages.forEach((m, i) => {
    const d = toD(m.at);
    if (now && dayKey(d) !== lastDay) {
      lastDay = dayKey(d);
      rows.push(
        <li key={`d${lastDay}`} className="my-2 flex items-center gap-3 text-[11px] font-semibold text-muted">
          <i className="h-px flex-1 bg-line" />
          {dayLabel(d, now)}
          <i className="h-px flex-1 bg-line" />
        </li>,
      );
    }
    const prev = messages[i - 1];
    const next = messages[i + 1];
    const close = (a?: ChatMessage, b?: ChatMessage) => !!a && !!b && a.from === b.from && a.author === b.author && Math.abs(toD(a.at).getTime() - toD(b.at).getTime()) < 5 * 60e3 && dayKey(toD(a.at)) === dayKey(toD(b.at));
    const first = !close(prev, m);
    const last = !close(m, next);
    const me = m.from === "me";
    rows.push(
      <li key={m.id} className={cn("flex flex-col", me ? "items-end" : "items-start", first ? "mt-2" : "mt-0.5")}>
        {first && !me && m.author && <span className="mb-1 px-3 text-xs font-semibold text-ink-2">{m.author}</span>}
        <div
          className={cn(
            "max-w-[min(78%,520px)] whitespace-pre-wrap break-words px-3.5 py-2 text-sm leading-5",
            me ? "bg-accent text-on-accent" : "bg-soft text-ink",
            "rounded-2xl",
            me ? (first ? "" : "rounded-tr-md") + (last ? " rounded-br-md" : " rounded-br-md") : (first ? "" : "rounded-tl-md") + (last ? " rounded-bl-md" : " rounded-bl-md"),
            m.status === "failed" && "opacity-70",
          )}
        >
          {m.text}
          {m.attachments?.map((f) => (
            <a
              key={f.name}
              href={f.href ?? "#"}
              className={cn("mt-1.5 flex items-center gap-2 rounded-lg px-2.5 py-2 text-[13px] no-underline", me ? "bg-white/15 text-on-accent" : "bg-card text-ink shadow-[0_0_0_1px_var(--line)]")}
            >
              <Icon name="file" size={16} className="flex-none" />
              <span className="ui-trunc font-medium">{f.name}</span>
              {f.size && <span className="flex-none text-xs opacity-75">{f.size}</span>}
            </a>
          ))}
        </div>
        {last && (
          <span className={cn("mt-1 inline-flex items-center gap-1 px-1 text-[11px] text-muted", m.status === "failed" && "text-bad-ink")}>
            {hm(d)}
            {me && m.status === "sending" && <Icon name="clock" size={12} label="Envoi en cours" />}
            {me && m.status === "sent" && <Icon name="check" size={13} label="Envoyé" />}
            {me && m.status === "read" && <Icon name="check-double" size={14} label="Lu" className="text-accent-700" />}
            {me && m.status === "failed" && (
              <>
                · Non envoyé
                {onRetry && (
                  <button type="button" onClick={() => onRetry(m)} className="cursor-pointer border-0 bg-transparent p-0 text-[11px] font-semibold text-bad-ink underline">
                    Réessayer
                  </button>
                )}
              </>
            )}
          </span>
        )}
      </li>,
    );
  });

  return (
    <section className={cn("flex min-h-0 min-w-0 flex-col overflow-hidden rounded-lg border border-line bg-card", className)}>
      <header className="flex items-center gap-3 border-b border-line px-4 py-3 max-sm:px-3">
        {onBack && <IconButton icon="left" label="Retour aux conversations" onClick={onBack} />}
        {avatar && <Avatar name={avatar.name} tone={avatar.tone} online={avatar.online} />}
        <div className="min-w-0 flex-1">
          <h3 className="ui-trunc text-sm font-semibold">{title}</h3>
          {subtitle && <small className="ui-trunc text-xs text-muted">{subtitle}</small>}
        </div>
        {actions}
      </header>
      <div
        ref={scroller}
        role="log"
        aria-live="polite"
        aria-label="Messages"
        tabIndex={0}
        onScroll={(e) => {
          const el = e.currentTarget;
          nearBottom.current = el.scrollHeight - el.scrollTop - el.clientHeight < 80;
        }}
        className="min-h-0 flex-1 overflow-y-auto px-4 py-3 outline-none max-sm:px-3"
      >
        {messages.length ? (
          <ul className="m-0 flex list-none flex-col p-0">{rows}</ul>
        ) : (
          <div className="flex h-full min-h-[160px] flex-col items-center justify-center gap-2 text-center text-[13px] text-muted">
            <Icon name="message" size={22} />
            Aucun message pour l'instant.
          </div>
        )}
      </div>
      <footer className="flex flex-col gap-2 border-t border-line p-3">
        {suggestions && suggestions.length > 0 && !text && (
          <div className="flex gap-1.5 overflow-x-auto">
            {suggestions.map((s) => (
              <button key={s} type="button" onClick={() => send(s)} className="h-8 flex-none cursor-pointer rounded-full border border-line-strong bg-card px-3 text-[13px] text-ink-2 hover:bg-head">
                {s}
              </button>
            ))}
          </div>
        )}
        {files.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {files.map((f, i) => (
              <span key={i} className="inline-flex max-w-full items-center gap-1.5 rounded-md bg-soft py-1 pl-2 pr-1 text-xs">
                <Icon name="file" size={13} />
                <span className="ui-trunc max-w-[180px]">{f.name}</span>
                <button type="button" aria-label={`Retirer ${f.name}`} onClick={() => setFiles(files.filter((_, k) => k !== i))} className="inline-flex size-5 cursor-pointer items-center justify-center rounded border-0 bg-transparent p-0 text-muted hover:text-ink">
                  <Icon name="x" size={12} />
                </button>
              </span>
            ))}
          </div>
        )}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            send();
          }}
          className="flex items-end gap-2"
        >
          {allowFiles && (
            <>
              <input ref={fileInput} type="file" multiple hidden onChange={(e) => setFiles([...files, ...Array.from(e.target.files ?? [])])} />
              <IconButton icon="paperclip" label="Joindre un fichier" onClick={() => fileInput.current?.click()} className="mb-0.5" />
            </>
          )}
          <textarea
            ref={area}
            rows={1}
            value={text}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
                e.preventDefault();
                send();
              }
            }}
            placeholder={placeholder}
            aria-label="Message"
            className="max-h-[120px] min-h-10 min-w-0 flex-1 resize-none rounded-[20px] border border-line-strong bg-card px-4 py-[9px] text-sm leading-5 text-ink outline-none placeholder:text-faint focus:border-accent focus:shadow-[0_0_0_3px_var(--accent-200)]"
          />
          <button
            type="submit"
            aria-label="Envoyer"
            disabled={!text.trim() && !files.length}
            className="inline-flex size-10 flex-none cursor-pointer items-center justify-center rounded-full border-0 bg-accent text-on-accent hover:bg-accent-600 disabled:cursor-not-allowed disabled:bg-line disabled:text-muted"
          >
            <Icon name="send" size={18} />
          </button>
        </form>
        <small className="px-1 text-[11px] text-muted max-sm:hidden">Entrée pour envoyer · Maj + Entrée pour aller à la ligne</small>
      </footer>
    </section>
  );
}

/* ----------------------------- Liste des conversations ----------------------------- */

export interface Conversation {
  id: string;
  name: string;
  /** « Parent de Amani · 8e EB A » */
  sub?: string;
  last: string;
  at: Date | string;
  unread?: number;
  tone?: AvatarTone;
  online?: boolean;
}

export function ConversationList({
  items,
  value,
  onSelect,
  now,
  className,
}: {
  items: Conversation[];
  value?: string;
  onSelect: (id: string) => void;
  now?: Date;
  className?: string;
}) {
  const [n, setN] = useState<Date | null>(now ?? null);
  useEffect(() => setN(now ?? new Date()), [now]);
  return (
    <ul className={cn("m-0 flex list-none flex-col p-0", className)}>
      {items.map((c) => (
        <li key={c.id}>
          <button
            type="button"
            aria-current={value === c.id ? "true" : undefined}
            onClick={() => onSelect(c.id)}
            className="flex w-full cursor-pointer items-center gap-3 rounded-md border-0 bg-transparent px-2.5 py-2.5 text-left text-ink hover:bg-head aria-[current]:bg-accent-50"
          >
            <Avatar name={c.name} tone={c.tone} online={c.online} />
            <span className="min-w-0 flex-1">
              <span className="flex items-baseline gap-2">
                <b className={cn("ui-trunc flex-1 text-sm", c.unread ? "font-semibold" : "font-medium")}>{c.name}</b>
                <small className={cn("flex-none text-[11px]", c.unread ? "font-semibold text-accent-700" : "text-muted")}>{n ? shortWhen(c.at, n) : ""}</small>
              </span>
              {c.sub && <small className="ui-trunc text-xs text-muted">{c.sub}</small>}
              <span className="flex items-center gap-2">
                <span className={cn("ui-trunc flex-1 text-[13px]", c.unread ? "font-medium text-ink" : "text-muted")}>{c.last}</span>
                {!!c.unread && (
                  <span className="inline-flex h-5 min-w-5 flex-none items-center justify-center rounded-full bg-accent px-1.5 text-[11px] font-semibold text-on-accent" aria-label={`${c.unread} non lu${c.unread > 1 ? "s" : ""}`}>
                    {c.unread}
                  </span>
                )}
              </span>
            </span>
          </button>
        </li>
      ))}
    </ul>
  );
}
