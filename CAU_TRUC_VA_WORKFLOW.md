# 📐 TÀI LIỆU CẤU TRÚC VÀ WORKFLOW HỆ THỐNG — OMNIDECK ARENA

> **Dành cho:** Kỹ sư phát triển, lập trình viên mới tiếp nhận dự án (Onboarding Guide).
> **Phiên bản:** OmniDeck Arena v3.0 (UNO · Mèo Nổ · Kéo Búa Bao).
> **Cập nhật:** 01/11/2026.

---

## 📚 MỤC LỤC

1. [Tổng Quan Hệ Thống](#1-tổng-quan-hệ-thống)
2. [Kiến Trúc Kỹ Thuật](#2-kiến-trúc-kỹ-thuật)
3. [Cấu Trúc Thư Mục Toàn Dự Án](#3-cấu-trúc-thư-mục-toàn-dự-án)
4. [Các Workflow Hoạt Động Cốt Lõi](#4-các-workflow-hoạt-động-cốt-lõi)
   - [Workflow 1: Xác Thực & Phiên Người Dùng](#workflow-1-xác-thực--phiên-người-dùng)
   - [Workflow 2: Hệ Thống Tiền Tệ & Giao Dịch](#workflow-2-hệ-thống-tiền-tệ--giao-dịch)
   - [Workflow 3: Trung Tâm Đi Làm Kiếm Tiền](#workflow-3-trung-tâm-đi-làm-kiếm-tiền)
   - [Workflow 4: Đấu Trường Bài Multiplayer](#workflow-4-đấu-trường-bài-multiplayer)
   - [Workflow 5: Kéo Búa Bao Provably Fair](#workflow-5-kéo-búa-bao-provably-fair)
   - [Workflow 6: Hệ Thống Kho Đồ](#workflow-6-hệ-thống-kho-đồ)
5. [Bảng Tra Cứu Giao Tiếp Real-time](#5-bảng-tra-cứu-giao-tiếp-real-time)
6. [Hướng Dẫn Cài Đặt, Kiểm Thử & Mở Rộng](#6-hướng-dẫn-cài-đặt-kiểm-thử--mở-rộng)

---

## 1. TỔNG QUAN HỆ THỐNG

**OmniDeck Arena** là nền tảng giải trí trực tuyến thời gian thực, kết hợp:

- **Game bài nhiều người chơi**: UNO (Classic / No Mercy / Flex, hỗ trợ Universal Stacking) và Mèo Nổ — Exploding Kittens (kèm các bản mở rộng Imploding, Streaking, Barking, Timebomb).
- **Minigame solo minh bạch**: Kéo Búa Bao — đấu với nhà cái, thắng ×1.95, hòa hoàn tiền, có kiểm chứng Provably Fair.
- **Kinh tế & Làm việc**: Kiếm coins bằng cách gõ từ (không cooldown, +1.000 🪙/lượt), cược phòng PVP nhân thưởng ×15–×30, Kho Đồ bán vật phẩm, Giftcode và Chuyển Tiền.

> Toàn bộ game khác (Slots, Cases, Battle, Upgrade, Tài Xỉu, Mines, Goals, Roulette,
> Aviator, Chicken, Hi-Lo, Coinflip, Tiến Lên, Sâm) đã được xóa khỏi mã nguồn.

---

## 2. KIẾN TRÚC KỸ THUẬT

```text
                        [Trình Duyệt Khách Hàng (Browser Client)]
                              React 18 + Vite + Tailwind CSS
                                             │
              ┌──────────────────────────────┴──────────────────────────────┐
              │ HTTP REST API (/api/...)                                    │ WebSockets (Socket.IO)
              ▼                                                             ▼
   ┌──────────────────────────┐                                  ┌──────────────────────────┐
   │     Express Router       │                                  │  Socket Event Dispatcher │
   │ - Auth & User Profile    │                                  │ - Game Action Router     │
   │ - Inventory & Wallet     │                                  │ - Room Lobby Manager     │
   │ - Leaderboard Queries    │                                  │ - Work / RPS / Wallet    │
   └──────────────────────────┘                                  └──────────────────────────┘
              │                                                             │
              └──────────────────────────────┬──────────────────────────────┘
                                             ▼
                              ┌─────────────────────────────────┐
                              │      CORE ENGINE ARCHITECTURE   │
                              │ • UserManager  (Users & Wallet) │
                              │ • RoomManager  (Lobby, Turn)    │
                              │ • BaseGame     (State Masking)  │
                              │ • UnoGame / ExplodingKittensGame│
                              │ • CasinoEngine (RPS + Fairness) │
                              │ • WorkManager  (Typing Challenge)│
                              └─────────────────────────────────┘
                                             │
                                             ▼
                              ┌─────────────────────────────────┐
                              │       PERSISTENCE STORAGE       │
                              │ • data/users.json (File)        │
                              │ • Upstash Redis REST (Optional) │
                              └─────────────────────────────────┘
```

- **Backend Runtime**: Node.js, Express, Socket.IO, TypeScript.
- **Security & Cheating Prevention**: State-Masking — server chỉ gửi cho mỗi người chơi những lá bài họ được phép thấy; giấu bài đối thủ và bài nọc.
- **Provably Fair**: Kéo Búa Bao dùng SHA-256 commit/reveal (`seedHash` công bố trước, `serverSeed` lộ sau).
- **Persistence**: Ghi file JSON cục bộ; nếu cấu hình Upstash Redis thì Redis là nguồn dữ liệu chính khi khởi động.

---

## 3. CẤU TRÚC THƯ MỤC TOÀN DỰ ÁN

```text
proj/
├── client/                          # MÃ NGUỒN FRONTEND (React 18 + TypeScript)
│   └── src/
│       ├── components/              # Các UI Component
│       │   ├── auth/                # Modal đăng nhập / đăng ký (AuthModal.tsx)
│       │   ├── casino/              # Kéo Búa Bao + thành phần casino dùng chung
│       │   ├── dashboard/           # Trung tâm chọn dịch vụ (DashboardView.tsx)
│       │   ├── exploding-kittens/   # Giao diện & hiệu ứng Mèo Nổ
│       │   ├── inventory/           # Kho đồ & bán vật phẩm (InventoryView.tsx)
│       │   ├── layout/              # Khung giao diện chính & Sidebar (AppShell.tsx)
│       │   ├── leaderboard/         # Bảng xếp hạng cao thủ
│       │   ├── lobby/               # Sảnh chờ tạo/vào phòng cược (LobbyView.tsx)
│       │   ├── table/               # Bàn chơi game bài chung (TableView.tsx)
│       │   ├── uno/                 # Giao diện & lá bài UNO
│       │   ├── wallet/              # Giftcode & Chuyển tiền
│       │   └── work/                # Gõ phím kiếm tiền chống copy (WorkView.tsx)
│       ├── context/                 # React Context (AuthContext.tsx)
│       ├── hooks/                   # Custom Hooks (GameSocketContext, useGameSocket)
│       ├── i18n/                    # Đa ngôn ngữ Việt / Anh (dict.ts, LanguageContext)
│       ├── pages/                   # Trang định tuyến theo URL
│       ├── types/                   # Khai báo TypeScript toàn client (game.ts)
│       ├── utils/                   # Tiện ích (sound.ts, handReorder.ts)
│       ├── App.tsx                  # Khởi tạo React Router & bọc Providers
│       └── main.tsx
│
├── server/                          # MÃ NGUỒN BACKEND (Node.js + Socket.IO)
│   └── src/
│       ├── auth/                    # User, mật khẩu, coins, kho đồ (UserManager.ts)
│       │                            # Giftcode (GiftcodeManager.ts)
│       ├── engines/                 # Logic game engine độc lập
│       │   ├── BaseGame.ts          # Abstract class: chia bài, lượt, ngắt kết nối
│       │   ├── uno/                 # UNO engine (UnoGame.ts, UnoDeck.ts, types.ts)
│       │   ├── exploding-kittens/   # Mèo Nổ engine & mở rộng
│       │   ├── casino/              # Kéo Búa Bao (CasinoEngine.ts) + fair.ts
│       │   ├── inventory/           # Vật phẩm rơi theo trọng số (ItemDropManager.ts)
│       │   ├── work/                # Thử thách gõ từ (WorkManager.ts)
│       │   └── ai/                  # Bot AI (BotController + strategies)
│       ├── rooms/                   # Quản lý phòng chơi, cược phòng (RoomManager.ts)
│       ├── sockets/                 # Socket.IO Event Handlers (gameHandlers.ts)
│       ├── storage/                 # Đồng bộ Redis & fallback file JSON (redisRest.ts)
│       └── server.ts                # Entrypoint Express & Socket.IO
│
├── Dockerfile
├── docker-compose.yml
├── render.yaml
└── README.md
```

---

## 4. CÁC WORKFLOW HOẠT ĐỘNG CỐT LÕI

### Workflow 1: Xác Thực & Phiên Người Dùng

1. **Đăng Ký (`POST /api/auth/register`)**:
   - Mật khẩu băm bằng **SHA-256 + salt 16 byte** ngẫu nhiên (`crypto.randomBytes`).
   - Tài khoản mới nhận **500 🪙** khởi tạo.
2. **Đăng Nhập (`POST /api/auth/login`)**:
   - Kiểm tra hash mật khẩu, sinh Bearer Token lưu ở `data/sessions.json` (hoặc Redis).
   - Trả về `PublicUser` gồm `balance`, `stats` và `inventory`.
3. **Chế Độ Khách (Guest Mode)**:
   - Không cần đăng nhập vẫn có thể vào phòng chơi thử, nhưng không có số dư và không nhận thưởng.

---

### Workflow 2: Hệ Thống Tiền Tệ & Giao Dịch

1. **Quản Lý Số Dư Tập Trung (`UserManager.ts`)**:
   - `addBalance(userId, amount, reason)`: cộng coins và ghi nhật ký giao dịch.
   - `deductBalance(userId, amount, reason)`: kiểm tra `balance >= amount`, khấu trừ an toàn (chặn số âm).
   - `transferBalance(senderId, recipientQuery, amount, note)`: chuyển coins giữa người chơi.
2. **Đồng Bộ Realtime Không Cần Tải Lại Trang**:
   ```typescript
   socket.emit('balance_updated', { balance: newBalance });
   ```
   - Client bắt sự kiện và cập nhật `user.balance` trên header ngay lập tức.
3. **Giftcode (`POST /api/giftcode/redeem`)**:
   - Mã có thể dùng một lần hoặc lặp lại; cộng coins trực tiếp vào ví.

---

### Workflow 3: Trung Tâm Đi Làm Kiếm Tiền

1. **Yêu cầu từ vựng (`work:request-word`)**:
   - `WorkManager` **không áp cooldown** — làm liên tục, xong lượt nào ra từ mới ngay.
   - Chọn ngẫu nhiên 1 từ trong kho từ vựng song ngữ Việt – Anh.
   - Hạn gõ **15 giây**.
2. **Gửi kết quả (`work:submit-word`)**:
   - So khớp chuỗi đã chuẩn hóa (lowercase, trim).
   - Đúng 100%: cộng ngay **+1.000 🪙** vào ví.
3. **Chống Gian Lận (Anti-Copy)**:
   - Chặn chuột phải, vô hiệu hóa bôi đen (`user-select: none`).
   - Chặn dán và phím tắt `Ctrl+C/V/A`.
   - Tự động giữ focus ô nhập.

---

### Workflow 4: Đấu Trường Bài Multiplayer

1. **Khấu Trừ Cược Trước (Upfront Bet Deduction)**:
   - Tạo phòng (`create_room`): chủ phòng bị trừ `betAmount` ngay.
   - Vào phòng (`join_room`): kiểm tra và trừ cược ngay tại cửa phòng; không đủ tiền thì từ chối.
   - Cược phòng bắt buộc **10 – 5.000 🪙** (mặc định 50).
2. **Hoàn Tiền Công Bằng (Refund)**:
   - Rời phòng hoặc bị kick trước khi trận bắt đầu: hoàn 100% tiền cược.
   - Phòng bị giải tán: hoàn tiền cho tất cả người chơi còn lại.
3. **Bảo Mật State Masking**:
   - `BaseGame.getMaskedState(playerId)`: bài nọc và bài đối thủ bị ẩn thành metadata.
   - Client không thể xem trộm bài đối phương qua DevTools.
4. **Trả Thưởng Người Thắng ×15 – ×30**:
   - Khi ván kết thúc (`onGameOver`), server sinh hệ số ngẫu nhiên 15–30:
     `Tiền thưởng = Mức cược phòng × Multiplier (15–30)`.
   - Chia đều cho các người thắng đã đăng nhập, thông báo trên chat và cập nhật bảng xếp hạng.
5. **Giới Hạn Người Chơi**:
   - UNO: 2–8 người.
   - Mèo Nổ: 2–5 người.
   - Có thể thêm bot AI để lấp chỗ trống.

---

### Workflow 5: Kéo Búa Bao Provably Fair

1. **Đặt Cược (`casino:rps:bet`)**:
   - Chọn `rock` / `paper` / `scissors`, mức cược **10 – 5.000 🪙**.
   - Server kiểm tra số dư và trừ cược.
2. **Sinh Kết Quả**:
   - Tạo `serverSeed`, `clientSeed`, `nonce`; dùng `drawFloat()` (SHA-256) để chọn nước đi của nhà cái.
   - Trước ván, client nhận `seedHash`; sau ván, client nhận `serverSeed` để tự kiểm chứng.
3. **Trả Thưởng**:
   - Thắng: nhận `floor(cược × 1.95)`.
   - Hòa: hoàn đúng tiền cược.
   - Thua: mất tiền cược.

---

### Workflow 6: Hệ Thống Kho Đồ

1. **Nguồn Vật Phẩm**:
   - Thắng trận multiplayer (UNO / Mèo Nổ): mỗi người thắng nhận 1 vật phẩm.
   - Thắng Kéo Búa Bao: nhận 1 vật phẩm ngay trong kết quả ván.
   - Tỷ lệ rơi theo độ hiếm: 55% Trắng, 27% Xanh, 12% Tím, 5% Đỏ, 1% Vàng.
2. **Lưu Trữ Trong Hồ Sơ Người Dùng**:
   - Mỗi vật phẩm có ID duy nhất, tên, độ hiếm (`white` → `gold`), giá trị coins và icon.
   - Dữ liệu nằm trong `user.inventory` và được trả về qua `GET /api/inventory`.
3. **Bán Lấy Tiền Mặt (Sell Items)**:
   - Bán từng món (`inventory:sell`) hoặc bán tất cả (`inventory:sell-all`).
   - Coins được cộng ngay vào ví và đồng bộ realtime qua `balance_updated`.
4. **Thông Báo Realtime**:
   - Khi nhận vật phẩm từ trận thắng, server phát `inventory:item-gained` tới đúng socket; trang Kho Đồ tự tải lại và hiện toast.

---

## 5. BẢNG TRA CỨU GIAO TIẾP REAL-TIME

### Socket.IO Events

| Kênh Sự Kiện | Chiều | Tham Số Đầu Vào | Dữ Liệu Trả Về / Tác Dụng |
| :--- | :---: | :--- | :--- |
| `balance_updated` | Server → Client | `{ balance: number }` | Đồng bộ số dư trên header realtime |
| `create_room` | Client → Server | `{ playerName, avatar, userId, betAmount }` | Tạo phòng và trừ cược của chủ phòng |
| `join_room` | Client → Server | `{ roomId, playerName, avatar, userId }` | Vào phòng và trừ cược của người chơi |
| `leave_room` | Client → Server | `{ roomId, playerId }` | Rời phòng, hoàn cược nếu chưa bắt đầu |
| `remove_bot` | Client → Server | `{ roomId, requesterId, targetPlayerId }` | Kick bot/người chơi, hoàn cược nếu chưa bắt đầu |
| `add_bot` | Client → Server | `{ roomId, requesterId }` | Thêm bot AI vào phòng |
| `update_settings` | Client → Server | `{ roomId, requesterId, settings }` | Cập nhật game, chế độ, luật, mức cược |
| `set_ready` | Client → Server | `{ roomId, playerId, isReady }` | Bật/tắt trạng thái sẵn sàng |
| `start_game` | Client → Server | `{ roomId, requesterId }` | Bắt đầu trận, trừ cược và khởi tạo engine |
| `game_action` | Client → Server | `{ roomId, playerId, action }` | Gửi hành động chơi (đánh bài, rút bài...) |
| `restart_game` | Client → Server | `{ roomId, requesterId }` | Chơi lại sau khi kết thúc |
| `send_chat` | Client → Server | `{ roomId, senderId, senderName, text }` | Gửi tin nhắn phòng |
| `reconnect_session` | Client → Server | `{ sessionId, roomId }` | Khôi phục phiên sau khi mất kết nối |
| `get_leaderboard` | Client → Server | `{ gameType }` | Lấy bảng xếp hạng (`all` / `uno` / `exploding-kittens` / `money`) |
| `work:request-word` | Client → Server | `{ userId, lang }` | Lấy từ vựng mới (không cooldown) |
| `work:submit-word` | Client → Server | `{ userId, word }` | Nộp từ; đúng 100% thưởng +1.000 🪙 |
| `casino:rps:bet` | Client → Server | `{ userId, choice, amount }` | Đặt cược Kéo Búa Bao và nhận kết quả |
| `inventory:get` | Client → Server | `{ userId }` | Lấy danh sách vật phẩm trong kho |
| `inventory:sell` | Client → Server | `{ userId, itemId }` | Bán 1 vật phẩm, cộng coins |
| `inventory:sell-all` | Client → Server | `{ userId }` | Bán toàn bộ kho một lần |
| `inventory:item-gained` | Server → Client | `{ item: InventoryItem }` | Thông báo vật phẩm vừa rơi sau trận thắng |
| `wallet:transfer` | Client → Server | `{ senderId, recipientQuery, amount, note }` | Chuyển coins cho người chơi khác |
| `wallet:get-history` | Client → Server | `{ userId }` | Lấy lịch sử giao dịch ví |
| `wallet:search-users` | Client → Server | `{ query }` | Tìm người nhận khi chuyển tiền |
| `wallet:received` | Server → Client | `{ senderName, amount, note, ... }` | Thông báo realtime khi nhận tiền |
| `giftcode:redeem` | Client → Server | `{ userId, code }` | Kích hoạt giftcode |
| `user:subscribe` | Client → Server | `{ userId }` | Đăng ký nhận thông báo cá nhân |

### REST API Endpoints

| Phương Thức | Đường Dẫn | Chức Năng |
| :--- | :--- | :--- |
| `GET` | `/api/health` | Kiểm tra trạng thái server |
| `POST` | `/api/auth/register` | Đăng ký tài khoản (tặng 500 🪙) |
| `POST` | `/api/auth/login` | Đăng nhập tài khoản |
| `POST` | `/api/auth/logout` | Đăng xuất, thu hồi phiên |
| `GET` | `/api/auth/me` | Thông tin tài khoản hiện tại kèm số dư và kho đồ |
| `GET` | `/api/leaderboard?gameType=all` | Bảng xếp hạng theo game hoặc top đại gia (`money`) |
| `GET` | `/api/user/balance` | Lấy số dư hiện tại |
| `GET` | `/api/inventory` | Lấy kho đồ (yêu cầu Bearer Token) |
| `POST` | `/api/wallet/transfer` | Chuyển coins |
| `GET` | `/api/wallet/transactions` | Lịch sử giao dịch |
| `GET` | `/api/wallet/search` | Tìm người chơi để chuyển tiền |
| `POST` | `/api/giftcode/redeem` | Kích hoạt giftcode |

---

## 6. HƯỚNG DẪN CÀI ĐẶT, KIỂM THỬ & MỞ RỘNG

### 1. Khởi Động & Build Hệ Thống

```bash
# Cài đặt thư viện (workspace root):
npm install

# Kiểm tra Unit Tests (UNO + Mèo Nổ):
npm run test:server

# Build mã nguồn production:
npm run build

# Khởi chạy server production (cổng mặc định 3000):
npm start
```

Chạy development:

```bash
npm run dev:server   # API + Socket.IO với live reload
npm run dev:client   # Vite HMR (http://localhost:5173)
```

### 2. Quy Trình Thêm Một Game Mới

Khi muốn bổ sung một trò chơi mới (ví dụ: Blackjack):

1. **Tạo Engine độc lập** trong `server/src/engines/<game-name>/`:
   - Kế thừa `BaseGame` nếu là game phòng nhiều người.
   - Hoặc tạo engine độc lập nhận `UserManager` nếu là minigame solo.
2. **Đăng ký sự kiện** trong `server/src/sockets/gameHandlers.ts`:
   - Dùng `userManager.deductBalance` và `userManager.addBalance` cho mọi giao dịch.
   - Nếu là game phòng, mở rộng `RoomManager` (giới hạn người chơi, factory engine).
3. **Tạo Component hiển thị** trong `client/src/components/<game-name>/`:
   - Kết nối qua `useGameSocketContext()`.
   - Thêm thẻ vào `DashboardView.tsx` và mục điều hướng trong `AppShell.tsx`.
4. **Đăng ký Route** trong `client/src/App.tsx` và bổ sung type tương ứng trong `client/src/types/game.ts`.
5. **Cập nhật i18n** trong `client/src/i18n/dict.ts` cho cả `vi` và `en`.
