# FinFlow — Quản lý tài chính cá nhân

Ứng dụng quản lý chi tiêu cá nhân với thiết kế FinFlow, powered by **React + Vite** + **Cloudflare Workers** + **Cloudflare D1**.

---

## 🚀 Cài đặt & Chạy

### 1. Cài dependencies

```bash
npm install
```

### 2. Chạy local (dev mode)

```bash
# Terminal 1 — Cloudflare Worker (API)
npm run worker:dev

# Terminal 2 — React Vite (Frontend)
npm run dev
```

Mở trình duyệt: http://localhost:5173

---

## ☁️ Deploy lên Cloudflare

### Bước 1: Đăng nhập Wrangler

```bash
npx wrangler login
```

### Bước 2: Tạo D1 database

```bash
npx wrangler d1 create finflow-db
```

Sau khi chạy, copy `database_id` và cập nhật vào `wrangler.toml`:

```toml
[[ d1_databases ]]
binding = "DB"
database_name = "finflow-db"
database_id = "YOUR_DATABASE_ID_HERE"   # <-- thay vào đây
```

### Bước 3: Khởi tạo schema & seed data

```bash
# Tạo bảng
npx wrangler d1 execute finflow-db --file=worker/schema.sql

# Chèn dữ liệu mẫu
npx wrangler d1 execute finflow-db --file=worker/seed.sql
```

### Bước 4: Deploy Worker (API)

```bash
npm run worker:deploy
```

Sau khi deploy, Worker URL sẽ có dạng: `https://finflow.<your-subdomain>.workers.dev`

Cập nhật `vite.config.js` hoặc tạo biến môi trường `VITE_API_BASE` nếu cần.

### Bước 5: Build & Deploy Frontend (Cloudflare Pages)

```bash
npm run build
npx wrangler pages deploy dist --project-name=finflow
```

---

## 📁 Cấu trúc dự án

```
├── src/
│   ├── components/
│   │   ├── Layout/
│   │   │   ├── Sidebar.jsx
│   │   │   └── Header.jsx
│   │   ├── TransactionDrawer.jsx
│   │   └── UndoToast.jsx
│   ├── pages/
│   │   ├── Dashboard.jsx
│   │   ├── Transactions.jsx
│   │   ├── Budget.jsx
│   │   └── Reports.jsx
│   ├── utils/
│   │   ├── api.js
│   │   └── format.js
│   ├── App.jsx
│   └── main.jsx
├── worker/
│   ├── src/
│   │   └── index.js      # Cloudflare Worker API
│   ├── schema.sql         # D1 database schema
│   └── seed.sql           # Dữ liệu mẫu
├── wrangler.toml
└── package.json
```

---

## 🎨 Thiết kế

Dựa trên Google Stitch prototype **FinFlow – Quản lý tài chính cá nhân**:

| Màn hình | Mô tả |
|----------|-------|
| **Tổng quan** | Dashboard KPI, biểu đồ dòng tiền, cơ cấu chi tiêu |
| **Thu & Chi** | Bảng giao dịch, lọc nâng cao, thêm/sửa/xóa, undo |
| **Ngân sách** | Hạn mức danh mục, cảnh báo 80%+, alert vượt chi |
| **Báo cáo** | Trend chart thu/chi 12 tháng, top 5 chi lớn |

**Tech stack:** React 18 · Tailwind CSS · Recharts · Cloudflare Workers · Cloudflare D1 · Cloudflare Pages
