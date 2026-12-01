# my-ui

Kit de composants de la plateforme scolaire, en React + Tailwind CSS 4.
Tout est prêt pour le mode sombre : les couleurs sont des variables CSS. Un
composant écrit avec les classes du kit (`bg-card`, `text-ink`, `border-line`…)
passe en sombre sans `dark:`.

## Installation dans un projet Next.js

1. Copiez le dossier `components/my-ui` dans votre projet.
2. Installez les dépendances : `npm i tailwind-merge` (Tailwind 4 et React 19 sont supposés installés).
3. Dans `app/globals.css` :

   ```css
   @import "tailwindcss";
   @import "../components/my-ui/styles.css";
   ```

4. Dans `app/layout.tsx` :

   ```tsx
   import { ThemeProvider } from "@/components/my-ui/theme";
   import { ThemeScript } from "@/components/my-ui/theme-script";
   import { TooltipProvider } from "@/components/my-ui/tooltip";
   import { ToastProvider } from "@/components/my-ui/toast";

   <html lang="fr" suppressHydrationWarning>
     <head><ThemeScript /></head>
     <body>
       <ThemeProvider>
         <TooltipProvider>
           <ToastProvider>{children}</ToastProvider>
         </TooltipProvider>
       </ThemeProvider>
     </body>
   </html>
   ```

   `ThemeScript` pose la classe `.dark` avant l'affichage : pas de flash blanc.

   Pour rester en clair tant que l'utilisateur n'a pas cliqué sur le bouton
   (au lieu de suivre le réglage du téléphone ou de l'ordinateur) :
   `<ThemeScript defaultTheme="light" />` et `<ThemeProvider defaultTheme="light">`.

5. Ne mettez jamais `color`, `background` ou `color-scheme` avec `!important`
   sur `html` ou `body` dans votre CSS : ça bloque le mode sombre (texte noir
   sur fond sombre).

## Mode sombre

- `<ThemeToggle />` : bouton lune / soleil.
- `<ThemeSwitcher />` : Clair / Sombre / Système.
- `useTheme()` : `{ theme, resolved, setTheme, toggle, accent, setAccent }`.
- Le choix est gardé dans le navigateur (`ui-theme`). Par défaut le kit suit le système.
- Pour un cas particulier : la variante `dark:` de Tailwind marche aussi (`dark:hidden`).

## Couleur de l'école

`<AccentPicker />` ou `setAccent("#0f766e")`. Toute l'échelle (`accent-50` à
`accent-900`) est recalculée avec `color-mix`, en clair comme en sombre.

## Classes de couleur

| Rôle | Classes |
|---|---|
| Surfaces | `bg-page`, `bg-card`, `bg-head`, `bg-soft` |
| Bordures | `border-line`, `border-line-soft`, `border-line-strong` |
| Texte | `text-ink`, `text-ink-2`, `text-muted`, `text-faint` |
| École | `bg-accent`, `bg-accent-100`, `text-accent-700`, `text-on-accent`… |
| États | `ok`, `warn`, `bad`, `info` + `-bg` et `-ink` (ex. `bg-ok-bg text-ok-ink`) |
| Inversé | `bg-inverse text-on-inverse` (info-bulle, barre d'actions groupées) |
| Ombres | `shadow-pop`, `shadow-menu`, `shadow-modal` |

## Composants

| Fichier | Composants |
|---|---|
| `button.tsx` | `Button`, `ButtonLink`, `IconButton`, `Spinner`, `Segmented`, `ToggleGroup`, `SplitButton` |
| `field.tsx` | `Field`, `Input`, `Textarea`, `InputGroup`, `PrefixInput`, `Kbd` |
| `choice.tsx` | `Checkbox`, `Radio`, `Switch`, `SwitchRow`, `Dropzone` |
| `select.tsx` | `Select` : liste déroulante personnalisée (clavier complet, groupes, multiple, pastilles, avatars) |
| `autocomplete.tsx` | `Autocomplete` |
| `tag-input.tsx` | `TagInput` |
| `date-picker.tsx` | `DatePicker` |
| `inputs.tsx` | `PhoneInput` (+243), `PasswordInput`, `OtpInput`, `NumberStepper`, `RangeSlider`, `DayChips`, `CopyButton`, `CopyField` |
| `file-list.tsx` | `FileList` |
| `avatar.tsx` | `Avatar`, `AvatarStack`, `Logo` |
| `badge.tsx` | `Badge`, `Count`, `Trend`, `FilterChip`, `FilterButton`, `Tag`, `AddButton` |
| `card.tsx` | `Card`, `CardHeader`, `CardFooter`, `KeyValue`, `MiniStats` |
| `kpi.tsx` | `StatTile`, `KpiCard` (avec courbe), `DuoCard`, `InfoTip` |
| `sparkline.tsx` | `Sparkline`, `smoothPath` |
| `charts.tsx` | `LineChart`, `BarChart`, `Ring`, `Donut`, `Legend`, `Progress`, `SegmentBar`, `StackBar`, `Heatmap` |
| `nav.tsx` | `Sidebar`, `NavGroup`, `NavItem`, `SearchButton`, `IconRail`, `Breadcrumbs`, `Tabs`, `OpenTab`, `Steps`, `Pagination` |
| `data-table.tsx` | `DataTable`, `TableActions`, `TableViewButton`, `TableIconButton` |
| `feedback.tsx` | `Alert`, `Banner`, `EmptyState`, `Skeleton`, `SkeletonRow` |
| `toast.tsx` | `ToastProvider`, `useToast`, `ToastView` |
| `dialog.tsx` | `Dialog`, `DialogHeader`, `DialogBody`, `DialogFooter`, `Drawer`, `ConfirmDialog` |
| `popover.tsx` | `Popover`, `Menu`, `MenuItem`, `MenuSeparator`, `DropdownMenu` |
| `command.tsx` | `CommandPalette`, `Highlight` |
| `accordion.tsx` | `Accordion` |
| `tooltip.tsx` | `TooltipProvider`, `Truncate`, `useTooltip` |
| `school/` | `Attendance`, `GradeEntry`, `Timetable`, `TimetableEditor`, `StudentCard`, `Receipt`, `Timeline`, `EventList`, `Kanban` + `moveCard`, `MonthCalendar`, `Agenda`, `FeeSchedule` + `planInstallments`, `ReportCard`, `StudentIdCard`, `Payslip`, `amountInWords` |

| `combobox.tsx` | `Combobox` : liste déroulante avec recherche (simple ou multiple), pour les longues listes |
| `date-range-picker.tsx` | `DateRangePicker`, `formatRange`, `SCHOOL_PRESETS` |
| `time-picker.tsx` | `TimePicker`, `parseTime` |
| `dual-range-slider.tsx` | `DualRangeSlider` (deux poignées) |
| `choice-cards.tsx` | `ChoiceCards` (radio ou cases à cocher en cartes) |
| `context-menu.tsx` | `ContextMenu` (clic droit, appui long, Maj + F10) |
| `hover-card.tsx` | `HoverCard`, `PersonPreview` |
| `scroll-area.tsx` | `ScrollArea`, `Separator`, `scrollbarClass` |
| `resizable.tsx` | `Resizable` (deux panneaux, poignée) |
| `rich-text-editor.tsx` | `RichTextEditor`, `RichTextView`, `sanitizeHtml`, `htmlToText` |
| `avatar-upload.tsx` | `AvatarUpload`, `Cropper` |
| `qr-code.tsx` | `QRCode`, `encodeQR`, `downloadQRCode` |
| `signature-pad.tsx` | `SignaturePad` (ref : `clear`, `undo`, `isEmpty`, `toDataURL`, `toBlob`) |
| `side-panel.tsx` | `SidePanel`, `SidePanelToggle`, `useDisclosure`, `useMediaQuery` |
| `data-charts.tsx` | `TrendChart` (courbes / aire), `ColumnChart` (simples, groupées, empilées), `RankedBars` (barres classées) : axes, survol, clavier, légende cliquable, vue tableau |
| `status-pages.tsx` | `StatusPage` (404, 500, hors ligne, maintenance, accès refusé), `OfflineBanner`, `useOnline` |
| `auth.tsx` | `AuthLayout`, `LoginForm` (téléphone ou e-mail), `ForgotPasswordForm`, `SmsCodeForm`, `maskPhone` |
| `settings.tsx` | `SettingsLayout`, `SettingsSection`, `SettingsRow`, `SaveBar`, `useDirtyState` |
| `wizard.tsx` | `Wizard` : formulaire en plusieurs étapes avec validation |
| `onboarding.tsx` | `OnboardingChecklist` (premiers pas) |
| `permissions.tsx` | `PermissionMatrix` (rôles × permissions) |
| `messages.tsx` | `MessageThread`, `ConversationList` |
| `print.tsx` | `printElement`, `usePrint`, `PrintButton`, `PaperSheet` |
| `lib/drag.tsx` | `useDragDrop`, `DragGhost` (glisser-déposer souris + doigt) |
| `lib/popup.ts` | `useAnchoredPopup` : positionne un popup sous un élément |

Tout est aussi exporté depuis `@/components/my-ui`.

## Exemples

```tsx
<Field label="Classe" hint="Tapez « 8 » pour sauter à 8e EB A.">
  <Select options={classes} value={classe} onChange={setClasse} />
</Field>

<Field label="Téléphone du parent" error="Le numéro doit compter 9 chiffres.">
  <Input />
</Field>
```

Info-bulle : ajoutez `data-tip="Texte"` sur n'importe quel élément. Un texte
dans `<Truncate>` montre le texte complet quand il est coupé.

```tsx
const { toast } = useToast();
toast("Paiement enregistré.", { action: { label: "Annuler", onClick: undo } });
```

```tsx
const [open, setOpen] = useState(false);
useHotkey("mod+k", () => setOpen(true));
<CommandPalette open={open} onClose={() => setOpen(false)} groups={groups} />
```

`DataTable` : passez les lignes déjà filtrées. Le tri, la sélection et la
pagination sont gérés par le tableau. Chaque colonne indique sa place sur
téléphone (`mobile: "title" | "aside" | "row" | "actions"`) et quand se
masquer (`hide: "lg" | "md"`).

## Graphiques de données

Deux façons de donner les données, au choix :

```tsx
// 1. Tableaux déjà prêts
<TrendChart title="Encaissements par mois" categories={mois}
  series={[{ key: "enc", label: "Encaissé", values: [18450, 15200, null, …] }]} format={formatUSD} />

// 2. Directement les lignes de votre API (une ligne = un point)
<TrendChart title="Présence par niveau" data={rows} x={(r) => new Date(r.jour)}
  series={[{ key: "prim", label: "Primaire", value: (r) => r.tauxPrimaire }]}
  format={formatPercent} yMin={80} yMax={100} axis="minimal" curve="smooth" />
```

Liste brute (paiements, appels…) → séries par jour / semaine / mois avec `aggregate`
(utilisable côté serveur, pas de "use client") :

```tsx
const { categories, series } = aggregate(paiements, {
  date: (p) => p.payeLe, value: (p) => p.montant, by: "week",
  groupBy: (p) => p.mode,
  groups: [{ key: "mpesa", label: "M-Pesa" }, { key: "airtel", label: "Airtel Money" }],
  from: debut, to: fin,          // périodes vides = 0 (ou empty: null pour un trou)
});
<ColumnChart title="Encaissé par mode" categories={categories} series={series} mode="stacked" xFormat={formatWeek} />
```

Props communes (TrendChart, ColumnChart) : `loading` (garde l'ancien rendu grisé,
squelette seulement s'il n'y a encore rien), `emptyText`, `onSelect(index, x)` (clic ou
Entrée), `format`, `xFormat`, `xTooltipFormat`, `actions`. `null` = valeur manquante
(trou dans la courbe, « — » dans le tableau).

TrendChart en plus :
- `headline` : gros chiffres en haut qui suivent le survol + variation (`{ delta: "percent" | "difference" | "none", compareTo: "previous" | "first" }`). Sert de légende.
- `curve="smooth"` (courbe souple qui passe par chaque point), `curve="monotone"` (lissée sans jamais dépasser les valeurs), `area`, `yMin`/`yMax`.
- Colonnes empilées : un fil très fin (0,6 px, `STACK_GAP` dans data-charts.tsx) sépare les couleurs.
- `emphasis="enc"` : une série en couleur, les autres en gris (objectif, année passée).
- `axis="minimal"` : seulement la première et la dernière date.

Autres figures :

```tsx
<RankedBars title="Reste à encaisser" items={[{ label: "8e EB B", value: 5600 }]} onSelect={(it) => …} />
<DivergingBars title="Effectifs vs l'an dernier" items={[{ label: "7e EB A", value: +4 }, …]}
  labels={{ positive: "En hausse", negative: "En baisse" }} />
<PartsBarList parts={[{ key: "p", label: "Présents", color: "var(--ok)" }, …]}
  rows={[{ label: "7e EB A", values: [38, 2, 1], meta: "D. Ilunga · 07:34", aside: <Badge>…</Badge> }]} />
<StatusStrip items={jours.map((j) => ({ label: formatDayLong(j.date), status: j.statut }))}
  statuses={{ present: { label: "Présent", color: "var(--ok)" }, absent: { label: "Absent", color: "var(--bad)" } }} />
<SparkBars values={[12, 15, 9, 18]} labels={semaines} />   {/* dans une carte de chiffre */}
<ScoreMeter value={12} max={20} />                          {/* rouge sous la moitié */}
```

Formats prêts : `formatNumber`, `formatPercent`, `formatUSD`, `formatCompact`,
`formatDayShort`, `formatDayLong`, `formatMonthShort`, `formatMonthLong`, `formatWeek`.

- Couleurs des séries : `--series-1` à `--series-8` dans `styles.css`, dans un ordre fixe
  vérifié pour le daltonisme, en clair et en sombre. Une série garde sa couleur même
  quand on en masque une autre. Au-delà de 8 séries, regroupez en « Autres ».
- Une série seule prend la couleur de l'école (`color` pour changer).
- Chaque graphique a une vue « Tableau » : certaines couleurs claires ont un contraste
  faible sur fond blanc, la légende et le tableau garantissent la lecture.
- Un seul axe vertical. Deux mesures d'échelles différentes = deux graphiques.
- Le filtre (période…) se place une seule fois au-dessus des graphiques qu'il concerne.

## Écrans, formulaires et documents

**Pages d'état.** `app/not-found.tsx` et `app/error.tsx` utilisent déjà `StatusPage`.
Pour une page de maintenance : `<StatusPage kind="maintenance" until={new Date(…)} />`.
`<OfflineBanner />` (posé dans `app/layout.tsx`) prévient quand la connexion tombe.

**Connexion.** Les formulaires n'appellent aucune API : ils vous donnent les valeurs et
affichent le message d'erreur que vous renvoyez.

```tsx
<AuthLayout brand={<Logo>É</Logo>} aside={<p>Message de l'école</p>}>
  <LoginForm onForgot={…} onSubmit={async (v) => { const r = await signIn(v); return r.ok ? true : "Mot de passe incorrect."; }} />
</AuthLayout>
<SmsCodeForm phone="972143380" onVerify={async (code) => (await verify(code)) || "Code incorrect."} onResend={resend} />
```

**Réglages.** `useDirtyState(valeurs)` suit les changements ; `SaveBar` apparaît seulement
s'il y en a, et prévient si on quitte la page sans enregistrer.

**Formulaire par étapes.** Chaque étape a un `validate()` ; les valeurs restent dans votre
état. Entrée = Suivant, retour possible sur une étape faite, focus sur le titre de l'étape.

**Glisser-déposer** (`Kanban`, `TimetableEditor`) : souris, doigt (appui long) et clavier
(Espace pour saisir, flèches, Espace pour poser, Échap pour annuler).

```tsx
const [cols, setCols] = useState(colonnes);
<Kanban columns={cols} onMove={(id, col, i) => setCols((c) => moveCard(c, id, col, i))}
  canMove={(card, from, to) => (to === "inscrit" && from !== "paiement" ? "Paiement d'abord" : true)} />
<TimetableEditor slots={SLOTS} value={grille} onChange={setGrille} subjects={matieres}
  conflicts={(jour, cours, matiere) => profOccupe(jour, cours, matiere) ? "Prof déjà pris" : null} />
```

**Échéancier.** `planInstallments({ total: 450, count: 3, first, every: "quarter" })` découpe
les frais ; `FeeSchedule` calcule l'état de chaque tranche (payée, partielle, en retard,
prochaine) à partir de `paid` et de la date du jour.

**Documents.** `ReportCard`, `StudentIdCard`, `Payslip` restent clairs en mode sombre.
Les totaux, pourcentages et maxima du bulletin sont calculés depuis les notes ; un total en
cours d'année n'est jugé que sur les périodes déjà notées. Les retenues de la fiche de paie
sont fournies par vous (aucun barème fiscal dans le kit).

```tsx
const ref = useRef<HTMLDivElement>(null);
<PrintButton target={ref} title="Bulletin - Amani Kabongo">Imprimer</PrintButton>
<PaperSheet ref={ref}><ReportCard … /></PaperSheet>
```

**Styles d'impression** (dans `styles.css`) : à l'impression la page est toujours claire ;
`printElement()` n'imprime que l'élément visé, au format demandé (`page: "A4"`, `"A5"`,
`"A4 landscape"`). Classes : `ui-no-print`, `ui-print-only`, `ui-page-break`, `ui-avoid-break`.

## Surcharger un style

`className` est fusionné avec `tailwind-merge` : la dernière classe gagne.
`<Button className="rounded-full">` remplace bien l'arrondi par défaut.

## À vérifier avant la production

Les préfixes de réseau dans `DRC_NETWORKS` (`inputs.tsx`) viennent de la
maquette : confirmez la liste auprès des opérateurs.

## Squelettes de chargement (`skeletons.tsx`)

```tsx
// Toute la page charge
if (isLoading) return <SkeletonPage tabs={3} stats="line" filters={4} rows={8} />;

// Une partie charge
<WithSkeleton loading={isLoading} skeleton={<SkeletonTable rows={8} columns={6} />}>
  <DataTable … />
</WithSkeleton>
```

Pièces : `SkeletonTable`, `SkeletonList`, `SkeletonCard`, `SkeletonStats`, `SkeletonStatLine`, `SkeletonKeyValue`,
`SkeletonForm`, `SkeletonPageHeader`, `SkeletonTabs`, `SkeletonFilters`, `SkeletonText`, `SkeletonPerson`,
`SkeletonAvatar`, `SkeletonButton`, `SkeletonGroup`. Chaque squelette annonce « Chargement… » aux lecteurs d'écran
(`label={false}` pour les morceaux placés dans un `SkeletonGroup`).
