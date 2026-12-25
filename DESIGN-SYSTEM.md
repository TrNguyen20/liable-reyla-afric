---
title: DYNAMO QT-MES Design System Specification
standard: Graphite Wireframe UI
version: 2.8.7
last_updated: 2026-11-20
status: Active (Single Source of Truth)
tags: [design-system, graphite-wireframe, industrial-mes, tokens, primitives, navigation, tracking-grid-v2.6, dips-print-v1.0, lot-detail-bento-v2.8]
---

# DYNAMO QT-MES DESIGN SYSTEM
## Tiêu Chuẩn Thiết Kế Giao Diện Điều Hành Sản Xuất Công Nghiệp (Graphite Wireframe UI)

---

## 📜 Lịch Sử Phiên Bản & Changelog (Revision History)

| Phiên bản | Ngày | Tác giả / Đội ngũ | Loại thay đổi | Nội dung tóm tắt |
| :--- | :--- | :--- | :--- | :--- |
| **v2.8.7** | 2026-11-20 | Dynamo MES Architecture Team | **BENTO GRID LOT DETAIL MODAL & NESTED MODALS STACK** | **Chuẩn hóa Cửa sổ Chi tiết Lô & Xếp chồng Cửa sổ nổi:**<br>• Tái cấu trúc Bento Grid 4 vùng thông tin 36 cột cân xứng hoàn hảo; đồng bộ CountryCellBadge cờ VN cho Quốc gia.<br>• Ban hành chuẩn Back-by-Back Stack cho Modal lồng Modal (Lightbox/HeatCycle over LotDetail): đóng sub-modal không làm tắt modal cha.<br>• Phân định nghiêm ngặt View Mode (100% Read-Only, hover popover, click zoom) và Edit Mode (Prefill đồ họa chu trình nhiệt, loại bỏ PENDING & Trạng thái luân chuyển). |
| **v2.8.0** | 2026-11-19 | Dynamo MES Architecture Team | **DIPS v1.0 & ZERO-GAP FULL-HEIGHT GRID** | **Chuẩn hóa In ấn Công nghiệp & Bố cục Bảng biểu Kịch đáy:**<br>• Ban hành chuẩn DIPS v1.0: Phân tách rõ A4 Dọc (Phiếu lẻ/30 lô: 1 lô = 1 trang) và A4 Ngang (Bảng kê tổng hợp 12 cột).<br>• Tích hợp DOM Sanitizer tháo bỏ container overflow/flex chống lỗi Chromium dồn 30 trang thành 1 sheet.<br>• Triệt tiêu khoảng trắng thừa đáy trang: Cấm dùng `maxHeight` cứng trên Data Grid, chuẩn hóa `flex-1 min-h-0 overflow-auto` kết hợp Pagination bar `shrink-0` bám sát đáy. |
| **v2.7.0** | 2026-11-17 | Dynamo MES Architecture Team | **MODAL WINDOW FLOATING SPECIFICATION** | **Chuẩn hóa đồng bộ hệ thống Floating Pop-up Window toàn dự án:**<br>• Phân định kiến trúc rõ rệt giữa Phần tử Tĩnh trên trang (Grid, Table cell, Toolbar, Badge, Input dùng chuẩn 2px `rounded-xs`) và Cửa sổ Nổi Độc Lập (Floating Pop-up Windows/Dialogs).<br>• Mọi cửa sổ pop-up (Modal/Dialog/Window) xuất hiện trên màn hình (Tùy chỉnh cột, In/Tải phiếu gia công A4, Quản lý file đính kèm/Upload, Thao tác hàng loạt, Chỉnh sửa thông số lô, Xem trước Lightbox...) bắt buộc tuân theo chuẩn: `rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-card shadow-2xl`.<br>• Header và Footer của window sử dụng bo góc viền phân cấp (`rounded-lg`, `rounded-full` badge đếm số lượng), mang lại trải nghiệm hiện đại, tương phản cao, chống lóa trên màn hình máy tính xưởng. |
| **v2.6.1** | 2026-11-17 | Dynamo MES Architecture Team | **TOOLBAR 2-TIER & COLUMN CUSTOMIZATION OVERHAUL** | **Tối ưu UI/UX bảng điều độ Tracking 37 cột v2.6.1:**<br>• Tái cấu trúc Toolbar 2 tầng tinh gọn (2-Tier Industrial Bar) chống đè chữ trên màn hình 1366px; ô Search có `pr-9 truncate` và phím tắt `/` `pointer-events-none`.<br>• Mở rộng độ rộng cột ghim Phiếu A4 lên 64px (`w-[64px]`), căn giữa và đổ bóng ngăn cách trái `shadow-[-6px_0_12px_-4px]`; đổ bóng phải cho cột Mã hàng.<br>• Bổ sung Tooltip toàn văn + Click Copy nhanh cho mã bản vẽ và quy cách kích thước.<br>• Tính năng Double-click vạch chia cột để Auto-fit kích thước như Excel.<br>• Phân cấp độ tương phản dòng: Zebra striping rõ nét; dòng được chọn có viền trái `border-l-2 border-l-primary` kết hợp hover phân cấp.<br>• Tích hợp Popover Distinct cho Vật liệu, Đối tác, bộ lọc Độ cứng và chuẩn hóa badge mác thép.<br>• Đệm đáy động `pb-24` khi chọn dòng chống che khuất dòng thứ 30 bởi Floating Bulk Bar.<br>• Tích hợp Modal Tùy chỉnh ẩn/hiện & Ghim cột (`ColumnConfigModal`), tự động lưu LocalStorage với tab `⭐ Tùy chỉnh`.<br>• Chuẩn hóa nhãn phân trang Footer thành `Hiển thị: 30 dòng`. |
| **v2.6.0** | 2026-11-12 | Dynamo MES Architecture Team | **TYPOGRAPHY & HIGH-DENSITY GRID** | **Chuẩn hóa Typography và Micro-Spacing bảng điều độ Tracking v2.6.0:**<br>• Cố định chuẩn chiều cao dòng 34px (`h-[34px]`) và padding ô 4px x 8px (`py-1 px-2`), loại bỏ nút chuyển đổi mật độ dòng để chuẩn hóa duy nhất một trải nghiệm tối ưu nhất cho nhà máy.<br>• Font chữ: Sử dụng `"Be Vietnam Pro", sans-serif` kết hợp `tabular-nums` cho số liệu định lượng, mã hàng và ngày tháng.<br>• Kích thước chữ: Header tiêu đề 10.5px (`text-[10.5px]`), Body nội dung 11.5px (`text-[11.5px]`).<br>• Đường kẻ: `border-collapse: collapse` kết hợp viền xám nhạt `border-slate-200` (Light) và `dark:border-slate-800` (Dark).<br>• Mở rộng 5 Tab góc nhìn: `Tất cả (36)`, `📎 Tài liệu`, `Kỹ thuật`, `Đơn giá & PO`, `NCC Ghi` với `<colgroup>` động lọc theo cột visible. |
| **v2.5.0** | 2026-11-10 | Dynamo MES Architecture Team | **CORE GRID & FILTER OVERHAUL** | **Nâng cấp bảng điều độ Tracking 36 cột, Tối ưu sắp xếp Timestamp & Bộ lọc Popover Distinct:**<br>• Tái cấu trúc bộ so sánh sắp xếp toàn bộ cột ngày tháng (`ngay_tao`, `ngay_gui_qt`, `ncc_ngay_qt`, `ncc_ngay_tra_qt`, `han_tra`) sang Epoch timestamp (`parseFlexibleDate()`), khắc phục triệt để lỗi phân loại chuỗi ký tự ASCII.<br>• Mặc định khi tải trang: Sắp xếp theo Ngày tạo giảm dần (`ngay_tao desc`) hiển thị ngay lô mới nhất.<br>• Bổ sung kích hoạt sắp xếp trực tiếp tiêu đề A-Z / Z-A cho cột **Quốc Gia** (`quoc_gia`) và **Xưởng** (`phong_sx`).<br>• Hiện đại hóa Popover Filter: Loại bỏ hoàn toàn khối sort dư thừa, chuẩn hóa danh sách Distinct Checklist tối đa 10 dòng có thanh cuộn, tích hợp tìm kiếm nội bộ, nút Chọn tất cả/Bỏ chọn và badge đếm số lượng `(n)`.<br>• Thiết lập quy tắc 7 cột cố định bất biến (Read-only): `ma_hang`, `ngay_tao`, `quoc_gia`, `phong_sx`, `doi_tuong_hang`, `id_ma_hang` (alias header Google Sheets: `ID_MaHang`), `cty_qt` cấm sửa nhanh từ webapp.<br>• Mở rộng Inline Quick-Edit và icon PenLine hover cho toàn bộ các cột điều độ và 12 cột Vendor (`ncc_*`), hỗ trợ tải tệp ảnh/PDF < 1MB qua Base64 và đánh giá QC độc lập (`PASS` / `FAIL` / `PENDING`).<br>• Mở rộng bộ chọn phân trang thêm 500 & 1000 dòng/trang, bổ sung ô `<input type="number">` nhảy trực tiếp đến số trang bất kỳ. |
| **v2.2.0** | 2026-11-05 | Dynamo MES Architecture Team | **UX & DESIGN SYSTEM UPGRADE** | **Hiện đại hóa hệ thống Popover/Dialog và Tối ưu trải nghiệm điều độ Tracking:**<br>• Nâng cấp toàn bộ Radix Popover sang chuẩn Modern Industrial Glass: bo góc 12px (`rounded-xl`), viền sáng nhẹ `border-border/40`, hiệu ứng kính mờ `bg-popover/85 backdrop-blur-md`, đổ bóng nhiều lớp `shadow-2xl`.<br>• Tái cấu trúc chuyển động Popover: thời lượng 300ms với đường cong gia tốc `cubic-bezier(0.16, 1, 0.3, 1)`, scale-up 0.98 -> 1 và trượt 10px.<br>• Bổ sung hiệu ứng `backdrop-blur-sm` cho màn phủ nền (Dialog Overlay).<br>• Tách bộ lọc Phân xưởng (PIN / INSERT / MOLD) thành nút chuyên dụng trên Cụm Trái của Toolbar.<br>• Khắc phục triệt để tràn viền input Date picker ở cột Ngày gửi & Hạn trả, loại bỏ tag (+7d) dư thừa.<br>• Chuyển đổi cột Đối tác sang dropdown tương tự Logistics & QC.<br>• Ẩn biểu tượng bút chỉnh sửa (`opacity-0`) và chỉ hiển thị khi rê chuột (`group-hover/edit:opacity-100`).<br>• Tối ưu Header 16 cột: giảm padding `px-2 py-2`, khoảng cách `gap-1`, tăng diện tích nút phễu lọc 30% (`size-7`). |
| **v2.1.0** | 2026-11-04 | Dynamo MES Architecture Team | **ROUTING & ENHANCEMENT** | **Tái kích hoạt Dashboard & Orders và tinh gọn hệ thống:**<br>• Mở lại `/dashboard` (Tổng quan luân chuyển & phân tích tài chính kỹ thuật) và `/orders` (Chi tiết đơn hàng).<br>• Đồng bộ hóa toàn bộ góc bo 2px (`rounded-xs`) và lưới số liệu `font-mono tabular-nums` cho 2 trang mới mở.<br>• Dọn dẹp hoàn toàn 2 trang vệ tinh dư thừa `/materials` và `/audit-costs`.<br>• Mở rộng thanh điều hướng Header và Command Palette lên 4 trang chính thức: `[1] /tracking`, `[2] /dashboard`, `[3] /orders`, `[4] /sync`.<br>• Cập nhật bài kiểm tra tự động `TC-DS-05` và `app-routing.test.tsx`. |
| **v2.0.0** | 2026-11-04 | Dynamo MES Architecture Team | **BREAKING / MAJOR** | **Chuyển đổi toàn diện sang chuẩn Graphite Wireframe UI:**<br>• Cố định bo góc tối thiểu 2px (`rounded-xs`) trên toàn hệ thống.<br>• Bảng biểu và số liệu định lượng bắt buộc sử dụng `font-mono tabular-nums`.<br>• Chuẩn hóa mã chỉ báo trạng thái công nghiệp `WAIT`, `TRANSIT`, `STOCKED`, `PASS`, `[FAIL]`.<br>• Loại bỏ toàn bộ `rounded-xl`, `rounded-2xl`, bóng mờ nặng `shadow-2xl` và gradient AI.<br>• Tích hợp bộ kiểm thử tự động `src/test/design-system-compliance.test.ts`. |
| **v1.0.0** | 2026-10-14 | Dynamo MES Team | **INITIAL** | Khởi tạo giao diện MES trên TanStack Start, tích hợp Dark mode và bảng tính live Google Sheets. |

---

## 🎯 1. Nguyên Lý Cốt Lõi (Core Principles)

Hệ thống **DYNAMO QT-MES** là phần mềm điều hành xưởng nhiệt luyện, xi mạ và gia công chi tiết khuôn (PIN, INSERT, MOLD). Môi trường vận hành bao gồm màn hình máy tính để bàn (Desktop), máy tính xưởng và màn hình cảm ứng công nghiệp (Kiosk).

1. **Graphite Wireframe Aesthetic (Thẩm mỹ Khung dây Graphite)**:
   - Viền khung 1px sắc nét (`border-border` / `border-graphite`), nền card phẳng kỹ thuật, độ tương phản cao, loại bỏ trang trí dư thừa.
   - Bóng mờ tối giản (`shadow-2xs` hoặc `shadow-xs`), tuyệt đối không dùng bóng mờ nhòe lớn `shadow-xl`, `shadow-2xl`.
2. **Bo góc tối thiểu 2px (`rounded-xs` / `rounded-[2px]`)**:
   - Tất cả Card, Khung chứa bảng, Nút bấm (Button), Hộp thoại (Dialog/Modal), Ô nhập liệu (Input), Popover đều dùng `rounded-xs` (2px) hoặc `rounded-sm` (tối đa 4px cho tag/pill nhỏ).
   - Nghiêm cấm các góc bo tròn lớn kiểu consumer app (`rounded-lg`, `rounded-xl`, `rounded-2xl`).
3. **Bố cục Bảng biểu Monospaced (`font-mono tabular-nums`)**:
   - Mọi dữ liệu kỹ thuật: Mã lô (`ID_Key`), Số đặt hàng (`So_DatHang`), Mã hàng (`ma_hang`), Mác thép (`vat_lieu`), Độ cứng (`do_cung`), Khối lượng (`kg_Lot`), Số lượng (`so_luong`), Ngày tháng (`ngay_gui_QT`, `han_tra`) phải hiển thị bằng font đơn cách để gióng hàng thẳng tắp theo trục dọc.
4. **Chỉ báo Trạng thái Công nghiệp (Industrial Instrumentation & Andon)**:
   - Trạng thái phản ánh như bảng đồng hồ kỹ thuật: kèm tiền tố mã hóa viền wireframe (`WAIT`, `TRANSIT`, `STOCKED`, `PASS`, `[FAIL]`).
   - Đèn LED tín hiệu sử dụng nhịp xung công nghiệp (`fx-run-dot`, `andon-pulse`), không dùng hiệu ứng ping tiêu dùng.

---

## 🧱 2. Kiến Trúc 3 Tầng Giao Diện

```
TẦNG 1: DESIGN TOKENS        -> src/styles.css (@theme inline, :root, .dark)
TẦNG 2: UI PRIMITIVES        -> src/components/ui/ (button, card, badge, dialog, input, table...)
TẦNG 3: VIEWS & COMPOSITES   -> src/components/ & src/routes/ (dynamo-shell, telemetry, tracking, dashboard, orders, sync, login)
```

### 2.1 Tầng 1: Design Tokens (`src/styles.css`)

#### Bán kính Bo góc (Border Radius):
```css
@theme inline {
  --radius-sm: 2px;
  --radius-md: 2px;
  --radius-lg: 4px;
  --radius-xl: 6px;
  --radius-2xl: 8px;
}

:root {
  --radius: 2px; /* Gốc chuẩn hóa 2px */
}

.dark {
  --radius: 2px;
}
```

#### Bảng màu Công nghiệp (OKLCH Format):
| Tên biến | Token Class | Vai trò | Light Value | Dark Value |
| :--- | :--- | :--- | :--- | :--- |
| `--background` | `bg-background` | Nền canvas chính | `oklch(0.968 0.003 250)` | `oklch(0.18 0.02 250)` |
| `--card` | `bg-card` | Khối bảng / Thẻ kỹ thuật | `oklch(1 0 0)` | `oklch(0.24 0.02 250)` |
| `--border` | `border-border` | Viền khung wireframe 1px | `oklch(0.89 0.008 250)` | `oklch(0.34 0.02 250)` |
| `--primary` | `bg-primary`, `text-primary` | Màu điều độ chính (Graphite/Titan) | `oklch(0.18 0.02 250)` (Đen Than) | `oklch(0.96 0.005 250)` (Trắng Titan) |
| `--run` | `bg-run`, `text-run` | Trạng thái Đang chạy / Hoàn tất | `oklch(0.585 0.166 149.3)` (Xanh Andon) | `oklch(0.68 0.16 150)` (Xanh Andon) |
| `--warning` | `bg-warning`, `text-warning` | Cảnh báo / Chờ xuất xưởng | `oklch(0.80 0.16 85)` | `oklch(0.82 0.15 85)` |
| `--destructive`| `bg-destructive` | Sự cố / QC Không đạt / Lỗi | `oklch(0.55 0.22 27)` | `oklch(0.63 0.22 27)` |
| `--info` | `bg-info`, `text-info` | Thông tin / Tại Vendor | `oklch(0.62 0.17 250)` | `oklch(0.72 0.14 250)` |
| `--graphite` | `bg-graphite` | Tông than chì Graphite | `oklch(0.22 0.02 250)` | `oklch(0.18 0.02 250)` |

#### Typography:
- **Font Display / Giao diện chính**: `"Be Vietnam Pro", system-ui, sans-serif`.
- **Font Monospaced / Kỹ thuật & Bảng biểu**: `"Be Vietnam Pro", system-ui, sans-serif` (ép cứng toàn hệ thống, kết hợp `tabular-nums` cho số liệu để gióng thẳng hàng cột).

---

### 2.2 Tầng 2: UI Primitives (`src/components/ui/`)

| Thành phần | File nguồn | Quy chuẩn bắt buộc |
| :--- | :--- | :--- |
| **Button** | `src/components/ui/button.tsx` | `rounded-xs` (2px), chiều cao h-8 (sm) hoặc h-9 (default), phản hồi chạm `active:scale-[0.98]`. |
| **Card** | `src/components/ui/card.tsx` | `rounded-xs border border-border bg-card shadow-2xs`. Cấm `rounded-xl`. |
| **Badge** | `src/components/ui/badge.tsx` | `rounded-xs font-mono text-[10px] uppercase tracking-wider px-1.5 py-0.5`. |
| **Dialog / Modal** | `src/components/ui/dialog.tsx` | `sm:rounded-xs border border-border shadow-lg p-5`. Header có đường kẻ phân cách wireframe. |
| **Input / Select** | `src/components/ui/input.tsx` | `rounded-xs border border-input bg-background font-mono text-xs px-2.5 py-1.5`. |
| **Popover & Overlay** | `src/components/ui/popover.tsx` | Modern Industrial Glass UI (v2.2.0): Bo góc 12px (`rounded-xl`), viền sáng nhẹ `border-border/40`, nền kính mờ `bg-popover/85 backdrop-blur-md`, đổ bóng nhiều lớp `shadow-2xl`. Hoạt cảnh 300ms `cubic-bezier(0.16, 1, 0.3, 1)`, scale 0.98 -> 1, trượt 10px. Màn phủ nền (Overlay) hỗ trợ `backdrop-blur-sm`. |
| **Table** | `src/components/ui/table.tsx` | Bảng gióng hàng theo layout `table-layout: fixed`, `font-mono tabular-nums` cho các ô số liệu. |

---

### 2.3 Tầng 3: Composite Views & Layout

#### 1. App Shell (`src/components/dynamo-shell.tsx`)
- Navigation Tabs: `h-[48px]`, Segmented Nav Rail `rounded-xs font-mono text-[11px] font-bold px-2.5 py-1`.
  - `[1] LUÂN CHUYỂN` (`/tracking`)
  - `[2] TỔNG QUAN` (`/dashboard`)
  - `[3] ĐƠN ĐẶT HÀNG` (`/orders`)
  - `[4] ĐỒNG BỘ` (`/sync`, phân quyền `admin`)
- Trilingual Switcher: Segmented Micro-Pill `[VI] [EN] [JA]` chuyển đổi tức thời 1-click.
- Profile Badge: Khối squircle 2px `size-6.5 rounded-xs font-mono font-black`.
- Realtime Clock: Đồng hồ LED công nghiệp `led-clock rounded-xs font-mono tabular-nums`.

#### 2. Shopfloor Telemetry Live Bar (`src/components/shopfloor-telemetry.tsx`)
- Thanh tải phân xưởng PIN / INSERT / MOLD với vạch chia wireframe 1px, tỷ lệ hiển thị `font-mono tabular-nums`.
- Tinh gọn nút bấm: Nút Làm Mới được quy hoạch tập trung tại Toolbar bảng điều độ (Shift+R).

#### 3. Main Tracking Dashboard (`src/routes/tracking.tsx`)
- Cấu trúc bảng điều độ công nghiệp: Header cố định (`sticky top-0 z-40`), Ghim cố định 2 đầu: Checkbox (`sticky left-0`, 40px) và Mã hàng (`sticky left-[40px]`, 130px) ở mép trái; Phiếu A4 (`sticky right-0`, 64px) ở mép phải.
- Chuẩn hóa High-Density Industrial Grid (v2.6.0): Chiều cao dòng chuẩn 34px (`h-[34px]`), padding ô `py-1 px-2` (4px trên/dưới x 8px trái/phải), font chữ `"Be Vietnam Pro", sans-serif` kết hợp `tabular-nums` cho số liệu thẳng hàng dọc. Header tiêu đề cỡ chữ 10.5px (`text-[10.5px]`), Body nội dung 11.5px (`text-[11.5px]`). Đường kẻ `border-collapse: collapse` với viền xám nhạt `border-slate-200` (Light) và `dark:border-slate-800` (Dark).
- Mã trạng thái Logistics & QC công nghiệp:
  - `Chờ xuất xưởng`: `border-warning/50 bg-warning/10 text-warning WAIT`
  - `Đang tại Vendor`: `border-info/50 bg-info/10 text-info TRANSIT`
  - `Đã nhập kho`: `border-run/50 bg-run/10 text-run STOCKED`
  - `Đạt`: `border-run/50 bg-run/10 text-run PASS`
  - `Không đạt`: `border-destructive/50 bg-destructive/10 text-destructive andon-pulse FAIL`
  - `Chưa kiểm tra`: `border-border/80 bg-secondary/60 text-muted-foreground PENDING`
- Thanh tác vụ nổi (Floating Batch Action Bar): Cố định đáy màn hình với `rounded-xs border border-border/80 bg-card/98 shadow-xl max-w-[calc(100vw-1.5rem)]`.

#### 4. System Overview Dashboard (`src/routes/dashboard.tsx`)
- 5 Thẻ chỉ báo KPI kỹ thuật với viền sắc 1px và thanh đồng hồ đo OTD (`meter`).
- Pipeline tiến trình trực quan 4 công đoạn (`Chờ xuất xưởng` -> `Tại Vendor` -> `Về kho chờ QC` -> `Hoàn tất`).
- Bảng phân tích điểm nghẽn (Bottlenecks) theo đối tác và phân xưởng với biểu đồ thanh tải tỷ lệ.
- Bảng điều độ và phân tích dữ liệu chuyên sâu cho luân chuyển nhiệt luyện.

#### 5. Orders Management View (`src/routes/orders.tsx`)
- Danh mục Master-Detail 2 cột: Cột trái liệt kê danh sách đơn đặt hàng với bộ lọc tức thì và số mã linh kiện.
- Cột phải hiển thị chi tiết mã hàng, mác thép, độ cứng, kích thước, số lượng, đơn vị tính, đơn giá và thành tiền theo `font-mono tabular-nums`.
- Nút chuyển đổi mật độ hiển thị (Nén / Vừa) và nút xuất dữ liệu CSV đơn hàng.

---

## 🚫 3. Điều Kiện Phủ Định Tuyệt Đối (Negative Constraints)

Khi can thiệp hoặc viết thêm mã nguồn mới, **TUYỆT ĐỐI KHÔNG**:
1. ❌ **KHÔNG** sử dụng các class bo tròn lớn (`rounded-lg`, `rounded-xl`, `rounded-2xl`, `rounded-3xl`) trên các phần tử bố cục tĩnh (Static Page Elements): Table rows/cells, Input fields, Toolbar buttons, Grid headers.
   - **Ngoại lệ chuẩn hóa chính thức (v2.7.0)**: **Tất cả các Cửa sổ Pop-up Nổi (Floating Windows / Dialogs / Modals)** như Quản lý đính kèm file, Tùy chỉnh ẩn/hiện ghim cột, In/Tải phiếu gia công A4, Thao tác hàng loạt, Chỉnh sửa thông số lô... bắt buộc sử dụng `rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-card shadow-2xl`.
   - **Ngoại lệ `rounded-full`**: Dành riêng cho các vi-đèn LED tín hiệu Andon (`size-1.5`, `size-2`) và các pill badge đếm số lượng bản ghi trong header của modal.
2. ❌ **KHÔNG** sử dụng bóng mờ nhòe lớn: `shadow-md`, `shadow-lg`, `shadow-xl`, `shadow-2xl` trên các card/bảng tĩnh (ngoại lệ duy nhất cho các Cửa sổ Pop-up Nổi và Popover dùng `shadow-2xl` phân tầng). Chỉ sử dụng `shadow-2xs` hoặc viền `border border-border`.
3. ❌ **KHÔNG** sử dụng gradient màu tím AI (`from-purple-500`, `to-indigo-500`, v.v.).
4. ❌ **KHÔNG** hiển thị số lượng, khối lượng hoặc mã kỹ thuật bằng font proportional thông thường; bắt buộc dùng `font-mono tabular-nums`.
5. ❌ **KHÔNG** phá vỡ cấu trúc responsive trên máy tính xưởng: thanh công cụ và dialog không được tràn màn hình theo chiều ngang (`overflow-x-hidden`, `max-w-[calc(100vw-X)]`).

---

## 🖨️ 4. Chuẩn Mực In Ấn Công Nghiệp (Industrial Print Media Specification - DIPS v1.0)

Mọi chức năng in ấn chứng từ, phiếu giao nhận, tem nhãn và bảng kê tổng hợp trong Dynamo MES bắt buộc tuân thủ:

### 4.1 Bảng Tham Số Tiêu Chuẩn In Ấn
| Tiêu chí | 📄 Chuẩn A4 Dọc (Job Tickets) | 📑 Chuẩn A4 Ngang (Manifest) |
| :--- | :--- | :--- |
| **Loại chứng từ** | Phiếu giao nhận & Lệnh gia công (lẻ & hàng loạt) | Bảng kê tổng hợp luân chuyển 30 lô |
| **Kích thước `@page`** | `@page { size: A4 portrait; margin: 8mm 10mm; }` | `@page { size: A4 landscape; margin: 8mm 10mm; }` |
| **Kích thước vật lý** | $210\text{mm} \times 297\text{mm}$ (Tỷ lệ ISO 1:1.414) | $297\text{mm} \times 210\text{mm}$ (Tỷ lệ ISO 1.414:1) |
| **Bố cục nội dung** | `flex flex-col justify-start` (Top-aligned, dồn sát lên trên) | Bảng dàn đều 100% bề ngang, `tr { break-inside: avoid }` |
| **Khung xem trước** | `min-h-[calc(297mm-16mm)] max-h-[calc(297mm-16mm)] aspect-[210/297]` | `aspect-[297/210]` kèm đổ bóng `shadow-2xl` |
| **Ngắt trang Chromium** | `break-after: page; page-break-after: always;` | Ngắt dòng bảng tự động theo chiều cao trang |
| **Khử trang trắng thừa** | `.printable-job-ticket:last-child { break-after: auto }` | Tương tự |

### 4.2 Cơ Chế DOM Sanitizer Bắt Buộc
Khi chuyển DOM sang iframe in ấn độc lập (`printTicketElement`):
- Bắt buộc gỡ bỏ `overflow`, `overflow-y`, `overflow-x`, `max-height`, `height`, `transform: scale`, `display: flex` trên phần tử gốc và các container cuộn màn hình.
- Mọi thẻ in ấn phải được đặt `display: block !important; overflow: visible !important;`.

### 4.3 Kiến Trúc Data Grid Co Giãn Kịch Đáy (Zero-Gap Full-Height Layout)
Để triệt tiêu hoàn toàn hiện tượng dải khoảng trắng lãng phí ở đáy và sọc tím (Unused Flex Space) trong Chrome DevTools:
- **Cấm gán cứng `maxHeight: calc(100vh - Xpx)`**: Thẻ cha của bảng đã mang `isolate flex-1 flex flex-col`, việc gán `maxHeight` cứng sẽ cắt ngắn bảng quá sớm và để hổng khoảng trống bên dưới.
- **Quy chuẩn co giãn 100%**: Container bảng con bắt buộc dùng `className="flex-1 min-h-0 overflow-auto relative"` kết hợp thanh phân trang Pagination bar mang class `shrink-0`.
- **Hiệu quả**: Bảng tự động tận dụng 100% chiều cao màn hình, thanh phân trang luôn tự động bám sát mép viền đáy dưới cùng, tăng diện tích hiển thị dữ liệu thực tế tại xưởng.

---

## 🤖 5. Cơ Chế Tự Kiểm Tra & Duy Trì (Automated Enforcement)

Mọi commit hoặc pull request phải vượt qua bài kiểm tra tự động tại:
- `src/test/design-system-compliance.test.ts`
- `src/test/app-routing.test.tsx`
- `src/test/dips-print-standard.test.ts`

Quy trình kích hoạt:
```powershell
npm test
```
Bài kiểm tra sẽ tự động quét mã nguồn và chặn đứng (throw error) nếu:
- `--radius` trong `src/styles.css` khác `2px`.
- Xuất hiện class cấm (`rounded-lg`, `rounded-xl`, `rounded-2xl`, v.v.) trong `src/components/ui/` hoặc các màn hình chính (`tracking.tsx`, `dashboard.tsx`, `orders.tsx`).
- Các cell số liệu trên bảng điều độ bị thiếu class `font-mono` hoặc `tabular-nums`.
- Tuyến đường điều hướng trên App Shell không khớp với định tuyến hệ thống.
