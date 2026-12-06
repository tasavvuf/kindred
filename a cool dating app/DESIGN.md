# UI & Design System Specification (Hinge-Inspired Editorial Dating App)

## 1. Core Aesthetic & Anti-AI Guardrails (STRICT)
Build a calm, tactile, editorial mobile-first dating interface modeled directly after Hinge.

**STRICTLY FORBIDDEN (Never generate these):**
- NO gradients anywhere (no purple-to-pink buttons, no mesh backgrounds, no gradient text).
- NO glassmorphism (`backdrop-blur` cards), neon glows, or colored drop shadows.
- NO dark mode by default. This is a warm, daylight, editorial light-mode app.
- NO generic SaaS dashboard layouts, sidebars, hero banners, or multi-column desktop grids.
- NO flashy badges, confetti spam, "AI-powered" sparkles, or excessive emojis in UI labels.
- NO pure `#000000` black or harsh `#000` borders.

**REQUIRED PRODUCT FEEL:**
- **Mobile-first viewport:** Even on desktop web, center the app inside a clean mobile shell (`max-w-[430px] mx-auto min-h-screen bg-[#F7F5F2] border-x border-[#E8E5E0]`) so it feels like a native iOS app.
- **90/10 Color Rule:** At least 90% of every screen must be warm whites, soft stone neutrals, and charcoal ink. Accent color (Aubergine) is reserved strictly for primary CTAs, active toggles, and the Like action.
- **Flat & Hairline Elevation:** Separate cards with `1px solid #EBE7E2` borders and generous whitespace rather than heavy `shadow-lg` drop shadows.

---

## 2. Exact Design Tokens (Tailwind / CSS Variables)

### Colors
- `--bg-canvas`: `#F7F5F2` (Warm off-white page background behind cards)
- `--bg-surface`: `#FFFEFD` (Pure warm white for prompt cards, modals, and bottom bar)
- `--bg-subtle`: `#EFECE8` (Soft pebble neutral for input fields, vitals pills, received chat bubbles)
- `--border-hairline`: `#E6E2DC` (1px dividers and card outlines)
- `--text-primary`: `#1A1A1A` (Warm charcoal ink — primary text & headings)
- `--text-secondary`: `#484848` (Stone gray — vitals, timestamps, secondary labels)
- `--text-muted`: `#7A7A7A` (Muted gray — placeholders, inactive tab icons)
- `--accent-primary`: `#67295F` (Aubergine — primary buttons, heart icon, active toggles, sent chat bubbles)
- `--accent-hover`: `#521F4B` (Deep plum — button hover/pressed state)
- `--accent-tint`: `#F4ECF3` (Very soft lilac wash — subtle highlight for liked prompt previews)
- `--status-danger`: `#D45847` (Muted coral — destructive actions, unmatch, error states)
- `--status-active`: `#097270` (Muted kelp green — online/verified dot)

### Typography (Google Fonts — Free Open-Source Equivalents)
- **Editorial Serif (`font-serif`):** `Newsreader` (weights 400, 500, 600).
  - Used for: Prompt answers (`24px`, `leading-[1.28]`, `tracking-[-0.015em]`), onboarding headlines (`28px`), and screen titles.
- **UI Sans (`font-sans`):** `Plus Jakarta Sans` (weights 400, 500, 600, 700).
  - Used for: Profile name (`22px` bold), prompt questions (`13px` semibold), vitals strip (`14px` medium), buttons (`15px` semibold), and chat messages (`15px` regular).

### Radius & Spacing
- **Photo & Prompt Cards:** `rounded-[14px]`
- **Buttons & Inputs:** `rounded-full` for primary pill CTAs; `rounded-[12px]` for text inputs and filter rows.
- **Floating Action Buttons (Heart / X):** `rounded-full` (`48px x 48px` for Pass X, `42px x 42px` for item Heart).
- **Card Stack Spacing:** `14px` vertical gap between alternating photos and prompts; `16px` horizontal screen padding.

---

## 3. Screen-by-Screen Layout Specifications

### A. App Shell & Bottom Navigation
- Fixed bottom bar (`h-[64px]`, `bg-[#1A1A1A]` or `#FFFEFD` with `border-t border-[#E6E2DC]`).
- 4 clean monochrome icons (`lucide-react`, `strokeWidth={1.75}`, `22px`) without cluttered text labels underneath:
  1. **Discover** (`Compass` or custom monogram)
  2. **Likes You** (`Heart` with a small `#67295F` numeric badge if pending likes > 0)
  3. **Matches / Chat** (`MessageCircle`)
  4. **Profile** (`User`)

### B. Discover Screen (Vertical Scrolling Profile)
- **Sticky Top Header (`h-[56px]`, `bg-[#F7F5F2]/95`):**
  - Left: Candidate's First Name (`22px` bold `#1A1A1A`) + subtle verified icon if applicable.
  - Right: `RotateCcw` (Undo skip, free) + `SlidersHorizontal` (Free Filters & Dealbreakers drawer) + `MoreHorizontal` (Report/Block).
- **Profile Content Flow (Single vertical scroll column):**
  1. **Photo 1:** Full-width `aspect-[4/5]` `object-cover` `rounded-[14px]`, relative container with a floating circular **Heart button** (`bg-[#FFFEFD]`, `text-[#67295F]`, `shadow-sm`, `border border-[#E6E2DC]`) pinned `bottom-3 right-3`.
  2. **Vitals Strip Card:** White card (`bg-[#FFFEFD]`, `rounded-[14px]`, `border border-[#E6E2DC]`).
     - Top row: Horizontally scrollable compact strip separated by `1px` vertical dividers (`Age`, `Height`, `Location/Distance`, `Gender`).
     - Stacked list rows underneath with `1px` horizontal hairline dividers and `16px` monochrome icons: `Dating Intention`, `Family Plans`, `Drinking`, `Smoking`, `Education`.
  3. **Prompt Card 1:** White card (`bg-[#FFFEFD]`, `p-6`, `pb-14`, `rounded-[14px]`, `border border-[#E6E2DC]`).
     - Prompt question in `13px` semibold `#484848` at top.
     - Prompt answer in `24px` `Newsreader` serif `#1A1A1A` below.
     - Floating circular **Heart button** pinned `bottom-3 right-3`.
  4. **Alternating Rhythm:** Photo 2 → Prompt 2 → Photo 3 → Photo 4 → Prompt 3 → Photos 5–6.
- **Persistent Pass Button:** Floating circular **X button** (`52px x 52px`, `bg-[#FFFEFD]`, `text-[#1A1A1A]`, `border border-[#E6E2DC]`, `shadow-md`) pinned `bottom-[80px] left-4` so the user can pass at any scroll depth.

### C. Item-Level Like Bottom Sheet (Triggered on tapping any Heart)
- Smooth slide-up sheet (`rounded-t-[24px]`, `bg-[#FFFEFD]`) over a dimmed `bg-black/45` backdrop.
- Displays a compact preview of the exact photo or prompt card tapped.
- Single clean text input (`bg-[#F7F5F2]`, `rounded-[12px]`, placeholder `"Add a comment..."`, max 300 chars).
- Full-width pill CTA button: `"Send Like"` (`bg-[#67295F]`, `text-[#FFFEFD]`, `h-[48px]`, `rounded-full`).
- Subtle `"Cancel"` text button below.

### D. Free Filters & Dealbreakers Drawer
- Full-height slide-over sheet (`bg-[#FFFEFD]`).
- Grouped list rows separated by `1px solid #ECEAE5`:
  - `Looking for`, `Age range` (dual-thumb slider), `Maximum distance` (slider), `Dating intentions`, `Height`, `Family plans`, `Drinking`, `Smoking`.
- Tapping a filter opens its options along with a clean iOS-style toggle switch labeled **"Dealbreaker"** (`#67295F` when active, `#D6D2CC` when off).
- No lock icons, no paywall banners—every filter is interactive by default.

### E. "Likes You" Tab (Unblurred Free Grid)
- Header: `"Likes You"` in `28px` `Newsreader` serif + clean horizontal sort pills (`Recent`, `Nearby`, `Last Active`).
- 2-column responsive grid of incoming likes (never blurred).
- Each card shows: Sender's primary photo, First Name & Age, and a subtle `#F4ECF3` pill quoting the exact prompt/photo they liked + their comment.
- Tapping a card opens their full profile with two clear actions at the bottom: **X (Dismiss)** and **Match** (`#67295F` pill).

### F. Matches & Chat Screen
- **Match List:** Horizontal row of new matches (unmessaged) with circular avatars at top; vertical list of active conversations below with hairline dividers and subtle unread dot (`#67295F`).
- **Chat Thread:**
  - Pinned context card at the top of the conversation showing the original liked prompt/photo and opening comment (`bg-[#F4ECF3]`, `rounded-[12px]`, `p-3`).
  - Sent messages: `bg-[#67295F] text-[#FFFEFD] rounded-[18px] rounded-br-[4px]`.
  - Received messages: `bg-[#EFECE8] text-[#1A1A1A] rounded-[18px] rounded-bl-[4px]`.
  - Minimal bottom composer bar with `rounded-full` input and clean send icon.

### G. Onboarding Flow (4-Step Wizard)
- Full-screen `#FFFEFD` canvas with a thin `2px` progress bar (`#1A1A1A` fill on `#E6E2DC` track) at the very top.
- Large `28px` `Newsreader` serif question at the top-left (e.g., *"What's your dating intention?"*).
- Minimal bottom-bordered text inputs or selectable bordered list rows (`border-[#1A1A1A]` when selected).
- Floating circular `ArrowRight` next button (`52px`, `bg-[#67295F]`, `text-white`) anchored at bottom-right.

---

## 4. Interaction & Motion Rules
- Use subtle, physical transitions (`150ms–220ms ease-out`):
  - Tapping a Heart scales it gently (`active:scale-95`).
  - Passing a profile slides the card smoothly out to the left and fades the next profile in from slightly below (`translateY(12px)` -> `0`).
  - Bottom sheets slide up smoothly without bouncy spring overshoot.
- Include realistic, tasteful skeleton loaders (`bg-[#EAE6E0] animate-pulse`) while fetching feeds.