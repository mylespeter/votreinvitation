"use client";

import { useRef, useState } from "react";
import { Tag } from "./badge";
import { useFieldProps } from "./field";
import { useControllable } from "./lib/hooks";
import { cn, norm } from "./lib/utils";

/** Saisie d'étiquettes : Entrée ou virgule pour ajouter, Retour arrière pour retirer la dernière. */
export function TagInput({
  value,
  defaultValue = [],
  onChange,
  placeholder = "Ajouter…",
  id,
  className,
}: {
  value?: string[];
  defaultValue?: string[];
  onChange?: (tags: string[]) => void;
  placeholder?: string;
  id?: string;
  className?: string;
}) {
  const [tags, setTags] = useControllable(value, defaultValue, onChange);
  const [text, setText] = useState("");
  const input = useRef<HTMLInputElement>(null);
  const a = useFieldProps({ id });

  const add = (raw: string) => {
    const v = raw.replace(/,/g, "").trim();
    setText("");
    if (!v || tags.some((t) => norm(t) === norm(v))) return;
    setTags([...tags, v]);
  };

  return (
    <div
      onClick={(e) => e.target === e.currentTarget && input.current?.focus()}
      className={cn(
        "flex min-h-10 cursor-text flex-wrap items-center gap-1.5 rounded-md border border-line-strong bg-card px-2 py-[5px] font-normal transition-[border-color,box-shadow]",
        "focus-within:border-accent focus-within:shadow-[0_0_0_3px_var(--accent-200)]",
        className,
      )}
    >
      {tags.map((t) => (
        <Tag
          key={t}
          removeLabel={`Retirer ${t}`}
          onRemove={() => {
            setTags(tags.filter((x) => x !== t));
            input.current?.focus();
          }}
        >
          {t}
        </Tag>
      ))}
      <input
        ref={input}
        id={a.id}
        aria-describedby={a["aria-describedby"]}
        value={text}
        placeholder={placeholder}
        autoComplete="off"
        onChange={(e) => setText(e.target.value)}
        onBlur={() => add(text)}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === ",") {
            e.preventDefault();
            add(text);
          } else if (e.key === "Backspace" && !text && tags.length) setTags(tags.slice(0, -1));
        }}
        className="h-7 min-w-0 flex-[1_0_90px] border-0 bg-transparent text-sm text-ink outline-none placeholder:text-faint"
      />
    </div>
  );
}
