# NamBattle — Đấu Trường Từ Vựng Tiếng Anh 2 Người

Ứng dụng web thi đấu từ vựng tiếng Anh thời gian thực cho 2 người chơi trên **máy tính và điện thoại (kể cả khác mạng Wi-Fi / 4G / 5G)**, hỗ trợ nhập file Excel (`.xlsx`, `.xls`, `.csv`), phát âm `en-US` và 3 chế độ chơi đối kháng.

## Tính năng chính

1. **Nhập & nhận diện thông minh file Excel (`.xlsx`, `.xls`, `.csv`):**
   - Hỗ trợ file chuẩn 2–3 cột (Cột A: Từ tiếng Anh, Cột B: Nghĩa tiếng Việt tách nhiều nghĩa bằng `;` hoặc `,`, Cột C tùy chọn: Phiên âm/Ví dụ) **và** tự động nhận diện workbook nhiều sheet (bao gồm cả sheet ẩn, dòng ghi chú phía trên, chọn sheet hoặc gộp nhiều sheet, đổi ánh xạ cột).
   - Tự động bỏ qua dòng tiêu đề, cắt khoảng trắng, bỏ qua dòng trống/thiếu dữ liệu.
   - Nút **Dùng bộ từ mẫu (Sample Data)** (15 từ sẵn có) và **Tải file mẫu (`.xlsx`)**.
2. **Hệ thống phòng đấu đa thiết bị & đa mạng:**
   - Tạo mã phòng 4–6 ký tự kèm **Link mời** và **Mã QR** để điện thoại quét và vào phòng nhanh.
   - Đồng bộ đa lớp: **Firebase Realtime Database (tùy chọn Cloud Relay)** cho Wi-Fi ↔ 4G/5G siêu ổn định, **PeerJS (WebRTC) + OpenRelay STUN/TURN (port 443/80)** cho kết nối P2P xuyên NAT, **Local HTTP Relay (`server.py`)** cho mạng LAN/cùng máy và **BroadcastChannel** cho nhiều tab.
   - Tự động kết nối lại (`SYNC_REQUEST`) khi người chơi điện thoại chuyển mạng hoặc mở lại tab, kèm biểu tượng thiết bị (`Máy tính` / `Điện thoại`).
3. **Ba chế độ chơi:**
   - **Chế độ 1 — Nghe và gõ (`listening`)** dành cho tự luyện. Nghe phát âm rồi nhập từ tiếng Anh. Nghe lại hoặc nghe chậm không bị trừ điểm.
   - **Chế độ 2 — Thử Thách Trí Nhớ & Chính Tả (`memory_spelling`):** Ẩn từ tiếng Anh, hiển thị nghĩa tiếng Việt + ô ký tự gợi ý độ dài + phát âm `en-US`, có **Gợi ý (+1 chữ cái)** và **Bỏ qua** (hiện đáp án 1.5s).
   - **Chế độ 3 — Thử Thách Dịch Nghĩa (`en_to_vi_meaning`):** Hiển thị từ tiếng Anh & phiên âm/phát âm, ẩn nghĩa tiếng Việt; người chơi nhập nghĩa tiếng Việt (hỗ trợ gõ Telex/VNI, nhiều nghĩa đồng nghĩa `viAccepted` tách bởi `;` hoặc `,`), tùy chọn **Chế độ chấm thoáng (≥80% / bỏ qua dấu)** vs **Chính xác dấu tiếng Việt**, kèm **Gợi ý (+1 chữ cái)** và **Bỏ qua** (1.5s).
4. **Thanh tiến độ trực tiếp & Tổng kết:**
   - Đường đua `0% → 100%`, pháo hoa `canvas-confetti`, bảng so sánh Tổng điểm, Thời gian, Độ chính xác (%), bảng ôn tập từ sai/bỏ qua và **Chơi lại (Rematch)**.
   - Độ chính xác bằng số từ đúng chia cho tổng số từ đã chơi, tính cả từ bỏ qua. Từ bỏ qua không cộng lỗi chính tả.

## Cách chạy ứng dụng

```bash
python server.py --port 8765
```

Hoặc nháy đúp [start.bat](file:///C:/Users/Admin/.gemini/antigravity/scratch/vocab-battle/start.bat) rồi mở `http://localhost:8765`.
