---
name: ViGo — Collaborative Travel Canvas (Aqua Splash)
description: Nền tảng lập lịch trình du lịch nhóm theo thời gian thực với bảng màu Cát & Aqua dịu mắt, tương phản cao chuẩn WCAG AA/AAA.
colors:
  deep-teal: "#16697A"
  deep-teal-hover: "#0F5463"
  aqua-splash: "#85CED1"
  aqua-mist: "#DDF1F2"
  aqua-foam: "#EEF8F8"
  soft-coral: "#EE7B5E"
  soft-coral-hover: "#F08A6E"
  sand: "#F7F4EE"
  surface-white: "#FFFFFF"
  border-warm: "#E6E0D4"
  border-input: "#7C8B90"
  ink: "#12303A"
  slate: "#4F646B"
  consensus-emerald: "#0F764A"
  consensus-mint: "#E6F6EF"
  consensus-border: "#A7DFC5"
  food-amber-bg: "#FDF3E7"
  food-amber-text: "#92400E"
  stay-violet-bg: "#F3EEFA"
  stay-violet-text: "#5B21B6"
  transit-blue-bg: "#EAF2FD"
  transit-blue-text: "#1E40AF"
  link-blue: "#1E6FD9"
typography:
  display:
    fontFamily: "\"Source Sans 3\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif"
    fontSize: "3.75rem"
    fontWeight: 800
    lineHeight: 1.18
    letterSpacing: "-0.025em"
  headline:
    fontFamily: "\"Source Sans 3\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif"
    fontSize: "2.25rem"
    fontWeight: 800
    lineHeight: 1.2
    letterSpacing: "-0.02em"
  title:
    fontFamily: "\"Source Sans 3\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif"
    fontSize: "1.25rem"
    fontWeight: 800
    lineHeight: 1.35
    letterSpacing: "-0.015em"
  body:
    fontFamily: "\"Source Sans 3\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif"
    fontSize: "1rem"
    fontWeight: 400
    lineHeight: 1.6
    letterSpacing: "0em"
  label:
    fontFamily: "\"Source Sans 3\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif"
    fontSize: "0.75rem"
    fontWeight: 700
    lineHeight: 1.33
    letterSpacing: "0.02em"
rounded:
  sm: "6px"
  md: "8px"
  lg: "12px"
  xl: "16px"
  2xl: "24px"
  pill: "9999px"
spacing:
  xs: "4px"
  sm: "8px"
  md: "12px"
  lg: "16px"
  xl: "24px"
  2xl: "32px"
components:
  button-primary:
    backgroundColor: "{colors.soft-coral}"
    textColor: "{colors.ink}"
    typography: "{typography.body}"
    rounded: "{rounded.pill}"
    padding: "12px 32px"
    height: "56px"
  button-primary-hover:
    backgroundColor: "{colors.soft-coral-hover}"
  button-secondary:
    backgroundColor: "{colors.aqua-mist}"
    textColor: "{colors.deep-teal}"
    typography: "{typography.body}"
    rounded: "{rounded.pill}"
    padding: "12px 24px"
    height: "56px"
  button-outline:
    backgroundColor: "{colors.surface-white}"
    textColor: "{colors.ink}"
    typography: "{typography.label}"
    rounded: "{rounded.md}"
    padding: "10px 12px"
    height: "42px"
  card-container:
    backgroundColor: "{colors.surface-white}"
    rounded: "{rounded.2xl}"
    padding: "24px"
---

# Design System: ViGo — Aqua Splash

## Overview

**Creative North Star: "The Sunlit Coastal Canvas"**

**ViGo** là nền tảng lập lịch trình du lịch nhóm theo thời gian thực, kết hợp sự hào hứng của việc khám phá điểm đến với tính kỷ luật của một không gian làm việc cộng tác (Collaborative Travel Canvas). Toàn bộ giao diện sử dụng **100% Tiếng Việt** trên hệ thống chữ `Source Sans 3` sắc nét, dễ quét nhanh.

Hệ thống thiết kế **Aqua Splash** loại bỏ cảm giác chói gắt của nền trắng công nghiệp bằng nền **Cát ấm** (`#F7F4EE`) kết hợp các lớp **Aqua dịu mắt** (`#EEF8F8`, `#DDF1F2`, `#85CED1`) và điểm neo **Deep Teal** (`#16697A`). Mọi cặp chữ và nền đều được tinh chỉnh để đạt chuẩn tương phản WCAG AA/AAA ngay cả trên các sắc độ pastel, giữ trọn sự thư thái của chủ đề du lịch mà vẫn đảm bảo độ rõ ràng khi thao tác nhóm.

**Key Characteristics:**
- **Phân lớp bề mặt bằng sắc độ (Tonal Layering)**: Cát ấm → Trắng tinh → Aqua Foam → Aqua Mist tạo chiều sâu tự nhiên thay cho đổ bóng nặng.
- **Tách bạch vai trò màu sắc**: Soft Coral chỉ dành cho hành động chuyển đổi chính (CTA); Deep Teal neo giữ điều hướng và lộ trình; Consensus Emerald đánh dấu mục đã chốt.
- **Tương phản cao trên nền dịu mắt**: Dùng chữ Ink đậm (`#12303A`) trên các nền sáng/ấm (`#EE7B5E`, `#85CED1`, `#F7F4EE`) để đạt 5.05:1 đến 13.91:1.

## Colors

Bảng màu Aqua Splash cân bằng giữa nền trung tính ấm áp (~60–70%), sắc độ Aqua phân tầng (~20%), Deep Teal cấu trúc (~7%) và Soft Coral điểm nhấn (~3%).

### Primary
- **Deep Teal** (`#16697A`): Màu thương hiệu chủ đạo, dùng cho tab ngày đang chọn, đường lộ trình bản đồ, pin số thứ tự, nút hành động trong workspace và tiêu đề nhấn mạnh.
- **Deep Teal Hover** (`#0F5463`): Trạng thái hover cho các nút và liên kết Deep Teal; đồng thời dùng làm màu chữ trên nền Aqua Mist (đạt chuẩn WCAG AA).
- **Aqua Splash** (`#85CED1`): Sắc nhấn trung tính mát cho badge hướng dẫn ("Bản xem thử", "Bước 1/2/3"), viền nút phụ Aqua Mist và chi tiết pin bản đồ. Chữ trên nền này luôn là **Ink** (`#12303A`, tỷ lệ 7.78:1 AAA).

### Secondary
- **Soft Coral** (`#EE7B5E`): Màu nhấn ấm dành **riêng cho CTA chuyển đổi chính** ("Bắt đầu lên lịch", "Đăng ký miễn phí", "Đăng ký để tự lên lịch") và chấm tâm trên logo ViGo. Bắt buộc đi cùng chữ **Ink** (`#12303A`, tỷ lệ 5.05:1 AA; tuyệt đối không dùng chữ trắng vì chỉ đạt 2.75:1).
- **Soft Coral Hover** (`#F08A6E`): Trạng thái hover sáng nhẹ cho nút CTA chính.

### Tertiary
- **Aqua Mist** (`#DDF1F2`): Nền cho nút phụ ("Thử lịch mẫu bên dưới"), tab ngày chưa chọn, badge trạng thái `"Đang bình chọn"`, pill chi phí/thời gian và vùng bôi đen văn bản (`::selection`).
- **Aqua Foam** (`#EEF8F8`): Lớp nền phủ nhẹ cho vùng Hero, thẻ quy trình 3 bước, dock bình chọn/bản đồ và vùng nhấn mạnh trên bảng so sánh.

### Neutral
- **Warm Sand** (`#F7F4EE`): Màu nền chính toàn trang, thay thế trắng/xám lạnh để giảm mỏi mắt.
- **Crisp White** (`#FFFFFF`): Bề mặt thẻ nội dung, header nổi, modal, footer và vùng danh sách lịch trình.
- **Deep Ink** (`#12303A`): Màu chữ chính, tiêu đề và chữ trên nền Soft Coral / Aqua Splash (tỷ lệ 12.67:1 trên Sand, 13.91:1 trên White).
- **Coastal Slate** (`#4F646B`): Màu chữ phụ, mô tả, metadata thời gian/địa điểm và liên kết điều hướng (tỷ lệ 5.68:1 trên Sand, 6.24:1 trên White).
- **Warm Border** (`#E6E0D4`): Đường kẻ phân chia cấu trúc giữa các thẻ, hàng bảng và đường viền tĩnh.
- **Input Border** (`#7C8B90`): Viền cho các thành phần tương tác nền trắng (radio chưa chọn, nút phụ `"Gỡ khỏi lịch trình"`, nút `"Đóng"` modal, pill lọc) để đảm bảo tương phản biên ≥ 3.2:1.

### Semantic & Category Accents
- **Consensus Emerald** (`#0F764A` trên nền `#E6F6EF`, viền `#A7DFC5`): Trạng thái đã chốt vào lịch trình (badge `"Đã chốt"`, card vừa chốt trong timeline, pin đã chốt trên bản đồ).
- **Ăn uống (Food)**: Nền `#FDF3E7`, chữ `#92400E`, chấm `#D97706`.
- **Lưu trú (Stay)**: Nền `#F3EEFA`, chữ `#5B21B6`, chấm `#7C3AED`.
- **Tham quan (Sightseeing)**: Nền `#DDF1F2`, chữ `#0F5463`, chấm `#16697A`.
- **Di chuyển (Transit)**: Nền `#EAF2FD`, chữ `#1E40AF`, chấm `#2563EB`.
- **Authentication Link Blue** (`#1E6FD9`): Dành riêng cho liên kết và nút submit trong nhóm modal xác thực (Đăng nhập, Đăng ký, Quên mật khẩu) trên nền `#FFFFFF`.

### Named Rules
**The Soft Coral CTA Rule.** Soft Coral (`#EE7B5E`) chỉ dùng cho các nút chuyển đổi chính và chấm nhận diện logo; không dùng Soft Coral để đánh dấu trạng thái đã chốt hoặc trang trí thẻ.

**The WCAG Ink-on-Pastel Rule.** Mọi chữ đặt trên Soft Coral (`#EE7B5E`) hoặc Aqua Splash (`#85CED1`) bắt buộc dùng Deep Ink (`#12303A`), không dùng chữ trắng (`#FFFFFF`).

**The Consensus Emerald Rule.** Mọi mục được chốt từ bình chọn vào lịch trình (timeline card, số thứ tự, badge, pin bản đồ) phải dùng đồng bộ một ngôn ngữ màu Consensus Emerald (`#0F764A` / `#E6F6EF`).

## Typography

**Display Font:** `"Source Sans 3"`, fallback `-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif`
**Body Font:** `"Source Sans 3"`, fallback `-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif`

**Character:** Thân thiện, hiện đại và tối ưu cho tiếng Việt có dấu ở cả kích thước hiển thị lớn lẫn metadata bảng biểu dày đặc (`tabular-nums` bắt buộc cho mọi số liệu chi phí, giờ giấc và số phiếu).

### Hierarchy
- **Display** (`800` ExtraBold, `36px–60px` / `2.25rem–3.75rem`, line-height `1.18`, tracking `-0.025em`): Tiêu đề Hero trên landing page.
- **Headline** (`800` ExtraBold, `24px–36px` / `1.5rem–2.25rem`, line-height `1.2`, tracking `-0.02em`): Tiêu đề các phân khu lớn và banner chuyến đi.
- **Title** (`800` ExtraBold / `700` Bold, `18px–20px` / `1.125rem–1.25rem`, line-height `1.35`, tracking `-0.015em`): Tiêu đề modal, tên khu vực, tiêu đề cột.
- **Body** (`400` Regular / `500` Medium, `14px–16px` / `0.875rem–1rem`, line-height `1.6`, max measure `65ch–75ch`): Nội dung mô tả, ghi chú địa điểm, câu chuyện so sánh.
- **Label** (`700` Bold / `600` SemiBold, `11px–13px` / `0.6875rem–0.8125rem`, line-height `1.33`, tracking `0.02em`): Nhãn danh mục, badge trạng thái, tab ngày, thời gian và đơn giá.

## Layout

Hệ thống sử dụng lưới cơ sở **8px** (bước nhảy nhỏ **4px**) với container tối đa `1280px` (`max-w-7xl`) cho header/footer và `1024px` (`max-w-5xl`) cho nội dung tập trung trên landing page.

- **Desktop (≥ 1280px)**: Mô hình **3-Pane Collaborative Canvas** cho không gian lập lịch — cột trái chọn ngày (`18%`), cột giữa timeline lịch trình (`44%`), cột phải dock Bình chọn/Bản đồ (`38%`).
- **Tablet (768px – 1279px)**: Cột điều hướng thu gọn hoặc chuyển thành thanh ngang; timeline và dock cộng tác chia tỷ lệ `60% / 40%`.
- **Mobile (< 768px)**: Luồng đơn cột, vùng chạm tối thiểu `44px × 44px` cho mọi nút bấm và liên kết điều hướng.

## Elevation & Depth

Hệ thống ưu tiên **phân tầng sắc độ (Tonal Layering)** và đường viền mảnh `1px` thay cho đổ bóng dày. Bề mặt ở trạng thái nghỉ phẳng; đổ bóng chỉ xuất hiện để tách lớp nổi (header dính, showcase tương tác, modal, hover card).

### Shadow Vocabulary
- **Subtle Lift** (`box-shadow: 0 1px 2px 0 rgba(18, 48, 58, 0.05)`): Nút CTA, tab đang chọn, thẻ bình chọn được chọn (`shadow-sm`).
- **Showcase Float** (`box-shadow: 0 20px 25px -5px rgba(18, 48, 58, 0.05), 0 8px 10px -6px rgba(18, 48, 58, 0.04)`): Khung preview tương tác chính và thẻ CTA cuối trang (`shadow-xl`).
- **Modal Overlay** (`box-shadow: 0 25px 50px -12px rgba(18, 48, 58, 0.25)`): Cửa sổ hộp thoại nổi trên nền phủ `rgba(18, 48, 58, 0.6)` kèm `backdrop-filter: blur(4px)`.

### Named Rules
**The Tonal Surface Rule.** Tạo phân cấp giữa các vùng bằng cặp màu nền (`#F7F4EE` → `#FFFFFF` → `#EEF8F8`) trước khi dùng `box-shadow`.

## Shapes

Ngôn ngữ hình khối bo tròn mềm mại, thân thiện, gợi cảm giác thư giãn nhưng vẫn gọn gàng khi hiển thị nhiều thẻ lịch trình:

- **Full Pill (`9999px`)**: Tất cả nút CTA chính/phụ, badge danh mục, badge trạng thái, chip điều hướng và avatar nhóm.
- **Large Container (`24px`)**: Khung preview tương tác, bảng so sánh Trước/Sau, hộp thoại Modal.
- **Card & Tile (`12px` – `16px`)**: Thẻ điểm dừng lịch trình (`12px`), thẻ tính năng và thẻ địa điểm (`16px` – `20px`).
- **Full-Perimeter Border**: Mọi thẻ danh sách dùng viền bao đủ 4 cạnh (`1px solid #E6E0D4` cho thẻ thường, `1px solid #A7DFC5` cho thẻ đã chốt) — không dùng thanh màu đơn cạnh (`border-l-4`).

## Components

### Buttons
- **Shape:** Bo tròn toàn phần (`9999px` radius).
- **Primary (Soft Coral Pill):** Nền `#EE7B5E` (hover `#F08A6E`), chữ `#12303A` Bold/ExtraBold, chiều cao `44px` trên header và `56px` trên Hero/CTA, padding `12px 32px`.
- **Secondary (Aqua Mist Pill):** Nền `#DDF1F2` (hover `#85CED1` 45% opacity), chữ `#16697A` Bold, viền `1px solid #85CED1`, chiều cao `56px`.
- **Outline (White Action Button):** Nền `#FFFFFF` (hover `#F7F4EE`), chữ `#12303A` Bold, viền `1px solid #7C8B90` (≥ 3.2:1 contrast), chiều cao `42px`, bo góc `8px`.
- **Hover / Focus:** Nhấc nhẹ `-2px` trên CTA chính; vòng focus chuẩn `2px solid #16697A` với `offset 2px`.

### Chips & Badges
- **Style:** Bo tròn toàn phần (`9999px`), padding `2px 10px`, chữ `11px–12px` Bold.
- **State:**
  - *Đang bình chọn*: Nền `#DDF1F2`, chữ `#0F5463`, kèm chấm tròn `#16697A` (tách biệt hoàn toàn với danh mục Ăn uống màu hổ phách).
  - *Đã chốt*: Nền `#E6F6EF`, chữ `#0F764A`.
  - *Nhấn mạnh hướng dẫn*: Nền `#85CED1`, chữ `#12303A`.

### Cards & Timeline Items
- **Corner Style:** `12px` cho item con trong timeline, `24px` cho container lớn.
- **Background:** `#FFFFFF` cho item thường; `#E6F6EF` (65% tint) cho item vừa chốt từ bình chọn.
- **Border:** `1px solid #E6E0D4` (thường) hoặc `1px solid #A7DFC5` (đã chốt).
- **Internal Padding:** `12px` cho item timeline, `24px–32px` cho container.

### Navigation & Segmented Docks
- **Sticky Header:** Nền `rgba(255, 255, 255, 0.95)` kèm `backdrop-filter: blur(12px)`, viền dưới `1px solid #E6E0D4`, chiều cao `64px`. Nav link dùng `#4F646B`, hover sang `#16697A` trên nền `#DDF1F2`.
- **Segmented Mode Dock (`Bình chọn` / `Bản đồ`):** Khay nền `#DDF1F2` bo góc `8px` (`padding: 4px`); tab active nền `#FFFFFF`, chữ `#16697A`, `shadow-sm`.

## Do's and Don'ts

### Do:
- **Do** dùng `#12303A` (Ink) cho mọi văn bản đặt trên nền Soft Coral (`#EE7B5E`) hoặc Aqua Splash (`#85CED1`).
- **Do** dành riêng Soft Coral (`#EE7B5E`) cho nút CTA chuyển đổi chính và dùng Consensus Emerald (`#0F764A`) cho mọi trạng thái đã chốt.
- **Do** dùng `tabular-nums` cho toàn bộ giá tiền, mốc thời gian và bộ đếm phiếu bầu.
- **Do** dùng viền `#7C8B90` (`--border-input`) hoặc `#85CED1` cho các nút phụ và ô nhập liệu nền trắng để đạt chuẩn tương phản biên ≥ 3:1.

### Don't:
- **Don't** đặt chữ trắng (`#FFFFFF`) lên nền Soft Coral (`#EE7B5E`) vì tỷ lệ tương phản chỉ đạt 2.75:1 (trượt WCAG AA).
- **Don't** dùng màu hổ phách (`#FEF5E4` / `#A16207`) cho badge `"Đang bình chọn"` vì sẽ trùng thị giác với danh mục `"Ăn uống"`.
- **Don't** dùng thanh viền đơn cạnh (`border-l-4`) trên thẻ bo tròn; hãy dùng viền đủ 4 cạnh kết hợp màu nền tint nhẹ.
- **Don't** dùng các class Tailwind v4 (`shadow-xs`, `shadow-2xs`, `backdrop-blur-xs`) khi dự án đang chạy Tailwind v3.
