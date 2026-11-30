# UI/UX AUDIT & DESIGN TRANSFORMATION PLAN — CAMPUSFIXIT

**Date:** November 30, 2026  
**Auditor Roles:** Senior Product Designer, UX Architect, Frontend Engineer, Motion Designer, Accessibility Specialist  
**Design Direction:** Forest Green Institutional Modernism (Linear-precision, Stripe-clarity, Apple-motion, Airbnb-responsive)

---

## 1. Executive Summary & Inventory

An end-to-end audit was conducted across the 14 App Router routes, global stylesheets, navigation shells, modal dialogs, and component primitives in CampusFixIt.

### Route Inventory
| Route Path | Current Purpose | Current UX Deficiencies | Planned Polish |
| :--- | :--- | :--- | :--- |
| `/` | Landing / Overview | Good hero & metrics, but lacks quick search & contextual role actions. | Add instant Command Palette trigger (`⌘K`), refine typography hierarchy, and smooth feature carousel. |
| `/(public)/login` | Multi-provider Authentication | Functional demo persona cards, but could benefit from smoother tab transitions and enhanced keyboard focus rings. | Polish input states, card borders, and add seamless demo role activation. |
| `/(public)/privacy` | Statutory Privacy Notice | Static text document. | Improve readability with semantic typography tokens and side navigation anchors. |
| `/(app)/report/new` | 4-step Universal Wizard | Great camera/drop-zone, but step progression animation is missing and building selection can be made searchable. | Add smooth step enter/exit transitions, keyboard shortcut hints, copyable ticket badge, and tactile review card. |
| `/(app)/my-reports` | Student Report History | Card layout is functional, but lacks instant search filter, status pills, and empty-state guidance. | Modernize report card aesthetics, add search & status filter chips, and responsive list view. |
| `/(app)/reports/[id]` | Ticket Detail & Timeline | Real database data hooked up, but action buttons (Verify, Assign, Reopen) need prominent contextual grouping and confirmation dialogs. | Enhance before/after photo slider, add interactive timeline animations, and clear role-scoped action toolbars. |
| `/(app)/staff/tasks` | Maintenance Task Console | Functional list, but needs compact operational card styling, due date indicators, and 1-tap AFTER photo resolution dialog. | Modernize task cards, add overdue badges, and streamline 1-tap photo verification. |
| `/(app)/admin` | Department Admin Triage | Clean KPI cards, but lacks quick triage table and technician workload glance. | Add compact queue tables, SLA status gauges, and instant filter shortcuts. |
| `/(app)/admin/reports` | Master Reports Directory | Comprehensive table, but needs collapsible row expansion, smooth pagination transitions, and mobile card transformation. | Transform wide table into compact touch cards on screens $<768\text{px}$, refine desktop table headers and row hover states. |
| `/(app)/admin/analytics`| Operational Analytics & Trends | Recharts charts present, but needs clean date-range picker, accessible chart summaries, and CSV download progress feedback. | Refine palette contrast, add summary metrics, and accessible data descriptions. |
| `/(app)/admin/settings` | Master Data & Role Admin | Tabs for users, departments, locations, categories. | Add search filter per tab, inline status toggles, and modal dialogs for new records. |
| `/(app)/community` | Campus Discussion Feed | Functional feed, but card actions and photo galleries need microinteraction polish and mobile swipe affordance. | Enhance like button heart animation, photo gallery lightbox, and author role badges. |
| `/(app)/community/create`| Author Community Post | Form works, but lacks drag-and-drop feedback and image thumbnail reordering. | Align with report photo uploader, add inline character counts, and clear category chips. |
| `/(app)/community/[id]`| Post Details & Comments | Displays post and comments, but needs threaded reply affordance and author role highlights. | Polish comment input with auto-expanding textarea, action tooltips, and real-time like sync. |

---

## 2. Global Design System Foundations

### 2.1 Color Palette & Semantic Tokens
- **Primary Brand:** `#26734D` (Deep Campus Forest Green) with hover `#1D5C3D` and active `#15472E`.
- **Accent Muted:** `#A3B18A` (Sage Eco Accent).
- **Background Light:** `#F7F8F4` (Warm Institutional Alabaster); Card Surface: `#FFFFFF`.
- **Background Dark:** `#111813` (Deep Pine Night); Elevated Surface: `#202B23`.
- **Status Colors:**
  - Submitted: `#68746B` (Neutral Slate)
  - Verified: `#26734D` (Brand Green)
  - Assigned: `#5685A5` (Steel Blue)
  - In Progress: `#C18A32` (Amber Warmth)
  - Resolved: `#26845A` (Emerald Success)
  - Closed: `#4A564D` (Muted Charcoal)
  - Rejected: `#CC514D` (Ruby Crimson)

### 2.2 Typography Hierarchy
- Primary Font: `Inter`, system fallback `-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto`.
- Headings: `Plus Jakarta Sans` or `Inter` semi-bold/bold.
- Hierarchy:
  - Page Titles: `text-2xl sm:text-3xl font-bold tracking-tight text-foreground`
  - Section Titles: `text-lg font-semibold text-foreground`
  - Card Titles: `text-sm font-semibold text-foreground`
  - Body: `text-sm font-normal text-foreground leading-relaxed`
  - Secondary/Caption: `text-xs font-medium text-muted-foreground`
  - Metric Numbers: `font-mono text-2xl font-bold tracking-tight text-foreground`

### 2.3 Centralized Motion Timing & Curves
- Fast Micro-feedback (buttons, toggles): `120ms cubic-bezier(0.16, 1, 0.3, 1)`
- Component Transitions (cards, dropdowns): `200ms cubic-bezier(0.16, 1, 0.3, 1)`
- Layout Shifts (sidebar, drawers): `280ms cubic-bezier(0.2, 0, 0, 1)`
- Reduced Motion: `@media (prefers-reduced-motion: reduce) { * { transition-duration: 0.01ms !important; animation-duration: 0.01ms !important; } }`

---

## 3. Implementation Plan & Work Phases

1. **Stage B: Design System Tokens & Motion CSS**
   - Inject refined motion curves, button variants, focus rings, and elevation shadows into `globals.css`.
2. **Stage C: Modern Collapsible Sidebar & Command Palette (`⌘K`)**
   - Rebuild `AppShell.tsx` with collapsible sidebar state (expanded 256px $\to$ collapsed 68px), keyboard shortcut palette (`Ctrl+K`/`Cmd+K`), notification popover, and seamless mobile drawer.
3. **Stage D: Core Workflows Polish**
   - Refine `/report/new` with smooth step progression and tactile confirmation card.
   - Refine `/reports/[id]` with high-fidelity photo gallery slider, interactive timeline, and action toolbar.
   - Refine `/admin/reports` with mobile card adaptation and desktop table ergonomics.
4. **Stage E: Community & Dashboards Polish**
   - Refine `/community` with animated likes, author badges, and responsive media viewer.
   - Polish `/staff/tasks` and `/admin` dashboards.
5. **Stage F & G: Verification & Final Report**
   - Run Vitest, typecheck, build, and produce `docs/UI_UX_IMPLEMENTATION_REPORT.md`.
