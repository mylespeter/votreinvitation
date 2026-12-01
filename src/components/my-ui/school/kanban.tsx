"use client";

import { useEffect, useRef, useState } from "react";
import { Avatar, type AvatarTone } from "../avatar";
import { Badge, Count, type Tone } from "../badge";
import { Icon } from "../icon";
import { DragGhost, dropSide, useDragDrop } from "../lib/drag";
import { cn } from "../lib/utils";

/*
  Tableau par étapes (inscriptions, dossiers, demandes…) avec glisser-déposer.
  - Souris : glisser une carte. Doigt : appui long puis glisser.
  - Clavier : Espace pour saisir la carte, flèches pour la déplacer,
    Espace pour la poser, Échap pour annuler. Entrée ouvre la carte.
  Sans `onMove`, le tableau reste figé (simple affichage).

  const [cols, setCols] = useState(colonnes);
  <Kanban columns={cols} onMove={(id, col, i) => setCols((c) => moveCard(c, id, col, i))} />
*/

export interface KanbanCard {
  id: string;
  title: string;
  sub?: string;
  tag?: { tone: Tone; label: string };
  meta?: string;
  person?: { name: string; tone?: AvatarTone };
}
export interface KanbanColumn<C extends KanbanCard = KanbanCard> {
  id: string;
  title: string;
  /** Couleur du point : "var(--ok)"… */
  dot: string;
  cards: C[];
  /** Nombre maximum de cartes (affiché « 3 / 4 ») */
  limit?: number;
}

/** Déplace une carte et renvoie de nouvelles colonnes (à mettre dans votre état). */
export function moveCard<C extends KanbanCard>(columns: KanbanColumn<C>[], cardId: string, toColumn: string, toIndex: number): KanbanColumn<C>[] {
  let card: C | undefined;
  let fromCol = "";
  let fromIndex = -1;
  for (const c of columns) {
    const i = c.cards.findIndex((k) => k.id === cardId);
    if (i >= 0) {
      card = c.cards[i];
      fromCol = c.id;
      fromIndex = i;
    }
  }
  if (!card) return columns;
  let idx = toIndex;
  if (fromCol === toColumn && fromIndex < toIndex) idx -= 1;
  return columns.map((c) => {
    let cards = c.id === fromCol ? c.cards.filter((k) => k.id !== cardId) : c.cards;
    if (c.id === toColumn) {
      cards = [...cards];
      cards.splice(Math.max(0, Math.min(idx, cards.length)), 0, card as C);
    }
    return cards === c.cards ? c : { ...c, cards };
  });
}

type Pos = { col: string; index: number };

export function Kanban<C extends KanbanCard>({
  columns,
  onMove,
  canMove,
  onCardClick,
  renderCard,
  className,
}: {
  columns: KanbanColumn<C>[];
  /** Appelé au dépôt : mettez à jour vos colonnes (moveCard) et votre API. */
  onMove?: (cardId: string, toColumn: string, toIndex: number) => void;
  /** Refuser un déplacement : renvoyez un message (« Dossier incomplet »). */
  canMove?: (card: C, from: string, to: string) => true | string;
  onCardClick?: (card: C) => void;
  /** Contenu de carte personnalisé */
  renderCard?: (card: C) => React.ReactNode;
  className?: string;
}) {
  const movable = !!onMove;
  const [notice, setNotice] = useState("");
  const [refused, setRefused] = useState("");
  const [grab, setGrab] = useState<{ id: string; origin: Pos } | null>(null);
  const live = useRef<HTMLDivElement>(null);
  const board = useRef<HTMLDivElement>(null);

  const find = (id: string) => {
    for (const c of columns) {
      const i = c.cards.findIndex((k) => k.id === id);
      if (i >= 0) return { col: c, index: i, card: c.cards[i] };
    }
    return null;
  };
  const colTitle = (id: string) => columns.find((c) => c.id === id)?.title ?? id;

  const tryMove = (id: string, to: string, index: number) => {
    const f = find(id);
    if (!f || !onMove) return false;
    if (f.col.id !== to && canMove) {
      const r = canMove(f.card, f.col.id, to);
      if (r !== true) {
        setRefused(r);
        setNotice(`Déplacement refusé : ${r}`);
        return false;
      }
    }
    onMove(id, to, index);
    return true;
  };

  // Un clic ailleurs repose la carte saisie au clavier
  useEffect(() => {
    if (!grab) return;
    const off = () => setGrab(null);
    window.addEventListener("pointerdown", off);
    return () => window.removeEventListener("pointerdown", off);
  }, [grab]);

  useEffect(() => {
    if (!refused) return;
    const t = window.setTimeout(() => setRefused(""), 3500);
    return () => window.clearTimeout(t);
  }, [refused]);

  const { drag, start } = useDragDrop<C>({
    onDrop: (card, target, el, p) => {
      const [kind, col, idx] = target.split(":");
      const index = kind === "card" ? Number(idx) + (dropSide(el, p.y) === "after" ? 1 : 0) : (columns.find((c) => c.id === col)?.cards.length ?? 0);
      if (tryMove(card.id, col, index)) setNotice(`${card.title} déplacé dans « ${colTitle(col)} ».`);
    },
  });

  // Indicateur d'insertion pendant le glisser
  let hint: Pos | null = null;
  if (drag?.over && drag.overEl) {
    const [kind, col, idx] = drag.over.split(":");
    hint = kind === "card" ? { col, index: Number(idx) + (dropSide(drag.overEl, drag.y) === "after" ? 1 : 0) } : { col, index: columns.find((c) => c.id === col)?.cards.length ?? 0 };
  }

  const focusCard = (id: string) => requestAnimationFrame(() => board.current?.querySelector<HTMLElement>(`[data-card="${id}"]`)?.focus());

  // Espace / Entrée déclenchent aussi un clic natif : on l'ignore juste après
  const skipClick = useRef(0);
  const onKey = (e: React.KeyboardEvent, card: C, colIndex: number, index: number) => {
    if (!movable) return;
    if (e.key === " " || (e.key === "Enter" && grab)) skipClick.current = Date.now() + 500;
    const col = columns[colIndex];
    if (e.key === " ") {
      e.preventDefault();
      if (grab) {
        setGrab(null);
        setNotice(`${card.title} posé dans « ${col.title} », position ${index + 1}.`);
      } else {
        setGrab({ id: card.id, origin: { col: col.id, index } });
        setNotice(`${card.title} saisi. Flèches pour déplacer, Espace pour poser, Échap pour annuler.`);
      }
      return;
    }
    if (!grab) return; // Entrée : le clic natif ouvre la carte
    if (e.key === "Escape") {
      e.preventDefault();
      onMove?.(card.id, grab.origin.col, grab.origin.index + (grab.origin.col === col.id && grab.origin.index > index ? 1 : 0));
      setGrab(null);
      setNotice("Déplacement annulé.");
      focusCard(card.id);
      return;
    }
    if (e.key === "Enter") {
      e.preventDefault();
      setGrab(null);
      setNotice(`${card.title} posé dans « ${col.title} ».`);
      return;
    }
    let to: Pos | null = null;
    if (e.key === "ArrowUp" && index > 0) to = { col: col.id, index: index - 1 };
    if (e.key === "ArrowDown" && index < col.cards.length - 1) to = { col: col.id, index: index + 2 };
    if (e.key === "ArrowLeft" && colIndex > 0) to = { col: columns[colIndex - 1].id, index: Math.min(index, columns[colIndex - 1].cards.length) };
    if (e.key === "ArrowRight" && colIndex < columns.length - 1) to = { col: columns[colIndex + 1].id, index: Math.min(index, columns[colIndex + 1].cards.length) };
    if (to) {
      e.preventDefault();
      if (tryMove(card.id, to.col, to.index)) {
        setNotice(`« ${colTitle(to.col)} », position ${to.col === col.id ? (e.key === "ArrowUp" ? index : index + 2) : to.index + 1}.`);
        focusCard(card.id);
      }
    }
  };

  const content = (c: C) =>
    renderCard ? (
      renderCard(c)
    ) : (
      <>
        <b className="text-sm font-semibold">{c.title}</b>
        {c.sub && <small className="text-xs text-muted">{c.sub}</small>}
        <div className="mt-1 flex items-center justify-between gap-2">
          {c.tag && (
            <Badge tone={c.tag.tone} size="sm">
              {c.tag.label}
            </Badge>
          )}
          {c.person ? <Avatar name={c.person.name} tone={c.person.tone} size="xs" tip={c.person.name} /> : c.meta && <small className="text-xs text-muted">{c.meta}</small>}
        </div>
      </>
    );
  const cardBox = "flex flex-col gap-1 rounded-[10px] border border-line bg-card px-3 py-2.5 text-left shadow-[0_1px_2px_rgb(0_0_0/.04)]";
  const line = <i aria-hidden="true" className="-my-[3px] block h-[3px] rounded-full bg-accent" />;

  return (
    <div className={cn("flex min-w-0 flex-col gap-2", className)}>
      {refused && (
        <div role="alert" className="flex items-center gap-2 rounded-md bg-bad-bg px-3 py-2 text-[13px] font-medium text-bad-ink animate-pop-in">
          <Icon name="alert" size={16} /> {refused}
        </div>
      )}
      <div ref={board} className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,220px),1fr))] gap-3">
        {columns.map((col, ci) => {
          const over = movable && hint?.col === col.id;
          const full = col.limit !== undefined && col.cards.length > col.limit;
          return (
            <section
              key={col.id}
              aria-label={col.title}
              data-drop={movable ? `col:${col.id}` : undefined}
              className={cn("flex min-w-0 flex-col gap-2 rounded-lg border border-line bg-head p-2.5 transition-colors", over && "border-accent-300 bg-accent-50")}
            >
              <div className="flex items-center gap-2 px-0.5 pb-1 pt-0.5 text-[13px] font-semibold">
                <i className="size-2 flex-none rounded-full" style={{ background: col.dot }} />
                {col.title}
                <Count hot={full} className="ml-auto">
                  {col.limit !== undefined ? `${col.cards.length} / ${col.limit}` : col.cards.length}
                </Count>
              </div>
              {col.cards.map((c, i) => {
                const lifted = drag?.item.id === c.id;
                const grabbed = grab?.id === c.id;
                const Tag = movable || onCardClick ? "button" : "div";
                return (
                  <div key={c.id} className="flex flex-col gap-2">
                    {over && hint?.index === i && !lifted && line}
                    <Tag
                      {...(Tag === "button" ? { type: "button" as const } : {})}
                      data-card={c.id}
                      data-drop={movable ? `card:${col.id}:${i}` : undefined}
                      aria-roledescription={movable ? "carte déplaçable" : undefined}
                      aria-pressed={movable ? grabbed : undefined}
                      onPointerDown={movable ? (e: React.PointerEvent<HTMLElement>) => start(e, c) : undefined}
                      onClick={() => !drag && !grab && Date.now() > skipClick.current && onCardClick?.(c)}
                      onKeyDown={(e: React.KeyboardEvent) => onKey(e, c, ci, i)}
                      className={cn(
                        cardBox,
                        "w-full text-ink",
                        (movable || onCardClick) && "cursor-pointer outline-none hover:border-line-strong focus-visible:shadow-[0_0_0_2px_var(--accent)]",
                        movable && "touch-manipulation select-none active:cursor-grabbing",
                        lifted && "border-dashed border-line-strong bg-transparent opacity-40 shadow-none",
                        grabbed && "-rotate-1 border-accent shadow-menu",
                      )}
                    >
                      {content(c)}
                    </Tag>
                  </div>
                );
              })}
              {over && hint?.index === col.cards.length && line}
              {col.cards.length === 0 && (
                <div className="flex min-h-[64px] items-center justify-center rounded-[10px] border border-dashed border-line-strong text-xs text-muted">{movable ? "Déposez une carte ici" : "Vide"}</div>
              )}
            </section>
          );
        })}
      </div>
      <div ref={live} aria-live="assertive" className="sr-only">
        {notice}
      </div>
      <DragGhost drag={drag}>
        <div className={cn(cardBox, "border-accent-300 text-ink")}>{drag && content(drag.item)}</div>
      </DragGhost>
    </div>
  );
}
