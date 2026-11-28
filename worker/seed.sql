-- Seed data for FinFlow

-- Categories
INSERT OR IGNORE INTO categories (name, type, icon, color) VALUES
  ('Ăn uống & Cafe', 'expense', 'restaurant', '#006948'),
  ('Nhà cửa & Tiện ích', 'expense', 'home', '#645EFB'),
  ('Di chuyển & Xăng xe', 'expense', 'local_gas_station', '#0284C7'),
  ('Mua sắm cá nhân', 'expense', 'shopping_bag', '#E11D48'),
  ('Giải trí & Xem phim', 'expense', 'movie', '#D97706'),
  ('Y tế & Sức khỏe', 'expense', 'medical_services', '#10B981'),
  ('Học tập & Phát triển', 'expense', 'school', '#0EA5E9'),
  ('Hóa đơn tiện ích', 'expense', 'bolt', '#4B41E1'),
  ('Quỹ dự phòng', 'expense', 'savings', '#64748B'),
  ('Lương & Thưởng', 'income', 'payments', '#006948'),
  ('Freelance', 'income', 'laptop_chromebook', '#645EFB'),
  ('Đầu tư tài chính', 'income', 'trending_up', '#D97706'),
  ('Khoản khác', 'both', 'category', '#64748B');

-- Accounts
INSERT OR IGNORE INTO accounts (name, type, account_number, balance, color) VALUES
  ('Vietcombank', 'bank', '8998', 34200000, '#006948'),
  ('Techcombank', 'bank', '2241', 12850000, '#E11D48'),
  ('Ví MoMo', 'ewallet', NULL, 1450000, '#AE2070'),
  ('Tiền mặt', 'cash', NULL, 820000, '#D97706');

-- Sample transactions (November 2026)
INSERT INTO transactions (type, amount, date, category, account, description, tags) VALUES
  ('income', 45000000, '2026-11-25', 'Lương & Thưởng', 'TCB-2241', 'Lương chuyển khoản T11', '#ChínhThức'),
  ('income', 3500000, '2026-11-22', 'Freelance', 'VCB-8998', 'Thiết kế hệ thống giao diện UI/UX', '#DựÁnPhụ'),
  ('expense', 1250000, '2026-11-26', 'Ăn uống & Cafe', 'MOMO', 'Mua sắm siêu thị cuối tuần', '#GiaĐình'),
  ('expense', 11500000, '2026-11-25', 'Nhà cửa & Tiện ích', 'TCB-2241', 'Thanh toán tiền thuê căn hộ', '#DàiHạn'),
  ('expense', 1840000, '2026-11-24', 'Ăn uống & Cafe', 'MOMO', 'Đi siêu thị WinMart Landmark 81', '#GiaĐình'),
  ('expense', 850000, '2026-11-23', 'Hóa đơn tiện ích', 'VCB-8998', 'Tiền điện EVN tháng 11', '#ĐiệnNước'),
  ('expense', 420000, '2026-11-20', 'Di chuyển & Xăng xe', 'CASH', 'Đổ xăng xe máy & Bảo dưỡng định kỳ', '#XeCộ'),
  ('expense', 360000, '2026-11-18', 'Ăn uống & Cafe', 'MOMO', 'Gặp gỡ bạn bè & Cafe tối', '#XãGiao'),
  ('expense', 1420000, '2026-11-15', 'Hóa đơn tiện ích', 'TCB-2241', 'Hóa đơn điện & nước sinh hoạt', '#ĐiệnNước'),
  ('expense', 2280000, '2026-11-12', 'Mua sắm cá nhân', 'MOMO', 'Mua sắm đồ gia dụng Uniqlo & Shopee', '#CáNhân'),
  ('expense', 2250000, '2026-11-08', 'Mua sắm cá nhân', 'VCB-8998', 'Giày thể thao & phụ kiện', '#CáNhân'),
  ('expense', 3100000, '2026-11-05', 'Ăn uống & Cafe', 'VCB-8998', 'Tiệc gia đình & thực phẩm tháng', '#GiaĐình'),
  ('expense', 1100000, '2026-11-03', 'Giải trí & Xem phim', 'MOMO', 'Vé xem phim CGV & Spotify', '#GiảiTrí'),
  ('expense', 650000, '2026-11-02', 'Di chuyển & Xăng xe', 'MOMO', 'Grab công tác tuần đầu tháng', '#DiChuyển');

-- Sample historical transactions (T8 - T10/2026)
INSERT INTO transactions (type, amount, date, category, account, description, tags) VALUES
  ('income', 48000000, '2026-10-25', 'Lương & Thưởng', 'TCB-2241', 'Lương chuyển khoản T10', '#ChínhThức'),
  ('expense', 9800000, '2026-10-28', 'Học tập & Phát triển', 'VCB-8998', 'Khóa học Quản trị Sản phẩm Quốc tế', '#GiáoDục'),
  ('expense', 9300000, '2026-10-05', 'Nhà cửa & Tiện ích', 'TCB-2241', 'Tiền thuê nhà & dịch vụ T10', '#DàiHạn'),
  ('income', 56000000, '2026-09-25', 'Lương & Thưởng', 'TCB-2241', 'Lương & Thưởng Quý 3', '#ChínhThức'),
  ('expense', 21000000, '2026-09-18', 'Nhà cửa & Tiện ích', 'VCB-8998', 'Đặt cọc tiền nhà 3 tháng', '#NhàỞ'),
  ('expense', 7200000, '2026-09-15', 'Giải trí & Xem phim', 'VCB-8998', 'Vé máy bay & Du lịch Phú Quốc', '#DuLịch'),
  ('expense', 5500000, '2026-09-12', 'Y tế & Sức khỏe', 'TCB-2241', 'Bảo hiểm sức khỏe PJICO hàng năm', '#BảoVệ'),
  ('income', 48500000, '2026-08-25', 'Lương & Thưởng', 'TCB-2241', 'Lương chuyển khoản T8', '#ChínhThức'),
  ('expense', 25500000, '2026-08-14', 'Mua sắm cá nhân', 'VCB-8998', 'Nâng cấp thiết bị làm việc', '#CôngViệc');

-- Sample budgets for November 2026 & October 2026
INSERT OR IGNORE INTO budgets (year, month, category, icon, limit_amount) VALUES
  (2026, 11, 'Ăn uống & Cafe', 'restaurant', 8000000),
  (2026, 11, 'Mua sắm cá nhân', 'shopping_bag', 4000000),
  (2026, 11, 'Nhà cửa & Tiện ích', 'apartment', 12000000),
  (2026, 11, 'Di chuyển & Xăng xe', 'local_gas_station', 2000000),
  (2026, 11, 'Giải trí & Xem phim', 'movie', 2500000),
  (2026, 11, 'Y tế & Sức khỏe', 'medical_services', 1500000),
  (2026, 11, 'Học tập & Phát triển', 'school', 3000000),
  (2026, 11, 'Quỹ dự phòng', 'savings', 4000000),
  (2026, 10, 'Ăn uống & Cafe', 'restaurant', 7500000),
  (2026, 10, 'Mua sắm cá nhân', 'shopping_bag', 3500000),
  (2026, 10, 'Nhà cửa & Tiện ích', 'apartment', 12000000),
  (2026, 10, 'Di chuyển & Xăng xe', 'local_gas_station', 2000000);
