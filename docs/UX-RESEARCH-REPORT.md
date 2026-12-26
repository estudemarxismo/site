# UX Research Report: Long-Form Educational Reading Site (estudemarxismo.com.br)

**Reference:** mosbyfiles.com | **Benchmarks:** Medium, NYTimes, The New Yorker, Marxists.org, Project Gutenberg, Standard Ebooks
**Target:** Marxist educational texts — long-form reading sessions (30min–2h+)
**Goal:** Excellent reading UX without fatigue

---

## Executive Summary

All top-tier long-form reading platforms converge on the same typographic fundamentals: **serif body text at 18–21px, line-height 1.4–1.6, measure 600–720px (45–75 chars), generous paragraph spacing, minimal chrome.** The differentiation is in *how* they layer navigation, tools, and identity on top of that reading core.

**Mosby's Files** adds a skeuomorphic spatial metaphor (filing cabinet) that makes taxonomy tangible — relevant for Marxist theory where categories (historical materialism, dialectics, political economy) structure the corpus.

---

## 1. Typography System

### 1.1 Font Stack Recommendation (Aligned with `design-tokens.json` v2.0)

| Role | Primary (Licensed) | Chosen Free Self-Hosted (OFL) | Rationale |
|------|-------------------|-------------------------------|-----------|
| **Display/Headlines** | GT Super / Irvin / Founders Grotesk | **Fraunces Variable** (`wght`, `opsz`, `SOFT`, `WONK`) | High-character editorial serif with optical sizing for covers, dossier titles & drop caps |
| **Body Text** | Charter / NYT Imperial / Adobe Caslon | **Source Serif 4 Variable** (`wght`, `opsz`) | Wide counters, large x-height, designed for long-form screen reading |
| **UI & Folders** | Franklin / Graphik | **IBM Plex Sans** | Crisp, archival-editorial neutrality for navigation, buttons & folder tabs |
| **Metadata / Citations / Code** | IBM Plex Mono | **IBM Plex Mono** | Matches Mosby’s Files metadata voice; tabular numerals (`tnum`) for dates, citations & progress |
| **Glossary/Tooltips** | — | **Source Serif 4** + **IBM Plex Sans** | Differentiated visually without adding extra font families |

> **Decision (Unified v2.0):** Use **Source Serif 4 Variable** (body) + **Fraunces Variable** (display/drop caps) + **IBM Plex Sans** (UI/tabs) + **IBM Plex Mono** (archival metadata/code). All OFL, self-hosted as `woff2` (`latin + latin-ext`), excellent Portuguese/Spanish diacritic support.

### 1.2 Type Scale (Modular Scale: 1.25 ratio — Major Third)

| Token | Size (Desktop) | Size (Mobile) | Line Height | Use |
|-------|---------------|---------------|-------------|-----|
| `display-xl` | 64px / 72px | 48px / 56px | 1.1 | Page hero, work titles |
| `display-lg` | 48px / 56px | 36px / 42px | 1.15 | Section headers |
| `display-md` | 32px / 38px | 28px / 34px | 1.2 | Article headlines |
| `display-sm` | 24px / 28px | 22px / 26px | 1.25 | Subheads, pull quotes |
| **`body-reading`** | **21px / 34.6px** | **19px / 31.3px** | **1.65** | **Primary reading text** |
| `body-md` | 19px / 28.5px | 17px / 25.5px | 1.5 | Secondary reading, notes |
| `body-sm` | 17px / 25.5px | 15px / 22.5px | 1.5 | Footnotes, captions, metadata |
| `caption` | 15px / 22.5px | 14px / 21px | 1.5 | Timestamps, bylines, UI labels |
| `overline` | 13px / 18px | 12px / 16px | 1.35 | Category tags, uppercase folder labels |

**Key measurements:**

- **Body: 19–21px / 1.65** — Matches Medium & New Yorker comfort with slightly calmer vertical rhythm for dense theoretical prose
- **Measure: 680px (`42.5rem`) max-width** — ~68–72 chars at 21px Source Serif 4 (within 45–75 optimal)
- **Paragraph spacing: 1.35em** — Generous vertical rhythm
- **Hyphens: auto** + `text-wrap: pretty` — Prevents widows/orphans

### 1.3 OpenType Features (enable via `font-variant-settings`)

```css
.body-text {
  font-variant-numeric: oldstyle-nums;     /* 1234567890 → oldstyle figures */
  font-variant-ligatures: common-ligatures contextual;
  font-feature-settings: "kern" 1, "liga" 1, "clig" 1, "calt" 1;
  hyphens: auto;
  text-wrap: pretty;
}
```

---

## 2. Color & Theme System (WCAG 2.2 AA/AAA Validated)

### 2.1 Light Mode (Default — "Papel")

| Token | Hex | Contrast vs `--bg` | Use |
|-------|-----|--------------------|-----|
| `--color-bg` | `#fffcf9` | — | Warm off-white archival sheet (matches Mosby's `#FFFCF9`) |
| `--color-bg-elevated` | `#ffffff` | — | Cards, modals, popovers |
| `--color-bg-subtle` | `#f5f0e8` | — | Callouts, inactive tabs |
| `--color-desk-bg` | `#100f0a` | — | Dark drafting desk surface on Home/Library |
| `--color-ink` | `#1a1918` | **17.17:1 (AAA)** | Primary text |
| `--color-ink-secondary` | `#3d3a36` | **11.06:1 (AAA)** | Leads, subtitles |
| `--color-ink-muted` | `#5c5751` | **6.99:1 (AA)** | Metadata, captions, footnotes |
| `--color-accent` | `#c41e3a` | **5.72:1 (AA)** | Editorial red (links, focus, active) — white text: 5.84:1 (AA) |
| `--color-accent-hover` | `#9b162d` | **8.07:1 (AAA)** | Link/button hover |
| `--color-border` | `#e6dfd5` | — | Hairline dividers (1px) |

### 2.2 Dark Mode ("Arquivo" — `.dark`)

| Token | Hex | Contrast vs `--bg` | Use |
|-------|-----|--------------------|-----|
| `--color-bg` | `#100f0a` | — | Archival charcoal (matches Mosby's `#100F0A`) |
| `--color-bg-elevated` | `#1a1915` | — | Cards, modals, drawers |
| `--color-ink` | `#f5f0eb` | **16.94:1 (AAA)** | Warm off-white text |
| `--color-ink-secondary` | `#d6d0c8` | **12.53:1 (AAA)** | Subtitles, secondary body |
| `--color-ink-muted` | `#a8a29a` | **7.58:1 (AAA)** | Metadata |
| `--color-accent` | `#e85d75` | **5.71:1 (AA)** | Luminous editorial red for dark bg |
| `--color-accent-hover` | `#f27b90` | **7.32:1 (AAA)** | Hover state |
| `--color-border` | `#2f2c26` | — | Hairline dividers |

### 2.3 Sepia Mode ("Sépia" — `.sepia`)

| Token | Hex | Contrast vs `--bg` | Use |
|-------|-----|--------------------|-----|
| `--color-bg` | `#fbf5e6` | — | Warm aged paper for long night sessions |
| `--color-bg-elevated` | `#f4ebd6` | — | Cards, drawers |
| `--color-ink` | `#2c241b` | **14.04:1 (AAA)** | Warm sepia ink |
| `--color-ink-muted` | `#635647` | **6.54:1 (AA)** | Metadata |
| `--color-accent` | `#a81831` | **6.80:1 (AA)** | Deep editorial red on sepia |
| `--color-border` | `#dfd3ba` | — | Hairline dividers |

> **Approved Visual Direction ("Atlas Dialético" v2.1):** Rather than copying Mosby's architectural filing-cabinet metaphor, we adopt an original Swiss Editorial Grid + Cartography of Ideas + Otto Neurath **ISOTYPE** visual language: 6 color-coded vertical accordion plates on desktop (horizontal bars on mobile) revealing a conceptual graph, opening into a serene reading plate with top chronological ruler, geometric hairline section minimap, animated ISOTYPE diagrams, and Focus Reading Lantern mode. **Mobile guardrail:** all inline ISOTYPE diagrams and media cards remain in normal flow with zero text overlap.

---

## 3. Layout & Reading Surface

### 3.1 Article Page Structure

```text
┌─────────────────────────────────────────────────────────────┐
│  Sticky Top Bar (minimal: logo, theme toggle, search)       │  56px
├─────────────────────────────────────────────────────────────┤
│                                                             │
│   ┌─────────────────────────────────────────────────────┐   │
│   │                  PROSE COLUMN                        │   │
│   │  max-width: 680px (720px for NYT-style density)     │   │
│   │  padding: 0 24px (mobile: 16px)                     │   │
│   │                                                     │   │
│   │  [Work Title — display-xl]                          │   │
│   │  [Author / Date / Category — caption]               │   │
│   │  [Progress bar — thin, accent color]                │   │
│   │                                                     │   │
│   │  Body text...                                       │   │
│   │                                                     │   │
│   └─────────────────────────────────────────────────────┘   │
│                                                             │
│  [Sticky TOC — right rail, appears after 2nd heading]      │
│                                                             │
└─────────────────────────────────────────────────────────────┘
```

### 3.2 Responsive Breakpoints

| Breakpoint | Prose Width | Body Size | TOC Behavior |
|------------|-------------|-----------|--------------|
| Mobile (< 640px) | 100% - 32px | 19px | Bottom sheet (swipe up) |
| Tablet (640–1024px) | 560px | 20px | Collapsible sidebar |
| Desktop (1024–1440px) | 680px | 21px | Sticky right rail |
| Wide (> 1440px) | 720px | 21px | Sticky right rail + margins |

---

## 4. Navigation & Wayfinding (Non-Intrusive)

### 4.1 Global Navigation

- **Top bar:** Logo (link to library), Search (`Cmd/Ctrl+K`), Theme toggle, Local Study Progress button ("Meu Progresso" — no login/account required)
- **No mega-menu, no dropdowns** — taxonomy lives in *Library* page and *Work TOC*
- **Breadcrumb:** Only on work pages: `Library › Category › Work › Chapter`

### 4.2 Library / Discovery (Mosby's Files-inspired)

- **Category "folders"** as color-coded cards on dark surface
- Each folder = a theoretical current (Historical Materialism, Political Economy, etc.)
- Click folder → expands to show works in that current (no page navigation)
- **Persistent tabs** on right edge for adjacent categories (Mosby's pattern)
- Search filters by: author, period, language, tag, reading time

### 4.3 In-Work Navigation

| Component | Behavior | Trigger |
|-----------|----------|---------|
| **Sticky TOC** | Right rail, highlights current section, collapses subsections | Auto-show after h2 |
| **Progress Bar** | Top of prose column, 3px, accent color | Always visible |
| **Chapter Jump** | Floating button (bottom-right), shows prev/next chapter | Scroll past 50% |
| **Minimap** | Optional (user toggle), shows document density | Settings panel |

---

## 5. Core UX Components

### 5.1 Sticky Table of Contents

```jsx
// Behavior spec
<StickyTOC
  position="right"           // Desktop: fixed right rail
  offsetTop={120}            // Below top bar + progress bar
  maxHeight="calc(100vh - 200px)"
  scrollSpy={true}           // Highlight active heading
  collapseDepth={2}          // Show h2 + h3, collapse h4+
  onItemClick={smoothScroll}
  mobile="bottom-sheet"      // Slide-up panel on mobile
/>
```

- **Visual:** Elevated surface (`--bg-elevated`), hairline border, subtle shadow
- **Typography:** `body-sm` for h2, `caption` for h3, indent 16px per level
- **Active state:** Accent color left border (3px) + bold weight
- **Scroll sync:** IntersectionObserver, debounced 100ms

### 5.2 Reading Progress Bar

```css
.progress-bar {
  position: sticky;
  top: 56px; /* below top bar */
  height: 3px;
  background: var(--accent);
  transform-origin: left;
  transform: scaleX(var(--scroll-progress, 0));
  transition: transform 0.1s linear;
  z-index: 50;
}
```

- **Desktop:** Top of prose column
- **Mobile:** Bottom of viewport (thumb-friendly)
- **Color:** `--accent` (editorial red)

### 5.3 Glossary Tooltip System

```jsx
// Data attribute approach
<GlossaryTerm term="mais-valia" definition="Valor produzido pelo trabalhador...">
  mais-valia
</GlossaryTerm>

// Behavior
- Hover (desktop): 200ms delay, appears above term, max-width 280px
- Tap (mobile): Opens bottom sheet with full definition, "Fechar" button
- Keyboard: Focus-visible shows tooltip, Esc dismisses
- Source citation: Link to "Glossário Marxista" page
```

- **Visual:** Dark surface (`#1a1a1a` light / `#f5f0eb` dark), rounded 8px, pointer
- **Typo:** `body-sm` for term, `caption` for definition
- **Preload:** Fetch glossary index on idle (`requestIdleCallback`)

### 5.4 Focus Mode (Distraction-Free)

| Element | Normal | Focus Mode |
|---------|--------|------------|
| Top bar | Visible | Hidden (reveal on hover top) |
| TOC | Sticky right | Hidden (shortcut `t` to toggle) |
| Progress bar | Top | Bottom, thinner (2px) |
| Margins | 24px | 48px (wider breathing room) |
| Font size | 21px | User preset (21/23/25px) |
| Line height | 1.6 | User preset (1.6/1.7/1.8) |
| Theme | System | Forced user choice |

**Toggle:** `F` key / button in top bar / double-tap (mobile)
**Persist:** `localStorage` only (100% local-first, zero server/account sync — LGPD/GDPR compliant)

### 5.5 Dark Mode

- **System preference** (default) + **Manual toggle** (top bar, persists)
- **Three states:** Light (`#fffcf9` bg, `#1a1918` ink) / Dark (`#100f0a` bg, `#f5f0eb` ink) / Sepia (`#fbf5e6` bg, `#2c241b` ink)
- **Transition:** 200ms cross-fade, respects `prefers-reduced-motion`
- **Images:** `filter: brightness(0.9) contrast(1.1)` in dark mode
- **Code blocks:** Syntax highlighting adapts (Shiki dual themes)

### 5.6 Annotations / Highlights

```typescript
interface Annotation {
  id: string;
  workId: string;
  chapterId: string;
  range: { start: number; end: number }; // character offsets
  color: 'yellow' | 'green' | 'blue' | 'red' | 'purple';
  note?: string;
  createdAt: Date;
  updatedAt: Date;
  isPrivate: boolean;
}
```

- **Interaction:** Select text → floating toolbar (Highlight colors + Add note)
- **Storage:** IndexedDB (100% local-first, offline, zero account/backend sync — LGPD/GDPR compliant)
- **Display:** Inline highlight + margin indicator (click to open note)
- **Export / Import:** Export Markdown + JSON (for Obsidian, Notion, Zotero or device backup) and Import JSON backup + 1-click "Clear local data"
- **Privacy:** Strictly private on the reader's own device; never transmitted to any server

---

## 6. Marxist-Specific UX Patterns

### 6.1 Theory Category System (Mosby's Folders Applied — WCAG Validated)

| Category | Folder Bg | Folder Ink (Contrast) | Light Text | Dark Text | Description |
|----------|-----------|-----------------------|------------|-----------|-------------|
| **Materialismo Histórico** | `#b91c2e` (Crimson) | `#ffffff` (6.43:1 AA) | `#b91c2e` | `#f27b90` | Base/structure, modes of production |
| **Economia Política** | `#1e40af` (Cobalt) | `#ffffff` (8.72:1 AAA) | `#1e40af` | `#60a5fa` | Capital, value, crisis theory |
| **Filosofia & Dialética** | `#eab308` (Ochre) | `#100f0a` (10.00:1 AAA) | `#925408` | `#facc15` | Contradiction, totality, negation |
| **História & Movimentos** | `#0c6b58` (Deep Teal) | `#ffffff` (6.44:1 AA) | `#0c6b58` | `#34d399` | Revolutions, parties, internationals |
| **Teoria Crítica** | `#581e70` (Deep Plum) | `#ffffff` (11.45:1 AAA) | `#581e70` | `#c084fc` | Frankfurt School, hegemony, ideology |
| **Questão Nacional/Colonial** | `#b53a14` (Terracotta) | `#ffffff` (5.87:1 AA) | `#b53a14` | `#fb923c` | Imperialism, anti-colonialism |

- Each category = an interactive **Swiss Accordion Plate** (`AtlasAccordionHome`) on desktop (horizontal collapsible bar on mobile) revealing an interactive conceptual graph and curated works
- Color appears on: accordion plate, chronological ruler progress bar, active minimap/timeline dot, ISOTYPE diagrams, and category badges
- **Consistent semantic color** builds spatial memory across the site without overwhelming the reading sheet

### 6.2 Citation & Apparatus

- **Footnotes:** Popup on hover/tap (Standard Ebooks pattern) — no scroll jump
- **Marginalia:** Historical notes, editor comments in aside (lighter ink)
- **Parallel texts:** Original language toggle (Português / Original) for key works
- **Apparatus bar:** Bottom of work page — edition info, translation notes, source

### 6.3 Study Tracks by Profile & Knowledge Graph (Obsidian-style)

- **Multi-profile tracks (`/trilhas/`):**
  - **Total Beginners:** "Primeiros Passos no Marxismo" (zero prior background)
  - **Short Sessions (Little Time):** "Estudo em Pílulas — 15 min/dia" (focused micro-chapters)
  - **Intermediate:** "Guia para Ler O Capital Vol. 1", "Estado e Revolução"
  - **Advanced:** "Teoria Crítica & Hegemonia", "Marxismo Latino-Americano"
- **Self-referenced content graph:** every content file declares `pre_requisitos`, `proximo_topico`, `conceitos_chave`, and `relacionados`, generating automatic **backlinks** at build time plus both a **Local Graph** (per page) and a **Global Knowledge Graph (`/mapa-do-conhecimento/`)** color-coded by the 6 Atlas Dialético categories and highlighting locally completed nodes.
- **Progress tracking:** Chapter-level & track-level completion saved locally (`IndexedDB` + `localStorage`, no login), time estimates, and prerequisite checkmarks ("✓ já concluído").
- **Export:** Syllabus as Markdown/PDF for study groups.

---

## 7. Technical Implementation Checklist

### 7.1 CSS Architecture

```css
/* tokens.css — Design Tokens (CSS Custom Properties) */
:root {
  /* Type Scale */
  --step--2: clamp(0.75rem, 0.72rem + 0.15vw, 0.85rem);  /* caption */
  --step--1: clamp(0.875rem, 0.84rem + 0.18vw, 1rem);    /* body-sm */
  --step-0: clamp(1rem, 0.96rem + 0.2vw, 1.125rem);       /* body-md */
  --step-1: clamp(1.1875rem, 1.14rem + 0.24vw, 1.3125rem); /* body-lg = 21px */
  --step-2: clamp(1.5rem, 1.42rem + 0.4vw, 1.75rem);      /* display-sm */
  --step-3: clamp(2rem, 1.85rem + 0.75vw, 2.5rem);        /* display-md */
  --step-4: clamp(3rem, 2.7rem + 1.5vw, 4rem);            /* display-lg */
  --step-5: clamp(4rem, 3.5rem + 2.5vw, 6rem);            /* display-xl */

  /* Line Heights */
  --lh-tight: 1.05;
  --lh-snug: 1.25;
  --lh-normal: 1.5;
  --lh-reading: 1.65;        /* Body text (19-21px) */
  --lh-loose: 1.8;

  /* Measure */
  --measure-narrow: 38rem;   /* 608px - Tablet */
  --measure-optimal: 42.5rem;/* 680px - Desktop */
  --measure-wide: 45rem;     /* 720px - Wide */

  /* Spacing Scale (4px base) */
  --space-1: 4px;  --space-2: 8px;  --space-3: 12px;
  --space-4: 16px; --space-5: 24px; --space-6: 32px;
  --space-7: 48px; --space-8: 64px; --space-9: 96px;
}
```

### 7.2 Font Loading Strategy (Self-Hosted Variable Fonts)

```html
<!-- Preload critical self-hosted OFL fonts -->
<link rel="preload" as="font" type="font/woff2" crossorigin
  href="/fonts/source-serif-4-variable.woff2">
<link rel="preload" as="font" type="font/woff2" crossorigin
  href="/fonts/fraunces-variable.woff2">
<link rel="preload" as="font" type="font/woff2" crossorigin
  href="/fonts/ibm-plex-sans-latin-400.woff2">
<link rel="preload" as="font" type="font/woff2" crossorigin
  href="/fonts/ibm-plex-mono-latin-400.woff2">

<!-- font-display: swap in @font-face -->
```

### 7.3 Performance Targets

| Metric | Target |
|--------|--------|
| LCP (article page) | < 2.0s |
| CLS | < 0.05 |
| FID / INP | < 100ms |
| Font load (FOUT) | < 500ms |
| TOC hydrate | < 100ms |

---

## 8. Accessibility (WCAG 2.2 AA+)

- **Contrast:** >= 14:1 body text across all 3 themes (AAA), >= 4.5:1 links/UI/categories (AA), verified mathematically via W3C formula
- **Focus visible:** 2px solid `--color-focus` + 3px offset on all interactive elements
- **Reduced motion:** Respect `prefers-reduced-motion` — disable 3D folder tilts, scroll reveals, view transition morphs, and smooth-scroll while keeping focus rings intact
- **Text resize:** 200% zoom without horizontal scroll; `rem`-based fluid scale handles this
- **Screen readers:** Semantic HTML (`<article>`, `<nav>`, `<aside>`, `<main>`), ARIA labels on icon buttons, unique IDs per glossary/footnote popover (`useId()`), live region for progress
- **Keyboard:** `Tab` order logical, `Esc` closes modals/tooltips/drawers, `F` toggles focus mode, `T` toggles TOC, `Cmd/Ctrl+K` opens search
- **Language:** `lang="pt-BR"` on root, `lang` attribute on foreign phrases/quotes

---

## 9. Benchmark Comparison Table

| Feature | Medium | NYTimes | New Yorker | Marxists.org | Standard Ebooks | **Our Target** |
|---------|--------|---------|------------|--------------|-----------------|----------------|
| Body size | 21px | 20px | 21px | 1.25em (~20px) | 1em (user) | **21px** |
| Line height | 1.58 | 1.5 | 1.4 | 2.0 (too loose) | 1.5 | **1.65** |
| Measure | ~680px | 600px | 720px | ~90% viewport | ~600px | **680px** |
| Font | Charter/Georgia | Imperial/Georgia | Caslon | Times/Georgia | System serif | **Source Serif 4** |
| Dark mode | ✅ | ✅ | ❌ | UserCSS only | ✅ (ereader) | **✅ System + Manual** |
| Sticky TOC | ✅ | ❌ | ❌ | ❌ | ❌ | **✅ Right rail** |
| Progress bar | ✅ | ❌ | ❌ | ❌ | ✅ (ereader) | **✅ Top + bottom** |
| Glossary tooltip | ❌ | ❌ | ❌ | ❌ | Popup footnotes | **✅ Hover/Tap** |
| Focus mode | ❌ | ❌ | ❌ | ❌ | ❌ | **✅ Full** |
| Annotations | Highlights | ❌ | ❌ | ❌ | Bookmarks | **✅ Highlights + Notes** |
| Category nav | Tags | Sections | Departments | Basic menu | N/A | **✅ Color folders** |
| Footnotes | ❌ | Links | Links | Links | **Popup** | **✅ Popup** |
| Hyphenation | ❌ | ✅ | ✅ | ✅ | ✅ | **✅ Auto + pretty** |

---

## 10. Actionable Recommendations for @ui

### Phase 1 — Reading Core (Week 1–2)

1. **Implement type scale** with CSS custom properties + `clamp()` fluid sizing
2. **Build article layout**: 680px prose column, 19–21px/1.65 body, Source Serif 4, dossier sheet + discrete right-edge vertical tabs
3. **Add theme system**: Light/Dark/Sepia with localStorage persistence
4. **Progress bar**: Top of prose column, 3px accent, sticky
5. **Focus mode**: Toggle (`F` key), hides chrome, widens margins

### Phase 2 — Navigation & Wayfinding (Week 2–3)

6. **Sticky TOC component**: Right rail, scroll-spy, collapsible, mobile bottom sheet
7. **Library page**: Mosby's-inspired color-coded category folders
8. **Chapter jump**: Floating button, prev/next, keyboard (`j`/`k`)
9. **Search**: Cmd+K global, filter by category/author/time

### Phase 3 — Scholar Tools (Week 3–4)

10. **Glossary tooltip**: Hover/tap, preloaded index, source links
11. **Popup footnotes**: Standard Ebooks pattern, no scroll jump
12. **Study Progress & Annotations (Local-First):** Reading progress + highlights + notes in `localStorage`/`IndexedDB` (no login), Export/Import JSON & MD, 1-click clear local data
13. **Parallel texts**: Language toggle for bilingual editions

### Phase 4 — Polish & Polish (Week 4–5)

14. **Reading lists / syllabi**: Curated paths, progress tracking
15. **Performance audit**: Font loading, CLS, LCP optimization
16. **Accessibility audit**: Screen reader, keyboard, contrast, zoom
17. **Design tokens export**: Figma variables, Tailwind config, DESIGN.md

---

## 11. Canonical Design Tokens Reference

> **Fonte única da verdade:** Todos os tokens finais (temas `Papel`, `Arquivo` e `Sépia`, 6 categorias validadas WCAG 2.2 AA/AAA, tipografia 19–21px, sombras, motion e layout de folha de dossiê) estão centralizados em [`design-tokens.json`](./design-tokens.json) (v2.0) e especificados em [`DESIGN_DIRECTION.md`](./DESIGN_DIRECTION.md) (v2.0). Não duplicar valores divergentes fora desse arquivo.

---

## 12. References & Sources

1. **Mosby's Files** — Tubik Studio case study, Dokle analysis, DESIGN.md (plugin87/ux-ui-agent-skills)
2. **Medium** — opendesignmd.com, beaconfrontier.com, savvy/plugins case study
3. **The New Yorker** — shadcn.io/design/newyorker, webdesignhot.com/design.md/newyorker
4. **NYTimes** — brands.nickharty.com/new-york-times, shadcn.io/design/nytimes
5. **Marxists.org** — Reddit discussions, ArkansasWorker UserCSS, MARX-EBOOKS works.css
6. **Standard Ebooks** — Manual of Style (typography, CSS), GitHub gist book.css
7. **Typography Research** — USWDS, NNGroup, designer-daily.com, kickpoint.ca

---

*Report updated and unified with `DESIGN_DIRECTION.md` v2.0 and `design-tokens.json` v2.0 — December 2026*
