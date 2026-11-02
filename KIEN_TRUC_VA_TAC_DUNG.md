# 🏛️ TÀI LIỆU KIẾN TRÚC VÀ TÁC DỤNG HỆ THỐNG — OMNIDECK ARENA

> **Phiên bản:** OmniDeck Arena 3.0 (UNO · Mèo Nổ · Kéo Búa Bao)
> **Cập nhật:** 01/11/2026

---

## 1. TỔNG QUAN HỆ THỐNG (SYSTEM OVERVIEW)

**OmniDeck Arena** là nền tảng giải trí trực tuyến thời gian thực, kết hợp:

1. **Game bài nhiều người chơi**: UNO (Classic / No Mercy / Flex) và Mèo Nổ — Exploding Kittens (kèm các bản mở rộng).
2. **Minigame solo minh bạch (Provably Fair)**: Kéo Búa Bao — đấu với nhà cái, trả thưởng 1:1.95, hòa hoàn tiền.
3. **Kinh tế tiền ảo khép kín**: Coins, Trung Tâm Làm Việc (Work System), cược phòng multiplayer (thưởng ×15–30 mức cược), Kho Đồ (Inventory), Giftcode và Chế độ Khách (Guest Mode).

> **Phạm vi:** dự án đã được thu gọn còn đúng 3 trò chơi trên. Toàn bộ game khác
> (Slots, Cases, Battle, Upgrade, Tài Xỉu, Mines, Goals, Roulette, Aviator, Chicken,
> Hi-Lo, Coinflip, Tiến Lên, Sâm) cùng hệ thống hòm/skin đã được xóa khỏi mã nguồn.

---

## 2. KIẾN TRÚC TỔNG THỂ (SYSTEM ARCHITECTURE)

Hệ thống theo mô hình **Client – Server thời gian thực (Full-Duplex)** qua WebSockets (Socket.IO), kết hợp REST API cho xác thực và dữ liệu tĩnh.

```text
                        +-------------------------------------+
                        |             NGƯỜI CHƠI              |
                        |   (Web Browser / Mobile Browser)    |
                        +------------------+------------------+
                                           |
                             HTTP / WSS    |
                                           v
+--------------------------------------------------------------------------------------+
|                                   FRONTEND (CLIENT)                                  |
|  React 18 · TypeScript · Vite · Tailwind CSS · Framer Motion · Web Audio API          |
|                                                                                      |
|  App.tsx (BrowserRouter + GameSocketProvider)                                        |
|    /dashboard   /play   /room/:roomId   /room-id                                       |
|    /hustle      /leaderboard             /inventory      /rps                          |
|                                                                                      |
|  [DashboardView] [LobbyView/RoomView] [AppShell] [TableView] [RpsView] [WorkView]     |
+------------------------------------------+-------------------------------------------+
                                           |
                           Socket.IO Events | REST API (/api/auth, /api/user, ...)
                                           v
+--------------------------------------------------------------------------------------+
|                                   BACKEND (SERVER)                                   |
|  Node.js · Express · Socket.IO · TypeScript                                          |
|  Lưu trữ: JSON cục bộ (data/*.json) + tùy chọn Upstash Redis                          |
|                                                                                      |
|  sockets/gameHandlers.ts  —  toàn bộ sự kiện socket                                  |
|       |                                                                              |
|       +--> UserManager   (auth, ví, thống kê, inventory)                             |
|       +--> WorkManager   (thử thách gõ từ)                                            |
|       +--> CasinoEngine  (Kéo Búa Bao + Provably Fair)                               |
|       +--> RoomManager   (phòng, cược, chat, bot)                                     |
|                 |                                                                    |
|                 +--> UnoGame · ExplodingKittensGame · BotController                   |
+--------------------------------------------------------------------------------------+
```

---

## 3. CHI TIẾT CÁC THÀNH PHẦN & TÁC DỤNG

### A. Nền tảng Kinh tế & Quản lý Người dùng

| Module / File | Vai trò & Tác dụng |
| :--- | :--- |
| **`UserManager.ts`** | Đăng ký, đăng nhập, đăng xuất; mật khẩu băm SHA-256 kèm `salt` ngẫu nhiên 16 byte. Quản lý số dư (`balance`): tặng **500 🪙** cho tài khoản mới. Cung cấp `addBalance()`, `deductBalance()`, `getBalance()`, lịch sử giao dịch, thống kê thắng/thua và bảng xếp hạng theo từng game hoặc tổng. |
| **`GiftcodeManager.ts`** | Quản lý giftcode (thưởng coins), hỗ trợ mã dùng một lần và mã lặp lại; lưu trạng thái sử dụng theo người chơi. |
| **`AuthContext.tsx`** | Giữ phiên đăng nhập ở client bằng Bearer Token trong `localStorage`/`sessionStorage`, tự khôi phục phiên và hỗ trợ Chế độ Khách. |
| **`redisRest.ts`** | Đồng bộ users, sessions, giftcodes, transactions lên Upstash Redis (tùy chọn). Không cấu hình thì chỉ ghi file JSON cục bộ. |

---

### B. Hệ thống Làm việc kiếm tiền (Work System)

| Module / File | Vai trò & Tác dụng |
| :--- | :--- |
| **`WorkManager.ts`** | Sinh từ ngẫu nhiên từ kho từ vựng song ngữ Việt – Anh. Mỗi từ có hạn **15 giây** để gõ; không cooldown giữa các lượt. Gõ đúng 100% nhận ngay **+1.000 🪙**. Server giữ đáp án nên client không thể gian lận. |
| **`WorkView.tsx`** | Giao diện gõ từ kiếm coins. Chặn chuột phải, dán, `Ctrl+C/V/A` và `user-select` để hạn chế copy; tô màu từng ký tự đã gõ (xanh đúng / đỏ sai). |

---

### C. Kéo Búa Bao — Provably Fair (Solo vs Nhà cái)

| Module / File | Vai trò & Tác dụng |
| :--- | :--- |
| **`CasinoEngine.ts`** | Xử lý cược Kéo Búa Bao: kiểm tra mức cược **10 – 5.000 🪙**, trừ tiền, sinh lựa chọn của nhà cái, trả thưởng **×1.95** khi thắng và hoàn tiền khi hòa. Kết quả gắn với `serverSeed`, `clientSeed`, `nonce`. |
| **`fair.ts`** | Sinh seed và hàm `drawFloat()` từ SHA-256; server công bố `seedHash` trước và lộ `serverSeed` sau để người chơi tự kiểm chứng. |
| **`RpsView.tsx`** | Bàn chơi Kéo Búa Bao: chọn cửa, chọn mức cược, hiệu ứng “ra tay”, hiển thị kết quả và hộp Provably Fair. |
| **`shared.tsx`** | Thành phần dùng chung cho casino: chọn mức cược, hộp Fairness, thanh tiêu đề. |

---

### D. Kho Đồ & Vật phẩm rơi

| Module / File | Vai trò & Tác dụng |
| :--- | :--- |
| **`ItemDropManager.ts`** | Danh mục vật phẩm theo 5 độ hiếm và hàm quay trọng số: 55% Trắng, 27% Xanh, 12% Tím, 5% Đỏ, 1% Vàng. Mỗi vật phẩm có giá trị coin ngẫu nhiên trong khoảng của độ hiếm. |
| **Nguồn vật phẩm** | Mỗi trận thắng multiplayer (UNO / Mèo Nổ) và mỗi ván Kéo Búa Bao thắng đều rơi 1 vật phẩm. Sự kiện `inventory:item-gained` thông báo realtime cho người chơi. |
| **`InventoryView.tsx`** | Lọc theo độ hiếm, sắp xếp theo ngày/giá trị, bán từng món hoặc bán tất cả để nhận coins. |

---

### E. Giao diện Điều hướng & Phòng đấu nhiều người

| Module / File | Vai trò & Tác dụng |
| :--- | :--- |
| **`DashboardView.tsx`** (Navigation Panel) | Trung tâm điều hướng tại `/dashboard`: thẻ game UNO, Mèo Nổ, Kéo Búa Bao, Kho Đồ, Đi Làm; kèm bảng Top Giàu Coins và Top Thắng Ván. |
| **`AppShell.tsx`** | Khung chung: sidebar điều hướng dọc (thu gọn trên mobile), header tài khoản/số dư, các nút Giftcode và Chuyển Tiền, thống kê chân trang. |
| **`LobbyView.tsx`** (`/play`) | Tạo/vào phòng bằng mã 6 ký tự, chọn game (chỉ UNO và Mèo Nổ), chọn chế độ UNO hoặc bản mở rộng Mèo Nổ, đặt cược phòng bắt buộc 10 – 5.000 🪙 (mặc định 50). |
| **`RoomManager.ts`** | Quản lý vòng đời phòng: mã phòng, chủ phòng, ready-up, kick, chat, bot AI. Giới hạn người chơi: UNO 2–8, Mèo Nổ 2–5. Trừ cược khi bắt đầu, chia thưởng khi kết thúc, hoàn cược nếu rời phòng trước khi chơi. |
| **`gameHandlers.ts`** | Xử lý toàn bộ sự kiện Socket.IO: phòng, hành động game, chat, work, Kéo Búa Bao, inventory, ví, giftcode và đồng bộ số dư realtime. |
| **`TableView.tsx` / `OpponentSeat.tsx` / `VictoryModal.tsx`** | Khung bàn đấu dùng chung: sắp xếp chỗ ngồi, hiệu ứng chia bài, vùng thả bài và bảng kết quả. |
| **`UnoTableView.tsx` / `ExplodingKittensTableView.tsx`** | Giao diện riêng từng game: bài trên tay, modal chọn màu, cửa sổ Nope 3 giây, modal gỡ bom 10 giây. |

---

## 4. LUỒNG DỮ LIỆU & BẢO MẬT (DATA FLOW & SECURITY)

1. **Server-Authoritative**:
   - Server giữ trạng thái gốc và bộ bài bí mật; client chỉ nhận dữ liệu đã che.
   - Bài trên tay đối thủ chỉ còn metadata: `{ cardCount, hasCalledUno, connected, rank }`.
   - Hiệu ứng riêng tư (Xem Tương Lai, vị trí gỡ bom) chỉ gửi tới socket của người chơi đó.
2. **Provably Fair**:
   - Trước ván, server gửi `seedHash` (SHA-256). Sau ván, server công bố `serverSeed` để người chơi tự băm và đối chiếu.
3. **Chống gian lận kinh tế**:
   - Mọi khoản trừ/cộng coins đều diễn ra ở server; client không thể sửa số dư.
   - Cược phòng bị trừ khi ván bắt đầu và được hoàn nếu phòng tan trước giờ chơi.
4. **Đồng bộ thời gian thực**:
   - Sự kiện `balance_updated` được đẩy tới đúng socket mỗi khi số dư thay đổi.

---

## 5. THIẾT KẾ GIAO DIỆN (DESIGN SYSTEM)

Giao diện theo phong cách **Dark Gaming / Cyber Casino** hiện đại, kết hợp glassmorphism và micro-interactions.

### A. Bảng màu chủ đạo
- **Nền**: Deep Space Slate (`#020617` – `bg-slate-950`) giúp dịu mắt khi chơi ban đêm.
- **Bàn đấu**: `table.dark` (`#0d2818`), `table.felt` (`#165b33`), `table.wood` (`#3e1f0c`), `table.gold` (`#e0a96d`).
- **Lá bài / trạng thái**: đỏ `#ff5555`, xanh dương `#00aaee`, xanh lá `#55aa55`, vàng `#ffaa00`, đen `#1e293b`.

### B. Nghệ thuật chữ
- Font chính: **Be Vietnam Pro** / **Plus Jakarta Sans**, hiển thị tiếng Việt có dấu chuẩn.
- Gradient text cho số dư và danh hiệu; `font-mono` cho hash / seed / đồng hồ đếm ngược.

### C. Hiệu ứng
- Glassmorphism: `backdrop-blur-md`, `bg-gray-900/60`, viền `border-white/10`.
- Framer Motion: hover nâng thẻ, lật bài, rung khi nổ bom, nhấp nháy nút hành động.
- Scrollbar tùy biến mảnh 6px, màu indigo bo tròn.

### D. Trải nghiệm & khung chung
- Sidebar dọc cố định, thu gọn thành icon trên mobile.
- `user-select: none` toàn trang để tránh bôi đen khi thao tác bài.
- Chế độ Khách cho phép chơi thử không cần tài khoản (không nhận thưởng coins).
