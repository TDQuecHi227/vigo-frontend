# ViGo Design System & UI Specifications

> **Source**: Extracted directly from the Stitch Project `ViGo` (`projects/12662406915025948622`).  
> **Design Theme**: *Collaborative Travel Canvas*  
> **Platform Target**: React + TypeScript + Vite (Desktop First, Responsive)  
> **Architecture Status**: Confirmed & Aligned with User Decisions (2026-10-30)

---

## 1. Overview & Brand Identity

**ViGo** is a real-time collaborative travel planning platform designed to unite spontaneous discovery with structured schedule mapping. The brand voice balances wanderlust optimism with the focused spatial utility of modern productivity canvases.

* **Unified Brand Identity**: The platform name is **ViGo** across all screens (the public marketing landing page previously labeled "Wanderly" in Stitch is unified to **ViGo**).
* **Language & Localization**: **100% Tiếng Việt** across all interfaces, landing pages, modals, and workspaces.
* **Aesthetic**: Modern Productive Minimalism with Tactile Micro-interactions.
* **Canvas-Centric Workspaces**: High-density 3-pane architecture prioritizing content clarity, real-time group consensus, and drag-and-drop mechanics.
* **Oceanic Balance**: Saturated deep teal anchors primary schedule routes, while vivid coral and warm amber accents draw attention to live voting states, consensus thresholds, and collaborative cues.
* **Micro-Precision Finishes**: 1px subtle hairline boundaries (`#E2E8F0`), floating frosted headers, low-profile reaction dock pills, and vibrant user avatar presence markers.

---

## 2. Color Palette & Design Tokens

### Primary Palette (Navigation, Routes & Primary Focus)
| Token Name | Hex Code | Usage |
|---|---|---|
| `primary` | `#0D9488` (Teal-600) / `#00685F` | Primary brand color, timeline pin markers, route lines, active accents |
| `primary-container` | `#008378` | Elevated primary containers |
| `primary-hover` | `#0F766E` (Teal-700) | Hover state for teal actions |
| `brand-teal-light` | `#CCFBF1` (Teal-100) | Soft teal background badges, dropzone active highlights |
| `brand-teal-dark` | `#0F766E` (Teal-800) | Dark teal typography and high-contrast labels |

### Secondary & Action Palette (Voting, Urgency & Attention)
| Token Name | Hex Code | Usage |
|---|---|---|
| `secondary` | `#FF6B4A` / `#AE3115` | Urgent group consensus triggers, poll highlights, live map pins |
| `cta-orange` | `#E5750E` | High-impact CTA buttons (e.g., "Tham gia chuyến đi", "Đăng nhập") |
| `cta-hover` | `#C2410C` | Hover state for CTA buttons |
| `secondary-container`| `#FD6A49` | Secondary container fill |
| `secondary-fixed` | `#FFDAD2` | Muted coral badges |

### Tertiary & Utility Palette (Transit, Tickets & Blue Accents)
| Token Name | Hex Code | Usage |
|---|---|---|
| `tertiary` | `#0284C7` (Sky-600) / `#006194` | Transit indicators, flight tickets, map overlays |
| `link-blue` | `#1E6FD9` | Text links ("Quên mật khẩu", "Đăng ký"), focus rings, form icons |
| `tertiary-tint` | `#E4F1FD` / `#E0F2FE` | Informational chips, security tag backgrounds, icon circle backdrops |
| `fb-blue` | `#1877F2` | Social login button (Facebook) |

### Neutrals, Canvas & Surfaces
| Token Name | Hex Code | Usage |
|---|---|---|
| `canvas-bg` | `#F8FAFC` (Slate-50) | Foundational app workspace canvas, prevents eye fatigue |
| `surface-card` | `#FFFFFF` | Primary card surfaces, modals, popovers, dropdowns |
| `surface-muted` | `#F1F5F9` (Slate-100) | Segmented control wells, input field backgrounds, info panels |
| `border-subtle` | `#E2E8F0` (Slate-200) | Standard 1px card and container structural borders |
| `hairline` | `#E5E7EB` (Gray-200) | Subtle inner dividers, hairline section separators |
| `backdrop-dim` | `rgba(17, 17, 17, 0.65)` | Full-viewport backdrop for centered dialog modals |

### Typography Colors
| Token Name | Hex Code | Usage |
|---|---|---|
| `text-primary` | `#0F172A` (Slate-900) | Primary headlines, titles, active button text |
| `text-body` | `#334155` (Slate-700) | Body copy, readable article paragraphs |
| `text-secondary`| `#64748B` (Slate-500) | Secondary metadata, timestamps, subtitles, inactive states |
| `placeholder` | `#94A3B8` (Slate-400) | Input field placeholder text |

### Status & Consensus Colors
| State | Text Color | Surface Color | Border Color | Usage |
|---|---|---|---|---|
| **Consensus Reached / Success** | `#047857` / `#059669` | `#ECFDF5` | `#A7F3D0` | Approved votes, completed items, verified badge |
| **Voting In-Progress / Warning** | `#B45309` / `#F59E0B` | `#FFFBEB` | `#FDE68A` | Active voting progress, pending tasks |
| **Danger / Error** | `#BA1A1A` / `#F43F5E` | `#FFDAD6` | `#FECDD3` | Destructive actions, validation error states |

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
* **Level 0 (Base Canvas)**: Flat `#F8FAFC`, no shadow.
* **Level 1 (Resting Cards)**: `box-shadow: 0 1px 2px 0 rgba(0, 0, 0, 0.05)` paired with `1px solid #E2E8F0`.
* **Level 2 (Hover & Active Dragging)**: `box-shadow: 0 10px 15px -3px rgba(15, 23, 42, 0.08), 0 4px 6px -4px rgba(15, 23, 42, 0.04)` with scale `1.01`–`1.02`.
* **Level 3 (Modal Card Dialogs)**: `box-shadow: 0 10px 25px -5px rgba(15, 23, 42, 0.25)` over a dimmed backdrop.
* **Floating Headers & Reaction Docks**: `backdrop-filter: blur(8px)` with `background: rgba(255, 255, 255, 0.95)` and `border: 1px solid #E2E8F0`.

---

## 6. Core UI Components

### A. Buttons & CTAs
1. **Primary Full-Pill CTA (Workspace & General Actions)**:
   * **Color**: Solid Orange `#E5750E` (Hover: `#C2410C`), Text `#FFFFFF`, font `16px` Bold.
   * **Application**: Applied to primary marketing & workspace conversions:
     * Landing page hero CTAs ("Bắt đầu chuyến đi ngay", "Khám phá ngay")
     * Trip invitation action ("Tham gia chuyến đi")
     * Planner commitment ("Chuyển vào lịch trình")
   * **Dimensions**: Height `56px`, `rounded-full`, full-width or auto with `px-8`.
   * **Interaction**: `active:scale-[0.98]`, transition duration `200ms`.
2. **Authentication Submit Buttons (Auth Modals Standard - Giữ nguyên thiết kế gốc)**:
   * **Visual Style**: Nền trắng (`#FFFFFF`) kết hợp chữ xanh đậm (`#1E6FD9`), `rounded-full`, không viền hoặc viền cực mỏng.
   * **Hover State**: `hover:bg-slate-50` hoặc `hover:bg-[#F1F5F9]`.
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
   * Dimensions: Height `52px`, `rounded-full`, border `1px solid #E2E8F0`, background `#FFFFFF`.
   * Layout: Leading brand icon (Google SVG, Facebook `#1877F2`, Apple) + centered text `14px` Medium `#0F172A`.
4. **Dual Vote Action Buttons** (inside poll cards):
   * **Đồng ý (Agree)**: Height `40px`, `rounded-lg`, background `#059669` or `#0D9488`, white text, check icon, live vote count badge.
   * **Bỏ qua (Pass)**: Height `40px`, `rounded-lg`, background `#F1F5F9`, text `#334155`, hover `bg-slate-200`.

### B. Input Fields & Form Controls
1. **Standard Form Input**:
   * Dimensions: Height `52px`, `rounded-[12px]`, background `#F1F5F9`.
   * Border: `1px solid #E2E8F0`, transitions to focus ring `ring-2 ring-[#1E6FD9]` on focus.
   * Typography: `14px` Regular text `#0F172A`, placeholder `#94A3B8`.
   * Affordances: Leading icon (Material Symbols `mail`, `lock`, `person`) and trailing password visibility toggle (`visibility` / `visibility_off`).
2. **6-Digit OTP Verification Row**:
   * 6 individual square inputs (`w-12 h-12` or `w-14 h-14`), `rounded-[12px]`, centered text `20px` Bold, automatic cursor jump.
3. **Global Omnibox Search Bar**:
   * Height `44px`, `rounded-[12px]`, background `#F8FAFC`, inset search icon, keyboard shortcut badge (`⌘K`), and live autocomplete flyout dropdown.

### C. Cards & Timeline Modules
1. **Sequenced Itinerary Place Item**:
   * White `#FFFFFF` card, `rounded-[16px]`, `border: 1px solid #E2E8F0`, padding `16px`.
   * Contains numbered sequence pin (`#0D9488` badge), time slot chip (`08:30 - 10:00`), place title, web snippet metadata, thumbnail image, and drag-and-drop handle.
2. **Floating Reaction Dock**:
   * Centered horizontally over the card's bottom boundary (`-mb-6 z-10`).
   * Pill surface: `bg-white`, `border: 1px solid #E2E8F0`, `shadow-sm`, `rounded-full`, padding `4px 12px`.
   * Emoji triggers: `👍`, `👎`, `❤️`, `😊` with active counters.

### D. Multiplayer & Collaboration Modules
1. **Smart Dropzone**:
   * Visual style: `2px dashed rgba(20, 184, 166, 0.4)` over a faint teal tint `rgba(240, 253, 250, 0.4)`, `rounded-[16px]`, min-height `120px`.
   * Content: Upload/drop icon in teal, title "Kéo địa điểm đề xuất vào đây để biểu quyết", subtitle explaining group poll mechanics.
2. **Active Voting Comparison Card**:
   * Structured container presenting 1 to 3 candidate options.
   * Includes proposer badge, timestamp, proportional progress bar (`75% Đồng ý`), stacked micro voter avatars (`20px` circle with 2px border), and vote action buttons.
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
   * **Workspace & Landing Page CTAs**: Sử dụng nút màu **Cam (`#E5750E`)** (chữ trắng `#FFFFFF`, hover `#C2410C`) cho các nút chuyển đổi chính như "Bắt đầu ngay", "Tham gia chuyến đi", "Chuyển vào lịch trình".
3. **Language & Localization (Resolved)**:
   * **Resolution**: **100% Tiếng Việt** across the entire application, including the marketing landing page, dashboard, planner, invitation flows, and modals.
4. **Interactive Map Provider (Resolved)**:
   * **Resolution**: Integrated with **Google Maps JavaScript API** to leverage comprehensive place data and routing within Vietnam.
5. **Token Naming Conventions**:
   * **Resolution**: Standardized on semantic Tailwind CSS classes referencing the core palette (`brand-teal: #0D9488`, `cta-orange: #E5750E`, `canvas-bg: #F8FAFC`, `border-subtle: #E2E8F0`).

---

## 9. Remaining Unspecified Design Information

The following items remain unspecified in the current Stitch designs and should follow standard modern web conventions:

1. **Dark Mode Theme**:
   * The Stitch design system declares `colorMode: LIGHT`. No dark mode color mapping or dark palette tokens are specified.
2. **Form Validation Error States**:
   * Explicit inline error message styling (e.g., "Email không đúng định dạng", "Mật khẩu không khớp") is unspecified beyond general red tokens (`#BA1A1A` / `#FFDAD6`).
3. **Mobile Responsive Planner Interactions**:
   * The full 3-pane collaborative drag-and-drop workspace is defined only at desktop resolution (`2560 × 2048`). The mobile layout for reordering timeline cards and dragging to dropzones is unspecified.
4. **Budgeting Section Full View**:
   * The budgeting tab is represented as a collapsed overview card in the left sidebar; the full expense splitting and settlement modal/view is unspecified in the active screens.

