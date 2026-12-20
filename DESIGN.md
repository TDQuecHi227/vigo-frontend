# ViGo Design System & UI Specifications

> **Source**: Extracted from Stitch Project `ViGo` (`projects/12662406915025948622`) & synchronized with `src/index.css` Tailwind v4 `@theme` tokens.  
> **Design Theme**: *Collaborative Travel Canvas*  
> **Platform Target**: React + TypeScript + Vite (Desktop First, Responsive)  
> **Architecture Status**: Confirmed & Aligned with User Decisions (Updated 2026-12-07)

---

## 1. Overview & Brand Identity

**ViGo** is a real-time collaborative travel planning platform designed to unite spontaneous discovery with structured schedule mapping. The brand voice balances wanderlust optimism with the focused spatial utility of modern productivity canvases.

* **Unified Brand Identity**: The platform name is **ViGo** across all screens (the public marketing landing page previously labeled "Wanderly" in Stitch is unified to **ViGo**).
* **Language & Localization**: **100% Tiếng Việt** across all interfaces, landing pages, modals, and workspaces.
* **Aesthetic**: Modern Productive Minimalism with Tactile Micro-interactions.
* **Canvas-Centric Workspaces**: High-density 3-pane architecture prioritizing content clarity, real-time group consensus, and drag-and-drop mechanics.
* **Warm Coral & Teal Balance**: Saturated coral-red (`#FF5A5F`) anchors primary CTAs, brand focus, and active states; deep teal (`#00A699`) grounds timeline routes, map pins, and group consensus; vivid orange (`#FC642D`) highlights key badges and attention cues.
* **Micro-Precision Finishes**: 1px subtle hairline boundaries (`#EBEBEB` / `#DDDDDD`), floating frosted headers, low-profile reaction dock pills, and vibrant user avatar presence markers.

---

## 2. Color Palette & Design Tokens (Light Mode — `src/index.css`)

All design tokens are defined as CSS custom properties in `:root` and exposed to Tailwind v4 via `@theme inline` in `src/index.css`.

### Brand Palette (Primary, Secondary & Accent)
| CSS Variable | Tailwind v4 Token | Hex Code | Usage |
|---|---|---|---|
| `--color-primary` | `primary` | `#FF5A5F` | Primary brand color, main CTAs, active states, primary focus |
| `--color-primary-hover` | `primary-hover` | `#D9363E` | Hover state for primary buttons and actions |
| `--color-primary-active` | `primary-active` | `#B8252D` | Active/pressed state for primary actions |
| `--color-primary-soft` | `primary-soft` | `#FFF0F1` | Soft coral background tints, active pill highlights |
| `--color-secondary` | `secondary` | `#00A699` | Timeline pin markers, route lines, map overlays, consensus actions |
| `--color-secondary-hover` | `secondary-hover` | `#007A70` | Hover state for secondary teal actions |
| `--color-secondary-soft` | `secondary-soft` | `#E6F7F6` | Soft teal background badges, Smart Dropzone active highlights |
| `--color-accent` | `accent` | `#FC642D` | Highlight badges, live attention cues, featured callouts |

### Auth & Social Utility Colors (Stitch Auth Standard)
| Token Name | Hex Code | Usage |
|---|---|---|
| `auth-link-blue` | `#1E6FD9` | Auth modal submit button text, Auth links ("Quên mật khẩu", "Đăng ký"), Auth focus rings |
| `fb-blue` | `#1877F2` | Social login button (Facebook) |

### Neutrals, Canvas & Surfaces
| CSS Variable | Tailwind v4 Token | Hex Code | Usage |
|---|---|---|---|
| `--bg-page` | `page` (`bg-page`) | `#FFFFFF` | Foundational app page canvas background |
| `--bg-surface` | `surface` (`bg-surface`) | `#F7F7F7` | Secondary workspace surface, segmented control wells, input field backgrounds, info panels |
| `--bg-card` | `card` (`bg-card`) | `#FFFFFF` | Primary card surfaces, modals, popovers, dropdowns |
| `--border-default` | `border-default` | `#DDDDDD` | Standard 1px card, input, and container structural borders |
| `--border-subtle` | `border-subtle` | `#EBEBEB` | Subtle inner dividers, hairline section separators |
| `backdrop-dim` | — | `rgba(17, 17, 17, 0.65)` | Full-viewport backdrop for centered dialog modals |

### Typography Colors
| CSS Variable | Tailwind v4 Token | Hex Code | Usage |
|---|---|---|---|
| `--text-primary` | `ink-primary` (`text-ink-primary`) | `#222222` | Primary headlines, titles, body copy, active button text |
| `--text-secondary` | `ink-secondary` (`text-ink-secondary`) | `#717171` | Secondary metadata, timestamps, subtitles, inactive states |
| `--text-muted` | `ink-muted` (`text-ink-muted`) | `#B0B0B0` | Input field placeholder text, disabled/muted labels |

### Semantic & Consensus Colors
| State | Text / Icon (`--status-*`) | Surface (`--status-*-bg`) | Tailwind v4 Tokens | Usage |
|---|---|---|---|---|
| **Consensus Reached / Success** | `#1E8E3E` | `#E8F5E9` | `success` / `success-bg` | Approved votes, completed items, verified badge |
| **Voting In-Progress / Warning** | `#B26A00` | `#FFF4E5` | `warning` / `warning-bg` | Active voting progress, pending tasks |
| **Danger / Error** | `#C13515` | `#FDECEA` | `error` / `error-bg` | Destructive actions, validation error states |
| **Informational / Transit** | `#1A73E8` | `#E8F0FE` | `info` / `info-bg` | Informational chips, security tag backgrounds, transit notices |

---

## 3. Typography & Font Hierarchy

* **Font Family**: `'Source Sans 3', 'Source Sans Pro', sans-serif`
* **Icons**: Google Material Symbols Outlined (`material-symbols-outlined`)

### Type Scale Specification
| Style Name | Font Size | Line Height | Weight | Letter Spacing | Applied To |
|---|---|---|---|---|---|
| `display-hero` | `40px` | `48px` | `800` (ExtraBold) | `-0.025em` | Marketing landing page hero titles |
| `display-lg` | `30px` | `38px` | `700` (Bold) | `-0.025em` | Primary workspace titles, trip banners |
| `headline-lg` | `24px` | `32px` | `700` (Bold) | `-0.02em` | Modal titles, trip card titles, section headers |
| `headline-md` | `18px`–`20px` | `26px`–`28px` | `700` / `600` | `-0.015em` | Itinerary day headers, column section titles |
| `headline-sm` | `16px` | `24px` | `700` / `600` | `-0.01em` | Location place titles, poll card headers |
| `body-lg` | `15px`–`16px` | `24px`–`26px` | `500` / `400` | `0` | Editorial descriptions, introductory notes |
| `body-md` | `14px` | `20px`–`22px` | `500` / `400` | `-0.01em` | Standard interface copy, input values, vote details |
| `body-sm` | `13px` | `18px` | `400` | `0` | Secondary notes, disclaimers, address snippets |
| `label-md` | `12px`–`13px` | `16px`–`18px` | `600` (SemiBold) | `0.01em`–`0.02em` | Input field labels, button tags, category chips |
| `label-sm` | `11px` | `14px` | `700` (Bold) | `0.04em` (Caps) | Security tags, date range chips, metadata badges |
| `badge-micro` | `10px` | `12px` | `800` (ExtraBold) | `0` | Micro counter badges, avatar count pills |

---

## 4. Spacing, Sizing & Grid Rhythm

The spatial system is based on an **8px base grid** with **4px micro-increments**.

### Spacing Scale
* `space-micro`: `4px` (`0.25rem`) — Micro icon gaps, badge paddings
* `space-sm`: `8px` (`0.5rem`) — Gap between tight list items, icon-to-label spacing
* `space-md`: `12px` (`0.75rem`) — Inner card element spacing, avatar stack spacing
* `space-lg`: `16px` (`1rem`) — Standard component padding, input field rhythm
* `space-xl`: `24px` (`1.5rem`) — Modal padding, section separation
* `space-2xl`: `32px` (`2rem`) — Major workspace section gap
* `gutter-desktop`: `24px` (`1.5rem`)
* `margin-desktop`: `48px` (`3rem`)

### Layout Architecture: 3-Pane Canvas Model (Desktop $\ge$ 1280px)
* **Left Sidebar (224px / `w-56`)**:
  * Collapsible fixed navigation rail.
  * Trip scopes, day breakdown (Day 1, Day 2...), budget overview, support footer.
* **Center Workspace (`col-span-7`)**:
  * Fluid itinerary builder and content stream.
  * Universal Omnibox location search bar, exploration recommendation carousel, sequenced time-slotted day cards.
* **Right Panel (`col-span-5`)**:
  * Sticky collaborative dock with segmented controls:
    * **"Thảo luận" (Polls & Voting)**: Houses the pinned "Smart Dropzone", active comparison cards, voter avatar stacks, and consensus commit CTAs.
    * **"Bản đồ" (Map)**: Interactive route preview, location pins, and distance metrics.

### Responsive Breakpoints
* **Desktop ($\ge$ 1280px)**: 3-column independent scrolling canvas.
* **Tablet (768px – 1279px)**: Left sidebar collapses into an off-canvas drawer; center workspace and right collab pane split `60% / 40%`.
* **Mobile (< 768px)**: Single column stream with bottom navigation switching between Lịch trình (Itinerary), Biểu quyết (Voting), and Bản đồ (Map).

---

## 5. Border Radius, Elevation & Depth

### Border Radius Hierarchy
* `rounded-sm`: `4px` (`0.25rem`) — Checkboxes, micro status tags.
* `rounded-md`: `8px` (`0.5rem`) — Secondary buttons, dropdown items, image thumbnails.
* `rounded-lg`: `12px` (`0.75rem`) — Input fields, inner notification cards, autocomplete items.
* `rounded-xl`: `16px` (`1rem`) — Itinerary place cards, voting cards, info panels.
* `rounded-2xl`: `24px` (`1.5rem`) — Modal dialog cards (Login, Sign-up, Password reset).
* `rounded-full`: `9999px` — CTA buttons, avatar rings, category filter pills, reaction docks.

### Elevation & Shadows
* **Level 0 (Base Canvas)**: Flat `#FFFFFF` (`bg-page`) or `#F7F7F7` (`bg-surface`), no shadow.
* **Level 1 (Resting Cards)**: `box-shadow: 0 1px 2px 0 rgba(0, 0, 0, 0.05)` paired with `1px solid #DDDDDD` (`border-border-default`).
* **Level 2 (Hover & Active Dragging)**: `box-shadow: 0 10px 15px -3px rgba(34, 34, 34, 0.08), 0 4px 6px -4px rgba(34, 34, 34, 0.04)` with scale `1.01`–`1.02`.
* **Level 3 (Modal Card Dialogs)**: `box-shadow: 0 10px 25px -5px rgba(34, 34, 34, 0.25)` over a dimmed backdrop.
* **Floating Headers & Reaction Docks**: `backdrop-filter: blur(8px)` with `background: rgba(255, 255, 255, 0.95)` and `border: 1px solid #EBEBEB` (`border-border-subtle`).

---

## 6. Core UI Components

### A. Buttons & CTAs
1. **Primary Full-Pill CTA (Workspace & General Actions)**:
   * **Color**: Solid Primary Hover `#D9363E` (`bg-primary-hover`, Hover/Active: `#B8252D` `hover:bg-primary-active`, Brand focus/accent: `#FF5A5F` `primary`), Text `#FFFFFF` (WCAG AA `>= 4.5:1`), font `16px` Bold.
   * **Application**: Applied to primary marketing & workspace conversions:
     * Landing page hero CTAs ("Bắt đầu chuyến đi ngay", "Khám phá ngay")
     * Trip invitation action ("Tham gia chuyến đi")
     * Planner commitment ("Chuyển vào lịch trình")
   * **Dimensions**: Height `56px`, `rounded-full`, full-width or auto with `px-8`.
   * **Interaction**: `active:scale-[0.98]`, transition duration `200ms`.
2. **Authentication Submit Buttons (Auth Modals Standard - Giữ nguyên thiết kế gốc Stitch)**:
   * **Visual Style**: Nền trắng (`#FFFFFF`) kết hợp chữ xanh đậm (`#1E6FD9`), `rounded-full`, không viền hoặc viền cực mỏng.
   * **Hover State**: `hover:bg-slate-50` hoặc `hover:bg-[#F7F7F7]` (`hover:bg-surface`).
   * **Typography**: Font `16px` Bold, căn giữa.
   * **Dimensions**: Height `56px` (`h-[56px]`), `w-full`.
   * **Focus & Active**: `focus:ring-2 focus:ring-[#1E6FD9] focus:ring-offset-2`, `active:scale-[0.99]`.
   * **Application**: Áp dụng cho toàn bộ các nút submit trong nhóm xác thực (Authentication):
     * Modal Đăng nhập: Nút **"Đăng nhập"**
     * Modal Đăng ký: Nút **"Đăng ký"**
     * Modal Quên mật khẩu (Bước 1): Nút **"Gửi mã xác nhận"**
     * Modal Đặt lại mật khẩu (Bước 2): Nút **"Cập nhật mật khẩu"**
     * Modal Đặt lại mật khẩu thành công (Bước 3): Nút **"Quay lại đăng nhập"**
3. **Social Login Buttons**:
   * Dimensions: Height `52px`, `rounded-full`, border `1px solid #DDDDDD` (`border-border-default`), background `#FFFFFF` (`bg-card`).
   * Layout: Leading brand icon (Google SVG, Facebook `#1877F2`, Apple) + centered text `14px` Medium `#222222` (`text-ink-primary`).
4. **Dual Vote Action Buttons** (inside poll cards):
   * **Đồng ý (Agree)**: Height `40px`, `rounded-lg`, background `#00A699` (`bg-secondary`, Hover: `#007A70` `hover:bg-secondary-hover`), white text, check icon, live vote count badge.
   * **Bỏ qua (Pass)**: Height `40px`, `rounded-lg`, background `#F7F7F7` (`bg-surface`), text `#222222` (`text-ink-primary`), hover `bg-[#EBEBEB]`.

### B. Input Fields & Form Controls
1. **Standard Form Input**:
   * Dimensions: Height `52px`, `rounded-[12px]`, background `#F7F7F7` (`bg-surface`).
   * Border: `1px solid #DDDDDD` (`border-border-default`), transitions to focus ring `ring-2 ring-[#FF5A5F]` (`ring-primary`) on focus (Auth modals retain `ring-2 ring-[#1E6FD9]`).
   * Typography: `14px` Regular text `#222222` (`text-ink-primary`), placeholder `#B0B0B0` (`text-ink-muted`).
   * Affordances: Leading icon (Material Symbols `mail`, `lock`, `person`) and trailing password visibility toggle (`visibility` / `visibility_off`).
2. **6-Digit OTP Verification Row**:
   * 6 individual square inputs (`w-12 h-12` or `w-14 h-14`), `rounded-[12px]`, centered text `20px` Bold, automatic cursor jump.
3. **Global Omnibox Search Bar**:
   * Height `44px`, `rounded-[12px]`, background `#F7F7F7` (`bg-surface`), inset search icon, keyboard shortcut badge (`⌘K`), and live autocomplete flyout dropdown.

### C. Cards & Timeline Modules
1. **Sequenced Itinerary Place Item**:
   * White `#FFFFFF` (`bg-card`) card, `rounded-[16px]`, `border: 1px solid #DDDDDD` (`border-border-default`), padding `16px`.
   * Contains numbered sequence pin (`#00A699` / `bg-secondary` badge), time slot chip (`08:30 - 10:00`), place title, web snippet metadata, thumbnail image, and drag-and-drop handle.
2. **Floating Reaction Dock**:
   * Centered horizontally over the card's bottom boundary (`-mb-6 z-10`).
   * Pill surface: `bg-card` (`#FFFFFF`), `border: 1px solid #EBEBEB` (`border-border-subtle`), `shadow-sm`, `rounded-full`, padding `4px 12px`.
   * Emoji triggers: `👍`, `👎`, `❤️`, `😊` with active counters.

### D. Multiplayer & Collaboration Modules
1. **Smart Dropzone**:
   * Visual style: `2px dashed rgba(0, 166, 153, 0.45)` over a soft teal tint `#E6F7F6` (`bg-secondary-soft/60`), `rounded-[16px]`, min-height `120px`.
   * Content: Upload/drop icon in secondary teal (`#00A699`), title "Kéo địa điểm đề xuất vào đây để biểu quyết", subtitle explaining group poll mechanics.
2. **Active Voting Comparison Card**:
   * Structured container presenting 1 to 3 candidate options.
   * Includes proposer badge (`#FC642D` / `bg-accent` or `#FFF0F1` / `bg-primary-soft` highlight), timestamp, proportional progress bar (`75% Đồng ý` in `#00A699`), stacked micro voter avatars (`20px` circle with 2px border), and vote action buttons.
3. **Presence Avatar Stack**:
   * Circular avatars (`32px` or `28px`) with `2px solid #FFFFFF` ring buffer and overlapping negative margin (`-space-x-2`).
   * Real-time indicator: Outer border or corner dot colored according to collaborator presence state.

---

## 7. Complete Screen Catalog (Stitch Project `ViGo`)

| # | Screen ID | Resolution | Title | Core Role & Key Elements |
|---|---|---|---|---|
| 1 | `58c1f6a1f36b424ca6a7e22c654cc8a5` | 2560 × 5970 | **ViGo - Trang chủ Khám phá & Lập kế hoạch du lịch** | Central dashboard for logged-in users: split asymmetric promo banner, recently viewed trips, world passport map, "Your Trips" vs. "Community Guides" feed, curated recommendations. |
| 2 | `3a0861875d324aacaedfa8a3b9b3011b` | 2560 × 2048 | **ViGo - Mốc giờ & Ô tìm kiếm thêm địa điểm đề xuất** | Primary 3-pane real-time collaborative workspace: left navigation rail, center timeline with autocomplete search & recommendation carousel, right panel with Smart Dropzone and voting cards. |
| 3 | `c0260fd6c0fb44c1a5f166bf7b9f9fe7` | 2560 × 2048 | **ViGo - Lập kế hoạch du lịch thông minh** | Project thumbnail reference screen showcasing the complete collaborative canvas in populated state. |
| 4 | `9a5be837fa2749c4bc12b8f8543a741c` | 2560 × 2118 | **ViGo - Thẻ lời mời chuyến đi (Desktop)** | Standalone invitation landing card: inviter profile with verification badge, cover photo, destination chips (Cầu Vàng, Hội An, Sơn Trà), companion avatar stack, CTA "Tham gia chuyến đi". |
| 5 | `a261ada0a6d64ae88608956cdbbc11c7` | 390 × 884 | **ViGo - Thẻ lời mời chuyến đi (Mobile)** | Mobile-optimized layout of the trip invitation card for mobile browser visitors. |
| 6 | `ed3d99575fdb4c1ba4c26022da4a81c3` | 2560 × 2048 | **ViGo - Modal Đăng nhập (Login)** | Centered modal (`max-w-[440px]`, `rounded-[24px]`): social login stack (Google, FB, Apple), email/password inputs with toggle, "Quên mật khẩu" link, submit button, and "Đăng ký" link. |
| 7 | `d309ddd13ec248dfaa73a8dcad61ec97` | 2560 × 2048 | **ViGo - Modal Đăng ký (Sign-up)** | Registration modal: full name, email, password with security helper text, confirm password, terms agreement checkbox, submit CTA. |
| 8 | `e0ba8a1bbc63435ab6bcf8e968fff4de` | 2560 × 2048 | **ViGo - Modal Quên mật khẩu (Bước 1/3)** | Password recovery step 1: 3-segment progress bar (1/3 active), centered security icon badge, email address input with info helper, "Gửi mã xác nhận" button. |
| 9 | `6df6ac38b4c44edf86db21d06435859e` | 2560 × 2106 | **ViGo - Modal Đặt lại mật khẩu (Bước 2/3)** | Password recovery step 2: 3-segment progress bar (2/3 active), 6-digit OTP code input boxes, resend timer countdown, new password & confirmation with strength meter checklist. |
| 10 | `77a1874f3fcb451988a651d6386ea52c` | 2560 × 2048 | **ViGo - Modal Đặt lại mật khẩu thành công (Bước 3/3)** | Password recovery step 3: 3-segment progress bar (3/3 active), large green success check badge with celebratory particle accents, summary security card, "Quay lại đăng nhập" button. |
| 11 | `0a649af9a1664b4eb19574f6b5da5294` | 2560 × 19114 | **Wanderly - Landing Page (Public Marketing)** | Comprehensive public marketing homepage showcasing product features: live mockup, social proof reviews, feature matrix, destination directory, and footer links. |

---

## 8. Alignment & Resolutions for Inconsistencies

The following discrepancies identified from Stitch have been reviewed and **confirmed by the user**:

1. **Brand Naming (Resolved)**:
   * **Resolution**: Unified strictly to **ViGo**. The marketing landing page (previously titled "Wanderly" in Stitch) is updated to **ViGo**.
2. **Button Styling Rules (Resolved)**:
   * **Authentication Modals**: Giữ nguyên 100% thiết kế gốc của Stitch với **nút nền trắng (`#FFFFFF`) và chữ màu xanh đậm (`#1E6FD9`)**, chiều cao `56px`, bo tròn `rounded-full`, hiệu ứng hover `hover:bg-slate-50`.
   * **Workspace & Landing Page CTAs**: Sử dụng màu **Primary Coral-Red (`#D9363E`)** (`bg-primary-hover`, chữ trắng `#FFFFFF`, hover `#B8252D` — đạt chuẩn WCAG AA `>= 4.5:1`, giữ `#FF5A5F` `primary` cho focus ring và điểm nhấn thương hiệu) cho các nút chuyển đổi chính như "Tạo chuyến đi ngay", "Bắt đầu ngay →", "Tham gia chuyến đi", "Chuyển vào lịch trình".
   * **Secondary / Consensus Actions**: Sử dụng màu **Secondary Teal (`#00A699`)** (`bg-secondary`, hover `#007A70`) cho timeline, bản đồ và biểu quyết đồng thuận ("Đồng ý").
   * **Highlight / Accent Cues**: Sử dụng màu **Accent Orange (`#FC642D`)** (`bg-accent` / `text-accent`) cho badge và các điểm nhấn nổi bật.
3. **Language & Localization (Resolved)**:
   * **Resolution**: **100% Tiếng Việt** across the entire application, including the marketing landing page, dashboard, planner, invitation flows, and modals.
4. **Interactive Map Provider (Resolved)**:
   * **Resolution**: Integrated with **Leaflet** (paired with Geoapify/map tiles in `InteractiveMapPreview.tsx`, aligned with `PRODUCT.md`) for route visualization and place pin rendering within Vietnam.
5. **Token Naming Conventions**:
   * **Resolution**: Standardized on Tailwind v4 `@theme inline` tokens in `src/index.css` (`primary: #FF5A5F`, `secondary: #00A699`, `accent: #FC642D`, `bg-page: #FFFFFF`, `bg-surface: #F7F7F7`, `bg-card: #FFFFFF`, `border-default: #DDDDDD`, `border-subtle: #EBEBEB`, `ink-primary: #222222`, `ink-secondary: #717171`, `ink-muted: #B0B0B0`).

---

## 9. Remaining Unspecified Design Information

The following items remain unspecified in the active Light-mode Stitch specification and should follow standard modern web conventions:

1. **Dark Mode Theme**:
   * `DESIGN.md` specifies Light Mode as the primary documented theme (`colorMode: LIGHT`). However, Dark Mode CSS variables (`.dark, [data-theme="dark"]`) are already defined in `src/index.css` for future reference and implementation.
2. **Form Validation Error States**:
   * Explicit inline error message styling (e.g., "Email không đúng định dạng", "Mật khẩu không khớp") is unspecified beyond general semantic error tokens (`--status-error: #C13515` / `--status-error-bg: #FDECEA`).
3. **Mobile Responsive Planner Interactions**:
   * The full 3-pane collaborative drag-and-drop workspace is defined only at desktop resolution (`2560 × 2048`). The mobile layout for reordering timeline cards and dragging to dropzones is unspecified.
4. **Budgeting Section Full View**:
   * The budgeting tab is represented as a collapsed overview card in the left sidebar; the full expense splitting and settlement modal/view is unspecified in the active screens.

