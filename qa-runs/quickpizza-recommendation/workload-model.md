# Mô hình tải của feature quickpizza-recommendation

Tải mục tiêu của hành trình gợi ý pizza trên QuickPizza 0.15.32: nguồn số liệu, nhịp cao điểm, tỉ trọng, dữ liệu và kịch bản.

- **Trạng thái**: Chốt HITL #1: 2026-12-23, orchestrator theo ủy quyền (bảng Cổng ủy quyền của `q-and-a.md`)
- **Chốt HITL #2**: ủy quyền cho orchestrator, xem bảng Cổng ủy quyền của q-and-a.md
- **NFR**: `nfr.csv` (NFR-1 → NFR-9, mỗi loại test một nhóm dòng)
- **Kịch bản**: `scenarios.csv` (SCN-01 → SCN-10)

## 1. Nguồn số liệu

| Số liệu | Giá trị | Nguồn | Trạng thái |
|---|---|---|---|
| Lượt gợi ý mỗi ngày | 180 000 | Không có số thật (hệ thống mẫu) | Giả định: người duyệt đặt (Q6); lý do: một chuỗi cửa hàng cỡ vừa, số tròn để phép tính kiểm lại được |
| Tỉ lệ lưu lượng ở giờ cao điểm | 20 % | Không có log | Giả định: người duyệt đặt (Q6); lý do: đỉnh giờ ăn tối dồn lưu lượng vào một giờ, cao hơn chia đều (4,2 %/giờ) |
| Hệ số stress (so tải mong đợi) | 5 lần | Không có dữ liệu mùa cao điểm | Giả định: người duyệt đặt (Q10); lý do: ngày khuyến mãi lớn, giữ vài phút |
| Hệ số spike (đỉnh so tải mong đợi) | 10 lần | Không có dữ liệu | Giả định: người duyệt đặt (Q10); lý do: thông báo đẩy tới mọi người dùng cùng lúc; nền của spike bằng tải mong đợi |

## 2. Hành trình và tỉ trọng

| Hành trình | Endpoint | Tỉ trọng | Chấm điểm | Ghi chú |
|---|---|---|---|---|
| Gợi ý pizza | `POST /api/pizza` | 1 mỗi iteration | có: NFR-1 → NFR-9 theo loại test | Ghi dữ liệu |
| Tải nền đọc | `GET /api/pizza/{id}`, `GET /api/ingredients/{type}` | 2 mỗi iteration (Q13) | không | Không chấm điểm (RN-02) |
| Canary | `GET /api/quotes` | 1 VU, khoảng 1 request/giây | không | Ngưỡng an toàn cố định trong code (PF-10) |

## 3. Think time và dữ liệu

- Think time: không có trong iteration ở hình arrival-rate (nhịp đến do executor giữ, mô hình mở, PF-15); smoke 1 VU nghỉ 1 giây.
- Giả định của test-design: một người dùng mỗi lần chạy: gợi ý không đọc dữ liệu theo người dùng và máy chủ chỉ kiểm độ dài token (O-03), nên nhiều người dùng không đổi đường xử lý (Giả định của test-design).
- Dữ liệu: 4 bộ ràng buộc ở `k6/data/restrictions.json`, xoay vòng theo `__ITER + __VU` (nạp bằng `SharedArray`); 4 loại nguyên liệu xoay vòng; một người dùng tự đăng ký mỗi lần chạy. Phản hồi là pizza ngẫu nhiên do máy chủ sinh, không có bộ nhớ đệm phía máy chủ cho kết quả gợi ý (PF-03).
- Trạng thái dữ liệu lúc bắt đầu: môi trường dựng lại trước mỗi lần chạy chính thức; `pizzas` 3, `users` 103 dòng (PF-12; `run-<UTC>.json` mục `db_start`).

## 4. Quy đổi nhịp đến và số VU

| Đại lượng | Công thức | Giá trị |
|---|---|---|
| Nhịp giờ cao điểm (lượt / giờ) | 180 000 × 20 % | 36 000 |
| Nhịp đến mong đợi λ (iteration / giây) | 36 000 ÷ 3 600 | 10 |
| Nhịp stress | 10 × 5 | 50 |
| Nhịp đỉnh spike; nền spike | 10 × 10; λ = 10 (code mẫu đặt nền = đỉnh ÷ 10, khớp hệ số 10) | 100; 10 |
| Request mỗi giây ở tải mong đợi | 10 × (1 gợi ý + 2 đọc) | 30 (10 chấm điểm, 20 tải nền) |
| Thời gian một iteration W ở ngưỡng NFR-1 (giây) | 1,0 (ngưỡng p95 NFR-1) + 2 × 0,1 (đọc; Giả định của test-design, dư khoảng 30 lần số đo lẻ 3 ms ở O-05) | 1,2 |
| W ở ngưỡng NFR-4, NFR-6 (giây) | 10 + 2 × 0,1 | 10,2 |
| VU bận trung bình L = λ × W, tải mong đợi | 10 × 1,2 | 12 |
| L ở stress | 50 × 1,2 | 60 |
| L ở đỉnh spike | 100 × 1,2 | 120 |
| `preAllocatedVUs` | = L (định luật Little ở ngưỡng NFR-1) | load, soak 12; stress 60; spike 120 |
| `maxVUs` load, soak | 5 × cấp trước: đủ cho iteration chậm tới 6 giây, quá 5 lần ngưỡng NFR-1 | 60 |
| `maxVUs` stress, spike | λ × W ở ngưỡng NFR-4, NFR-6, làm tròn lên: đo được tới 10 giây (Q8); RAM của k6 ở mức này đọc từ mẫu `docker stats` của lần chạy chính thức (mục 6) | 50 × 10,2 = 510; 100 × 10,2 = 1 020 |
| Iteration kế hoạch, load 5 phút | 10 × 300 | 3 000 |
| Iteration kế hoạch, soak 30 phút | 10 × 1 800 | 18 000 (chạm trần 5 000 pizza sau khoảng 500 giây, O-06) |
| Giây chạm trần ở stress, spike | tích phân nhịp tới 4 997 gợi ý | stress khoảng 143 giây, spike khoảng 120 giây (Q16) |

- Định luật Little L = λW (`docs/qa-kit/template-workload-model-performance-k6.md` mục 4); W lấy ở ngưỡng NFR-1, không lấy số đo lẻ, để cấp trước đủ VU khi hệ thống chậm tới ngưỡng.

## 5. Loại test trong phạm vi

| Loại | Có chạy | Lý do | NFR áp |
|---|---|---|---|
| smoke | có | bắt buộc trước mọi loại | NFR-3 (không chấm trong `slo.md`) |
| ca đối chứng | có, một hay hai mỗi loại | mỗi NFR phải đỏ được, ca đối chứng dùng hình của chính NFR đó (PF-05) | NFR-1 → NFR-9 |
| average-load | có, ×3 | RQ-1, baseline; dữ liệu dưới trần 5 000 pizza (Q14) | NFR-1 → NFR-3 |
| stress | có, 1 lần (Q5 ý i); vượt ngưỡng thì chạy thêm tới 3 lần (Q15) | RQ-2 | NFR-4, NFR-5 |
| spike | có, 1 lần (Q5 ý i); vượt ngưỡng thì chạy thêm tới 3 lần (Q15) | RQ-3 | NFR-6, NFR-7 |
| soak | có, 1 lần, 30 phút (Q5 ý e, i); vượt ngưỡng thì dừng và hỏi (Q15) | RQ-4 | NFR-8, NFR-9 |
| breakpoint | không | yêu cầu không hỏi năng lực tối đa (PF-02) | – |

## 6. Kịch bản

| SCN | Loại | Executor | Nhịp hay VU | Thời lượng | NFR | Cách tính |
|---|---|---|---|---|---|---|
| SCN-01 | smoke | constant-vus | 1 VU | 30 s | NFR-3 (không chấm) | Script đúng, hệ thống ổn ở tải tối thiểu |
| SCN-02 | average-load (baseline ×3) | constant-arrival-rate | 10 iteration/s, VU 12 / 60 | 5 phút | NFR-1 → NFR-3 | λ = 10, L = 12, mục 4 |
| SCN-03 | ca đối chứng load | constant-arrival-rate | 10 iteration/s, VU 20 / 40 | 30 s | NFR-1 đỏ | Làm chậm 1,5 s quanh ngưỡng 1 s; L = 10 × (1,5 + 0,2) = 17 → 20 |
| SCN-04 | ca đối chứng load | constant-arrival-rate | 10 iteration/s, VU 12 / 60 | 30 s | NFR-2, NFR-3 đỏ | Làm lỗi 20 %, cao hơn ngưỡng 1 % |
| SCN-05 | ca đối chứng stress | ramping-arrival-rate | đỉnh 5 iteration/s, VU 60 / 120 | 30 s | NFR-4, NFR-5 đỏ | Làm chậm 11 s quanh ngưỡng 10 s + làm lỗi 20 %; L = 5 × 11,2 = 56 → 60 |
| SCN-06 | ca đối chứng spike | ramping-arrival-rate | đỉnh 10 iteration/s, VU 120 / 150 | 30 s | NFR-6, NFR-7 đỏ | Như SCN-05; L = 10 × 11,2 = 112 → 120 |
| SCN-07 | ca đối chứng soak | constant-arrival-rate | 10 iteration/s, VU 20 / 40 | 30 s | NFR-8, NFR-9 đỏ | Làm chậm 1,5 s + làm lỗi 20 % |
| SCN-08 | stress | ramping-arrival-rate | đỉnh 50 iteration/s, VU 60 / 510 | 8 phút | NFR-4, NFR-5 | mục 4; tăng 20 %, giữ 60 %, giảm 20 % thời lượng |
| SCN-09 | spike | ramping-arrival-rate | đỉnh 100, nền 10 iteration/s, VU 120 / 1 020 | 4 phút | NFR-6, NFR-7 | mục 4; nền 30 %, vọt 5 %, giữ 30 %, hạ 5 %, nền 30 % |
| SCN-10 | soak | constant-arrival-rate | 10 iteration/s, VU 12 / 60 | 30 phút | NFR-8, NFR-9 | mục 4; p95 theo phần `early`, `mid`, `late` (Q12) |

- Giá trị máy đọc nằm ở `scenarios.csv`; bảng này giữ lý do của từng con số.
- Ca đối chứng dùng hình của chính nhóm NFR nó chấm (PF-05); hình stress, spike của ca đối chứng chỉ để khớp `load_type`, nhịp nhỏ cho đủ VU.
- Thứ tự chạy: SCN-01 → ca đối chứng SCN-03 → SCN-07 → SCN-02 ×3 → SCN-08 → SCN-09 → SCN-10 (PF-15).
- Khởi động nóng: không tách phần làm nóng; iteration đầu tính vào số đo của mọi lần, như nhau giữa các lần (ghi ở giới hạn của báo cáo).
- Đỉnh spike 100 iteration/giây bằng đúng trần tải đã cho phép (Q5 ý d).
- RAM của k6 ở 510 / 1 020 VU: không chạy nháp riêng; đọc từ mẫu `docker stats` của `qp-k6` ở lần chạy chính thức, thiếu RAM thì `generator-saturated` (kế hoạch mục 11).
- Ngân sách phút máy (lần chính thức, gồm dựng lại khoảng 20 s mỗi lần): smoke 1, ca đối chứng 5 × 1, baseline 3 × 5,5, stress 8,5, spike 4,5, soak 30,5, lặp khi vượt (stress, spike tới 3 lần: thêm tới 26); lần chính thức cộng khoảng 66 phút khi không lặp, khoảng 92 phút khi lặp stress, spike; cộng lần nháp của bước 3 khoảng 10 phút thì 76–102 phút, trong 75–130 phút (Q5 ý f).

## Lịch sử thay đổi
| Ngày | Thay đổi | Lý do |
|---|---|---|
| 2026-12-23 | Tạo mục 1 → 5 | Bước 1 |
| 2026-12-23 | NFR tách theo loại test, `maxVUs` stress, spike theo ngưỡng NFR-4, NFR-6, lý do một người dùng, Chốt HITL #1 | Review test-design B-01, B-03, B-04, B-06, C-03, D-01; review PM-1, PM-3; HITL #1 |
| 2026-12-23 | Mục 6: kịch bản SCN-01 → SCN-10, thứ tự chạy, khởi động nóng, giây chạm trần; Chốt HITL #2 | Bước 2; review test-impl; HITL #2 |
