"use client";

import { Fragment, forwardRef } from "react";
import { QRCode } from "../qr-code";
import { cn, initials, money } from "../lib/utils";

/*
  Documents imprimables : bulletin, carte d'élève, fiche de paie.
  Ils s'affichent comme du papier (toujours clairs, même en mode sombre)
  et s'impriment avec printElement() / <PrintButton target={ref} />.
  Toutes les valeurs viennent de vos données ; les totaux sont calculés ici.
*/

/* ================================ Montant en lettres ================================ */

const UNITS = ["zéro", "un", "deux", "trois", "quatre", "cinq", "six", "sept", "huit", "neuf", "dix", "onze", "douze", "treize", "quatorze", "quinze", "seize", "dix-sept", "dix-huit", "dix-neuf"];
const TENS = ["", "", "vingt", "trente", "quarante", "cinquante", "soixante", "soixante", "quatre-vingt", "quatre-vingt"];

function below100(n: number): string {
  if (n < 20) return UNITS[n];
  const t = Math.floor(n / 10);
  let u = n % 10;
  if (t === 7 || t === 9) u += 10;
  if (u === 0) return t === 8 ? "quatre-vingts" : TENS[t];
  const joiner = (u === 1 || u === 11) && t < 8 ? " et " : "-";
  return `${TENS[t]}${joiner}${UNITS[u]}`;
}
function below1000(n: number): string {
  const h = Math.floor(n / 100);
  const r = n % 100;
  const head = h === 0 ? "" : h === 1 ? "cent" : `${UNITS[h]} cent${r === 0 ? "s" : ""}`;
  return [head, r ? below100(r) : ""].filter(Boolean).join(" ");
}

/** 1234 → « mille deux cent trente-quatre » (orthographe traditionnelle). */
export function numberToFrench(n: number): string {
  n = Math.floor(Math.abs(n));
  if (n === 0) return "zéro";
  const parts: string[] = [];
  const mil = Math.floor(n / 1e6);
  const th = Math.floor((n % 1e6) / 1000);
  const rest = n % 1000;
  if (mil) parts.push(`${mil === 1 ? "un" : below1000(mil).replace(/cents$/, "cent")} million${mil > 1 ? "s" : ""}`);
  if (th) parts.push(th === 1 ? "mille" : `${below1000(th).replace(/cents$/, "cent").replace(/quatre-vingts$/, "quatre-vingt")} mille`);
  if (rest) parts.push(below1000(rest));
  return parts.join(" ");
}

/** 1250.5 → « mille deux cent cinquante dollars américains et cinquante cents » */
export function amountInWords(v: number, unit = "dollars américains", cents = "cents") {
  const whole = Math.floor(v);
  const c = Math.round((v - whole) * 100);
  const w = `${numberToFrench(whole)} ${unit}`;
  return c ? `${w} et ${numberToFrench(c)} ${cents}` : w;
}

/* ===================================== Bulletin ===================================== */

export interface ReportColumn {
  key: string;
  label: string;
  /** En-tête qui regroupe des colonnes : « 1er semestre » */
  group?: string;
  /** Multiplie le maximum de la branche : examen = 2 */
  weight?: number;
  /** Colonne calculée : somme d'autres colonnes (total du semestre…) */
  sum?: string[];
}
export interface ReportSubject {
  name: string;
  /** Maximum par période */
  max: number;
  scores: Record<string, number | null | undefined>;
  /** Domaine / groupe de branches (sous-total) */
  domain?: string;
}
export interface SchoolInfo {
  name: string;
  /** Ville, adresse */
  place?: string;
  /** Lignes d'en-tête officielles, au-dessus du nom */
  lines?: string[];
  /** Code, téléphone, e-mail… */
  details?: string[];
  logo?: React.ReactNode;
}

/**
 * Maximum, note et « maximum déjà noté » d'une branche dans une colonne.
 * `done` ne compte que les parties notées : un total de semestre en cours
 * n'est pas jugé sur des périodes encore vides.
 */
export function cellValue(s: ReportSubject, col: ReportColumn, cols: ReportColumn[]): { max: number; score: number | null; done: number } {
  if (col.sum) {
    const parts = col.sum.map((k) => cellValue(s, cols.find((c) => c.key === k) as ReportColumn, cols));
    const known = parts.filter((p) => p.score !== null);
    return {
      max: parts.reduce((a, p) => a + p.max, 0),
      score: known.length ? known.reduce((a, p) => a + (p.score as number), 0) : null,
      done: parts.reduce((a, p) => a + p.done, 0),
    };
  }
  const v = s.scores[col.key];
  const max = s.max * (col.weight ?? 1);
  const score = v === undefined || v === null ? null : v;
  return { max, score, done: score === null ? 0 : max };
}

/** Totaux d'une colonne : maximum, note, et pourcentage sur les parties déjà notées. */
export function reportTotals(subjects: ReportSubject[], col: ReportColumn, cols: ReportColumn[]) {
  let max = 0;
  let done = 0;
  let score = 0;
  let any = false;
  for (const s of subjects) {
    const c = cellValue(s, col, cols);
    max += c.max;
    done += c.done;
    if (c.score !== null) {
      score += c.score;
      any = true;
    }
  }
  return { max, done, score: any ? score : null, percent: any && done ? (score / done) * 100 : null };
}

const fmtScore = (v: number | null) => (v === null ? "" : Number.isInteger(v) ? String(v) : v.toLocaleString("fr-FR", { maximumFractionDigits: 1 }));

export const ReportCard = forwardRef<
  HTMLDivElement,
  {
    school: SchoolInfo;
    title?: string;
    year: string;
    student: { name: string; matricule?: string; className: string; extra?: Array<{ k: string; v: string }> };
    columns: ReportColumn[];
    subjects: ReportSubject[];
    /** Lignes après les totaux, par colonne : { "Place": { p1: "5e / 38" }, "Conduite": { p1: "B" } } */
    footRows?: Record<string, Record<string, string>>;
    /** Décision / observation de fin */
    decision?: React.ReactNode;
    /** Signataires (« Le titulaire », « Le chef d'établissement »…) */
    signatures?: string[];
    /** Part du maximum sous laquelle une note est soulignée en rouge */
    passMark?: number;
    /** Ville et date de signature : « Fait à Lubumbashi, le … » */
    issued?: string;
    className?: string;
  }
>(function ReportCard({ school, title = "Bulletin de l'élève", year, student, columns, subjects, footRows, decision, signatures = ["Le titulaire", "Le chef d'établissement"], passMark = 0.5, issued, className }, ref) {
  const groups: Array<{ label: string; span: number }> = [];
  columns.forEach((c) => {
    const g = c.group ?? "";
    const last = groups[groups.length - 1];
    if (last && last.label === g) last.span++;
    else groups.push({ label: g, span: 1 });
  });
  const hasGroups = groups.some((g) => g.label);
  const domains: Array<{ name: string; items: ReportSubject[] }> = [];
  subjects.forEach((s) => {
    const d = s.domain ?? "";
    const last = domains[domains.length - 1];
    if (last && last.name === d) last.items.push(s);
    else domains.push({ name: d, items: [s] });
  });
  const hasDomains = domains.some((d) => d.name);
  const td = "border border-[#9aa3af] px-1.5 py-[3px]";
  const num = cn(td, "text-center tabular-nums");
  const low = (score: number | null, done: number) => score !== null && done > 0 && score < done * passMark;

  return (
    <div ref={ref} className={cn("ui-doc ui-report flex flex-col gap-3 text-[10.5px] leading-[14px] text-[#111827]", className)}>
      {/* En-tête */}
      <header className="grid grid-cols-[1fr_auto_1fr] items-start gap-3 border-b-2 border-[#111827] pb-2.5">
        <div className="flex items-start gap-2.5">
          {school.logo}
          <div>
            {school.lines?.map((l) => (
              <p key={l} className="m-0 text-[9.5px] font-semibold uppercase tracking-wide">
                {l}
              </p>
            ))}
            <p className="m-0 mt-0.5 text-[12px] font-bold">{school.name}</p>
            {school.place && <p className="m-0">{school.place}</p>}
            {school.details?.map((d) => (
              <p key={d} className="m-0 text-[#4b5563]">
                {d}
              </p>
            ))}
          </div>
        </div>
        <div className="text-center">
          <h1 className="m-0 text-[15px] font-bold uppercase tracking-wide">{title}</h1>
          <p className="m-0 mt-0.5 font-semibold">Année scolaire {year}</p>
        </div>
        <dl className="m-0 grid grid-cols-[auto_1fr] gap-x-2 justify-self-end">
          <dt className="text-[#4b5563]">Élève</dt>
          <dd className="m-0 font-bold">{student.name}</dd>
          <dt className="text-[#4b5563]">Classe</dt>
          <dd className="m-0 font-semibold">{student.className}</dd>
          {student.matricule && (
            <>
              <dt className="text-[#4b5563]">Matricule</dt>
              <dd className="m-0 font-mono">{student.matricule}</dd>
            </>
          )}
          {student.extra?.map((e) => (
            <Fragment key={e.k}>
              <dt className="text-[#4b5563]">{e.k}</dt>
              <dd className="m-0">{e.v}</dd>
            </Fragment>
          ))}
        </dl>
      </header>

      <table className="w-full border-collapse">
        <thead className="bg-[#eef1f5]">
          {hasGroups && (
            <tr>
              <th rowSpan={2} className={cn(td, "text-left")}>
                Branches
              </th>
              {groups.map((g, i) => (
                <th key={i} colSpan={g.span} className={cn(td, "text-center font-bold uppercase")}>
                  {g.label}
                </th>
              ))}
            </tr>
          )}
          <tr>
            {!hasGroups && <th className={cn(td, "text-left")}>Branches</th>}
            {columns.map((c) => (
              <th key={c.key} className={cn(td, "text-center font-semibold", c.sum && "bg-[#e2e7ee]")}>
                {c.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {domains.map((d, di) => (
            <Fragment key={di}>
              {hasDomains && d.name && (
                <tr>
                  <td colSpan={columns.length + 1} className={cn(td, "bg-[#f6f7f9] font-bold uppercase")}>
                    {d.name}
                  </td>
                </tr>
              )}
              {/* Maxima du groupe, comme sur les bulletins officiels */}
              {Array.from(new Set(d.items.map((s) => s.max))).map((m) => (
                <Fragment key={m}>
                  <tr className="bg-[#fafbfc]">
                    <td className={cn(td, "font-semibold italic text-[#4b5563]")}>Maxima</td>
                    {columns.map((c) => (
                      <td key={c.key} className={cn(num, "font-semibold italic text-[#4b5563]", c.sum && "bg-[#f1f3f6]")}>
                        {cellValue({ name: "", max: m, scores: {} }, c, columns).max}
                      </td>
                    ))}
                  </tr>
                  {d.items
                    .filter((s) => s.max === m)
                    .map((s) => (
                      <tr key={s.name}>
                        <td className={td}>{s.name}</td>
                        {columns.map((c) => {
                          const v = cellValue(s, c, columns);
                          return (
                            <td key={c.key} className={cn(num, c.sum && "bg-[#f6f7f9] font-semibold", low(v.score, v.done) && "font-bold text-[#b42318] underline")}>
                              {fmtScore(v.score)}
                            </td>
                          );
                        })}
                      </tr>
                    ))}
                </Fragment>
              ))}
              {hasDomains && d.name && domains.length > 1 && (
                <tr className="bg-[#f6f7f9]">
                  <td className={cn(td, "font-semibold")}>Sous-total</td>
                  {columns.map((c) => {
                    const t = reportTotals(d.items, c, columns);
                    return (
                      <td key={c.key} className={cn(num, "font-semibold")}>
                        {t.score !== null && (
                          <>
                            {fmtScore(t.score)}
                            <span className="text-[#6b7280]">/{t.done}</span>
                          </>
                        )}
                      </td>
                    );
                  })}
                </tr>
              )}
            </Fragment>
          ))}
        </tbody>
        <tfoot>
          {(() => {
            const totals = columns.map((c) => reportTotals(subjects, c, columns));
            return (
              <>
                <tr className="bg-[#eef1f5]">
                  <th className={cn(td, "text-left")}>Maxima généraux</th>
                  {totals.map((t, i) => (
                    <td key={i} className={cn(num, "font-semibold")}>
                      {t.max}
                    </td>
                  ))}
                </tr>
                <tr>
                  <th className={cn(td, "text-left")}>Totaux</th>
                  {totals.map((t, i) => (
                    <td key={i} className={cn(num, "font-bold", low(t.score, t.done) && "text-[#b42318] underline")}>
                      {fmtScore(t.score)}
                    </td>
                  ))}
                </tr>
                <tr>
                  <th className={cn(td, "text-left")}>Pourcentage</th>
                  {totals.map((t, i) => (
                    <td key={i} className={cn(num, "font-bold", t.percent !== null && t.percent < passMark * 100 && "text-[#b42318] underline")}>
                      {t.percent === null ? "" : `${t.percent.toLocaleString("fr-FR", { maximumFractionDigits: 1 })} %`}
                    </td>
                  ))}
                </tr>
                {footRows &&
                  Object.entries(footRows).map(([label, vals]) => (
                    <tr key={label}>
                      <th className={cn(td, "text-left")}>{label}</th>
                      {columns.map((c) => (
                        <td key={c.key} className={num}>
                          {vals[c.key] ?? ""}
                        </td>
                      ))}
                    </tr>
                  ))}
              </>
            );
          })()}
        </tfoot>
      </table>

      <div className="flex items-start justify-between gap-6">
        <div className="min-w-0 flex-1">
          {decision && (
            <div className="rounded border border-[#9aa3af] px-2.5 py-2">
              <b className="block text-[9.5px] uppercase tracking-wide text-[#4b5563]">Décision</b>
              <div className="mt-0.5 text-[11px] font-semibold">{decision}</div>
            </div>
          )}
          <p className="m-0 mt-1.5 text-[9.5px] text-[#4b5563]">Les notes soulignées en rouge sont inférieures à la moitié des points.</p>
        </div>
        {issued && <p className="m-0 whitespace-nowrap">{issued}</p>}
      </div>
      <div className="mt-2 grid gap-6" style={{ gridTemplateColumns: `repeat(${signatures.length}, minmax(0, 1fr))` }}>
        {signatures.map((s) => (
          <div key={s} className="text-center">
            <p className="m-0 font-semibold">{s}</p>
            <div className="mx-auto mt-12 w-4/5 border-t border-[#9aa3af]" />
            <p className="m-0 mt-1 text-[9.5px] text-[#6b7280]">Nom, signature et sceau</p>
          </div>
        ))}
      </div>
    </div>
  );
});

/* =================================== Carte d'élève =================================== */

export interface IdCardStudent {
  name: string;
  className: string;
  matricule: string;
  /** URL de la photo (sinon les initiales) */
  photo?: string;
  birth?: string;
  /** Contact en cas d'urgence */
  guardian?: string;
  guardianPhone?: string;
}

/** Carte au format carte bancaire (85,6 × 54 mm). `side="both"` : recto et verso côte à côte. */
export const StudentIdCard = forwardRef<
  HTMLDivElement,
  {
    school: SchoolInfo & { phone?: string };
    student: IdCardStudent;
    year: string;
    /** Contenu du QR code (lien de vérification…) */
    qrValue?: string;
    side?: "front" | "back" | "both";
    /** Texte au dos */
    rules?: string[];
    className?: string;
  }
>(function StudentIdCard({ school, student, year, qrValue, side = "both", rules, className }, ref) {
  const card = "relative h-[54mm] w-[85.6mm] flex-none overflow-hidden rounded-[3mm] border border-[#d4d8df] bg-white text-[#111827] ui-avoid-break";
  const front = (
    <div className={card}>
      <div className="flex h-[13mm] items-center gap-[2.5mm] bg-accent px-[3.5mm] text-on-accent">
        {school.logo}
        <div className="min-w-0 leading-tight">
          <p className="m-0 truncate text-[8.5pt] font-bold">{school.name}</p>
          <p className="m-0 truncate text-[6.5pt] opacity-90">Carte d'élève · {year}</p>
        </div>
      </div>
      <div className="flex gap-[3mm] px-[3.5mm] pt-[3mm]">
        <div className="flex h-[26mm] w-[21mm] flex-none items-center justify-center overflow-hidden rounded-[1.5mm] bg-accent-100 text-[14pt] font-bold text-accent-700">
          {student.photo ? <img src={student.photo} alt="" className="size-full object-cover" /> : initials(student.name)}
        </div>
        <dl className="m-0 min-w-0 flex-1 text-[6.5pt] leading-[9pt]">
          <dt className="text-[#6b7280]">Nom</dt>
          <dd className="m-0 truncate text-[9pt] font-bold leading-[11pt]">{student.name}</dd>
          <dt className="mt-[1mm] text-[#6b7280]">Classe</dt>
          <dd className="m-0 font-semibold">{student.className}</dd>
          <dt className="mt-[1mm] text-[#6b7280]">Matricule</dt>
          <dd className="m-0 font-mono font-semibold">{student.matricule}</dd>
          {student.birth && (
            <>
              <dt className="mt-[1mm] text-[#6b7280]">Né(e) le</dt>
              <dd className="m-0">{student.birth}</dd>
            </>
          )}
        </dl>
        {qrValue && (
          <div className="flex-none self-end">
            <QRCode value={qrValue} size={64} margin={1} label="Code de vérification de la carte" className="!size-[17mm]" />
          </div>
        )}
      </div>
      <div className="absolute inset-x-0 bottom-0 h-[1.5mm] bg-accent" />
    </div>
  );
  const back = (
    <div className={cn(card, "flex flex-col px-[4mm] py-[3.5mm] text-[6.5pt] leading-[9pt]")}>
      <p className="m-0 text-[7.5pt] font-bold">En cas d'urgence</p>
      {student.guardian && <p className="m-0">{student.guardian}</p>}
      {student.guardianPhone && <p className="m-0 font-semibold">{student.guardianPhone}</p>}
      <ul className="m-0 mt-[2mm] list-disc pl-[3.5mm] text-[#374151]">
        {(rules ?? ["Cette carte est personnelle.", "Elle doit être présentée à l'entrée de l'école.", "En cas de perte, prévenir le secrétariat."]).map((r) => (
          <li key={r}>{r}</li>
        ))}
      </ul>
      <div className="mt-auto flex items-end justify-between gap-2 border-t border-[#e1e4ea] pt-[1.5mm]">
        <div>
          <p className="m-0 font-semibold">{school.name}</p>
          {school.place && <p className="m-0 text-[#6b7280]">{school.place}</p>}
          {school.phone && <p className="m-0 text-[#6b7280]">{school.phone}</p>}
        </div>
        <div className="text-center">
          <div className="h-[7mm] w-[22mm] border-b border-[#9aa3af]" />
          <p className="m-0 text-[5.5pt] text-[#6b7280]">Le chef d'établissement</p>
        </div>
      </div>
    </div>
  );
  return (
    <div ref={ref} className={cn("ui-doc inline-flex flex-wrap gap-[4mm] bg-transparent", className)}>
      {side !== "back" && front}
      {side !== "front" && back}
    </div>
  );
});

/* ==================================== Fiche de paie ==================================== */

export interface PayLine {
  label: string;
  /** Base de calcul (salaire de base…) */
  base?: number;
  /** Taux en % (CNSS 5 %…) */
  rate?: number;
  amount: number;
}

export const Payslip = forwardRef<
  HTMLDivElement,
  {
    employer: SchoolInfo;
    employee: { name: string; role: string; matricule?: string; extra?: Array<{ k: string; v: string }> };
    /** « Octobre 2026 » */
    period: string;
    earnings: PayLine[];
    deductions: PayLine[];
    /** Charges patronales (information, non déduites) */
    employerCharges?: PayLine[];
    payment?: { method: string; reference?: string; date?: string };
    currency?: string;
    /** Unité pour le montant en lettres */
    currencyWords?: string;
    note?: React.ReactNode;
    className?: string;
  }
>(function Payslip({ employer, employee, period, earnings, deductions, employerCharges, payment, currency = "USD", currencyWords = "dollars américains", note, className }, ref) {
  const gross = earnings.reduce((a, l) => a + l.amount, 0);
  const ded = deductions.reduce((a, l) => a + l.amount, 0);
  const net = gross - ded;
  const m = (v: number) => money(v);
  const td = "border-b border-[#e1e4ea] px-2 py-1.5";
  const num = cn(td, "text-right tabular-nums");
  const lines = (title: string, rows: PayLine[], sign: string, total: number, totalLabel: string) => (
    <>
      <tr className="bg-[#eef1f5]">
        <th colSpan={4} className="px-2 py-1.5 text-left text-[9.5px] font-bold uppercase tracking-wide text-[#374151]">
          {title}
        </th>
      </tr>
      {rows.map((l) => (
        <tr key={l.label}>
          <td className={td}>{l.label}</td>
          <td className={num}>{l.base !== undefined ? m(l.base) : ""}</td>
          <td className={num}>{l.rate !== undefined ? `${l.rate.toLocaleString("fr-FR")} %` : ""}</td>
          <td className={cn(num, "font-medium")}>
            {sign}
            {m(l.amount)}
          </td>
        </tr>
      ))}
      <tr>
        <td colSpan={3} className={cn(td, "font-semibold")}>
          {totalLabel}
        </td>
        <td className={cn(num, "font-bold")}>{m(total)}</td>
      </tr>
    </>
  );
  return (
    <div ref={ref} className={cn("ui-doc flex flex-col gap-4 text-[11px] leading-[15px] text-[#111827]", className)}>
      <header className="flex items-start justify-between gap-4 border-b-2 border-[#111827] pb-3">
        <div className="flex items-start gap-2.5">
          {employer.logo}
          <div>
            <p className="m-0 text-[13px] font-bold">{employer.name}</p>
            {employer.place && <p className="m-0">{employer.place}</p>}
            {employer.details?.map((d) => (
              <p key={d} className="m-0 text-[#4b5563]">
                {d}
              </p>
            ))}
          </div>
        </div>
        <div className="text-right">
          <h1 className="m-0 text-[16px] font-bold uppercase tracking-wide">Bulletin de paie</h1>
          <p className="m-0 mt-0.5 font-semibold">{period}</p>
        </div>
      </header>

      <dl className="m-0 grid grid-cols-2 gap-x-6 gap-y-1 rounded border border-[#d4d8df] p-3">
        {[{ k: "Nom", v: employee.name }, { k: "Fonction", v: employee.role }, ...(employee.matricule ? [{ k: "Matricule", v: employee.matricule }] : []), ...(employee.extra ?? [])].map((e) => (
          <div key={e.k} className="flex gap-2">
            <dt className="w-[92px] flex-none text-[#6b7280]">{e.k}</dt>
            <dd className="m-0 font-semibold">{e.v}</dd>
          </div>
        ))}
      </dl>

      <table className="w-full border-collapse">
        <thead>
          <tr className="border-b-2 border-[#111827]">
            <th className="px-2 py-1.5 text-left font-semibold">Rubrique</th>
            <th className="w-[90px] px-2 py-1.5 text-right font-semibold">Base</th>
            <th className="w-[60px] px-2 py-1.5 text-right font-semibold">Taux</th>
            <th className="w-[100px] px-2 py-1.5 text-right font-semibold">Montant ({currency})</th>
          </tr>
        </thead>
        <tbody>
          {lines("Gains", earnings, "", gross, "Salaire brut")}
          {lines("Retenues", deductions, "− ", ded, "Total des retenues")}
        </tbody>
      </table>

      <div className="flex items-stretch justify-between gap-4 rounded bg-[#eef1f5] p-3">
        <div className="min-w-0">
          <p className="m-0 text-[9.5px] font-bold uppercase tracking-wide text-[#374151]">Net à payer</p>
          <p className="m-0 mt-1 italic text-[#374151]">Arrêté à la somme de {amountInWords(net, currencyWords)}.</p>
        </div>
        <p className="m-0 self-center whitespace-nowrap text-[20px] font-bold tabular-nums">
          {currency} {m(net)}
        </p>
      </div>

      {employerCharges && employerCharges.length > 0 && (
        <table className="w-full border-collapse text-[10px] text-[#4b5563]">
          <tbody>
            <tr>
              <th colSpan={4} className="px-2 py-1 text-left text-[9.5px] font-bold uppercase tracking-wide">
                Charges patronales (pour information)
              </th>
            </tr>
            {employerCharges.map((l) => (
              <tr key={l.label}>
                <td className={td}>{l.label}</td>
                <td className={cn(num, "w-[90px]")}>{l.base !== undefined ? m(l.base) : ""}</td>
                <td className={cn(num, "w-[60px]")}>{l.rate !== undefined ? `${l.rate} %` : ""}</td>
                <td className={cn(num, "w-[100px]")}>{m(l.amount)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}

      <div className="grid grid-cols-2 gap-6">
        <div>
          {payment && (
            <>
              <p className="m-0 font-semibold">Paiement</p>
              <p className="m-0">
                {payment.method}
                {payment.reference && ` · réf. ${payment.reference}`}
              </p>
              {payment.date && <p className="m-0 text-[#6b7280]">Le {payment.date}</p>}
            </>
          )}
          {note && <p className="m-0 mt-2 text-[10px] text-[#6b7280]">{note}</p>}
        </div>
        <div className="grid grid-cols-2 gap-4 text-center">
          {["L'employeur", "L'employé(e)"].map((s) => (
            <div key={s}>
              <p className="m-0 font-semibold">{s}</p>
              <div className="mt-10 border-t border-[#9aa3af]" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
});
