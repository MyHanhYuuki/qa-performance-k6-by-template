# Test Completion Report (Báo cáo hoàn tất kiểm thử)

Báo cáo kiểm thử hiệu năng phía máy chủ một feature, luồng gợi ý pizza `POST /api/pizza` của QuickPizza 0.15.32 chạy cục bộ, đợt 2026-12-23.

- **Prepared by (Người lập)**: orchestrator (AI) · 2026-12-23 · **Reviewed by (Người soát)**: qa-reviewer (AI, agent con độc lập), `reviews/review-completion-20261223.md` · **Approved by (Người duyệt)**: project-manager và qa-reviewer thay chủ đồ án (chủ đồ án giao), duyệt 2026-12-23
- **Scope (Phạm vi)**: QuickPizza 0.15.32 + PostgreSQL 18.7, 1 feature (`quickpizza-recommendation`), 9 NFR, 10 kịch bản tải
- **Results (Kết quả)**: 9 NFR · đạt 3 · không đạt 0 · chưa kết luận 0 · chưa đủ bằng chứng 4 · N/A 2; 14 lần chạy chính thức (10 tính vào kết luận; 4 không tính: smoke, 3 spike `load-not-delivered`)
- **Defects (Bug)**: 0 report; 1 quan sát (O-07, spike)
- **Source (Nguồn số liệu)**: `qa-runs/quickpizza-recommendation/slo.md` (sinh bằng `npm run slo`), `run-results/run-<UTC>.json`, `triage.md`; commit của các lần chạy `05dd267`, kết quả commit `f08194f`

## Tóm tắt và khuyến nghị (Summary and recommendation)

- **Kết luận ở tải mong đợi (RQ-1)**: đạt. Ở 10 gợi ý mỗi giây (giả định của người duyệt), p95 của `POST /api/pizza` 109,1 / 109,2 / 109,3 ms qua ba lần baseline, ngưỡng 1 000 ms; lỗi 0 %, check nội dung 100 %. Ba oracle đã đỏ đúng ở ca đối chứng chính thức trước đó.
- **Tải căng (RQ-2)**: 50 gợi ý mỗi giây giữ 4,8 phút, một lần: p95 115 ms, không lỗi; còn dư (CPU ứng dụng 116 / 200 %, cơ sở dữ liệu 77 / 100 %). Kết quả một lần, `slo.md` ghi "chưa đủ bằng chứng" theo quyết định Q15.
- **Đột biến (RQ-3)**: k6 **không đưa đủ** nhịp đỉnh 100 gợi ý mỗi giây ở cả ba lần (bỏ 1,5–2,3 % iteration, kết cục `load-not-delivered`). Ở đỉnh hệ thống chậm rõ: p95 2,1–2,9 s, check 0,979–0,998, cơ sở dữ liệu chạm trần 1 CPU, máy chủ trả lỗi `context canceled`. Số iteration bị bỏ gần bằng số VU k6 phải khởi tạo giữa chừng, nên phần do hệ thống và phần do cấu hình cấp VU **chưa tách được** (`triage.md` mục 2.3; mục 9). Không NFR nào chấm được (N/A), không phải bug theo luật ≥ 3 lần trên lần chạy hợp lệ; ghi quan sát O-07.
- **Chạy lâu (RQ-4)**: 30 phút ở tải mong đợi, một lần: p95 127 ms; p95 theo phần 120 / 129 / 130 ms, tăng khoảng 8 % khi bảng dữ liệu chạm trần 5 000 pizza rồi giữ; RAM không tăng dần. Không thấy suy giảm dần.
- **Giới hạn của kết luận**: ngưỡng là giả định có trích dẫn, không phải SLO của sản phẩm; k6 và hệ thống chạy cùng máy; baseline đo dưới trần dữ liệu; stress, soak chỉ một lần (mục 6).
- **Tiêu chí kết thúc nhóm 1**: đóng có ngoại lệ: 6 NFR (NFR-4 → NFR-9) không có kết luận đạt / không đạt, ngoại lệ Q15 được chấp nhận ngày 2026-12-23; NFR-6, NFR-7 đi đường chạy lại sau khi sửa cấu hình VU (Q17), hoãn sang mục 9; 5/5 cổng ủy quyền đã có ngày xác nhận.

## Bảng tương đương môi trường

| Mục | Môi trường chạy test | Ghi chú |
|---|---|---|
| Máy | Windows 11, Docker Desktop (Engine 29.4.2, Compose v5.1.3), Docker báo 18 CPU, RAM máy ảo 7,5 GiB | k6 và hệ thống cùng máy; hai container khác của máy ở 0,00–0,04 % CPU suốt đợt |
| Hệ thống được test | QuickPizza 0.15.32, `ghcr.io/grafana/quickpizza-local@sha256:43c33138…0244`; 2 CPU, 512 MiB; cổng chỉ `127.0.0.1:3333` | Ảnh không nhãn phiên bản; digest trùng tag `0.15.32` |
| Cơ sở dữ liệu | PostgreSQL 18.7, `postgres@sha256:5bf055c7…e579`; 1 CPU, 512 MiB; không mở cổng | Dựng lại kèm volume trước mỗi lần chạy chính thức |
| Máy tạo tải | k6 2.4.0, `grafana/k6@sha256:d41bb79c…7e7a276`; không giới hạn; chỉ nối mạng Docker nội bộ | CPU tối đa 80 % ở stress; RAM tối đa 252 MiB ở 337 VU |
| Dữ liệu lúc đầu | `pizzas` 3, `pizza_to_ingredients` 12, `users` 103 | Một người dùng tự đăng ký mỗi lần chạy |
| Mã quyết định lần chạy | commit `05dd267`, `code_hash` `bb7ae7e3fa61811d` | Giống nhau ở cả 14 lần |

## 1. Phạm vi (Scope)

| Feature (id) | System | In scope | Official run |
|---|---|---|---|
| `quickpizza-recommendation` | QuickPizza 0.15.32 | `POST /api/pizza` chấm điểm; `GET /api/pizza/{id}`, `GET /api/ingredients/{type}` tải nền không chấm điểm; canary `GET /api/quotes` | 14 lần, `run-20261222T202337Z` → `run-20261222T213113Z` |

**Out of scope (Ngoài phạm vi)**: breakpoint; chấm sao, hành trình đầy đủ; hiệu năng trình duyệt; bản demo công khai; tối ưu mã.

**Planned, not done (Dự kiến, chưa làm)**: không có. Thêm ngoài kế hoạch: spike lặp lần 2, 3 (Q15).

### Bảng phủ endpoint × loại test

| Endpoint | smoke | average-load | stress | spike | soak | breakpoint |
|---|---|---|---|---|---|---|
| `POST /api/pizza` | chạy | NFR-1 → NFR-3 đạt | NFR-4, NFR-5 một lần đạt (chưa đủ bằng chứng) | NFR-6, NFR-7 N/A (k6 không đưa đủ nhịp) | NFR-8, NFR-9 một lần đạt (chưa đủ bằng chứng) | ngoài phạm vi |
| `GET /api/pizza/{id}`, `GET /api/ingredients/{type}` | chạy | tải nền (p95 2 ms) | tải nền (p95 4 ms) | tải nền (p95 426 ms ở lần 1) | tải nền (p95 6 ms) | ngoài phạm vi |
| `GET /api/quotes` | canary | canary | canary | canary (p95 ≤ 5,4 ms, không dừng lần nào) | canary | ngoài phạm vi |
| Chấm sao, hành trình đầy đủ, giao diện | chưa phủ | chưa phủ | chưa phủ | chưa phủ | chưa phủ | chưa phủ |

## 2. Môi trường (Environment)

- **Public reference build (Bản công khai để tham khảo)**: repo nguồn https://github.com/grafana/quickpizza (Apache-2.0)
- **Test environment (Môi trường chạy test)**: container Docker cục bộ `http://127.0.0.1:3333`, `http://qp-app:3333`; chạy cục bộ vì tải lớn chỉ được vào môi trường riêng, mỗi gợi ý ghi dữ liệu, số đo qua Internet không so được (`docs/he-thong-duoc-test.md`)
- k6 2.4.0 trong Docker, mô hình mở (`constant-arrival-rate`, `ramping-arrival-rate`); môi trường riêng, không dùng chung
- CI: `.github/workflows/checks.yml` chạy lint, test đơn vị, `check:k6`, `check:docs`, `slo.md` khớp bản commit; không tạo tải

## 3. Kết quả (Results)

Kết quả theo NFR (`slo.md`; giá trị là số đo của biểu thức ngưỡng, "n lần; min / trung vị / max"):

| NFR | Loại test | Ngưỡng | Lần hợp lệ | Số đo | Ca đối chứng | Kết luận |
|---|---|---|---|---|---|---|
| NFR-1 | average-load | p95 < 1 000 ms | 3 | 109,1 / 109,2 / 109,3 ms | đỏ (1 609 ms) | đạt |
| NFR-2 | average-load | lỗi < 1 % | 3 | 0 / 0 / 0 | đỏ (21,6 %) | đạt |
| NFR-3 | average-load | check > 99 % | 3 | 1 / 1 / 1 | đỏ (0,861) | đạt |
| NFR-4 | stress | p95 < 10 s | 1 | 114,9 ms | đỏ (11 105 ms) | chưa đủ bằng chứng |
| NFR-5 | stress | check > 99 % | 1 | 1 | đỏ (0,869) | chưa đủ bằng chứng |
| NFR-6 | spike | p95 < 10 s | 0 (3 lần `load-not-delivered`) | – | đỏ (11 111 ms) | N/A |
| NFR-7 | spike | check > 99 % | 0 (3 lần `load-not-delivered`) | – | đỏ (0,861) | N/A |
| NFR-8 | soak | p95 < 1 000 ms | 1 | 127,4 ms | đỏ (1 609 ms) | chưa đủ bằng chứng |
| NFR-9 | soak | check > 99 % | 1 | 1 | đỏ (0,861) | chưa đủ bằng chứng |

- Lần chạy: 14 chính thức; tính vào kết luận 10 (5 ca đối chứng, 3 baseline, stress, soak); không tính 4 (smoke: hình không chấm NFR; 3 spike: `load-not-delivered`). Lý do từng lần ở `slo.md` bảng "Lần chạy".
- "chưa đủ bằng chứng": mọi lần đạt nhưng dưới 3 lần, do quyết định chạy stress, soak một lần (Q5 ý i, Q15).
- Thời gian máy: lần chính thức khoảng 73 phút, lần nháp khoảng 7 phút.

## 4. Bug theo severity và priority (Defects by severity and priority)

| Feature | Critical | High | Medium | Low | P1 | P2 | P3 | Reports |
|---|---|---|---|---|---|---|---|---|
| `quickpizza-recommendation` | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |

**Severity vs priority**: bảng ở kế hoạch test mục 5.1; không có bug để chấm.

**Notable observations (Quan sát đáng chú ý)**
- O-07: spike đỉnh 100 iteration/s làm cơ sở dữ liệu chạm trần CPU, p95 gợi ý ở đỉnh tăng 19–27 lần so baseline, máy chủ trả lỗi `context canceled`; k6 không đưa đủ nhịp kế hoạch nên lần chạy không chấm NFR; nguyên nhân bỏ iteration (hệ thống chậm hay cấp VU giữa chừng) chưa tách được (`triage.md` mục 2.3).

## 5. Độ phủ (Coverage)

- **Requirements**: 4/4 câu hỏi RQ-1 → RQ-4 có kịch bản và lần chạy; 9/9 NFR có ca đối chứng chính thức đỏ đúng threshold; 3/9 NFR có kết luận đạt.
- **Techniques**: mô hình tải theo định luật Little từ số nghiệp vụ; ca đối chứng quanh ngưỡng (làm chậm 1,5 s quanh 1 s, 11 s quanh 10 s; làm lỗi 20 %); bằng chứng hai phía (k6 và histogram phía máy chủ, `docker stats`); p95 theo phần của lần chạy (tag `phase`).
- **Independent reproduction**: không có bug; quan sát spike lặp 3 lần cùng kịch bản, cùng dấu vân tay, kèm số đo phía máy chủ và log ứng dụng.

## 6. Sai lệch và rủi ro (Deviations and risks)

| Item | Impact | Handling |
|---|---|---|
| NFR tách theo loại test sau review (bản đầu gộp, `build-slo` trộn kết luận) | 9 NFR thay 4; thêm 3 ca đối chứng | Sửa trước HITL #1 (`docs/ai-log.md` #3) |
| Stress, soak chạy một lần theo ngân sách | NFR-4, NFR-5, NFR-8, NFR-9 "chưa đủ bằng chứng" | Đã duyệt ở Q15; mục 9 |
| Spike lặp tới 3 lần dù không có NFR vượt trên lần hợp lệ | Thêm 9 phút máy | Kiểm tính lặp lại của O-07; trong ngân sách |
| Spike: k6 không đưa đủ nhịp | NFR-6, NFR-7 N/A | Câu trả lời cho RQ-3 (Q15); không đổi cấu hình VU sau khi thấy kết quả; chạy lại sau khi sửa cấu hình VU theo Q17 (mục 9) |
| Exit criteria (kế hoạch mục 7) | Nhóm 1: đóng có ngoại lệ (6 NFR không kết luận, ngoại lệ chấp nhận); nhóm 2: không áp dụng (hệ thống mẫu) | Đã quyết ở mục "Cần người duyệt quyết" (sau mục 9): Q15, Q17 |

**Exit criteria in detail (Đánh giá tiêu chí kết thúc)**
| Tiêu chí | Mục tiêu | Thực tế | Đạt |
|---|---|---|---|
| Mỗi NFR đã duyệt có ca đối chứng chính thức đỏ đúng threshold | 9/9 | 9/9 | Đạt |
| Mỗi NFR đã duyệt có kết luận đạt / không đạt | 9/9 | 3/9 (6 theo ngoại lệ Q15 ở kế hoạch mục 7) | Không, ngoại lệ chấp nhận 2026-12-23 (NFR-6, NFR-7 chờ lần chạy lại theo Q17) |
| Kịch bản chạy đủ số lần kế hoạch | 10/10 | 10/10 (spike thêm 2) | Đạt |
| Review mọi bước | 9 bước | đủ (`reviews/`) | Đạt |
| Kết quả không chứa token | 0 | 0 (`check:docs`; Gitleaks `git` và `dir`: không bí mật sau khi ghi `.gitleaksignore` cho 2 dòng dữ liệu test; quét chuỗi của review cuối trên mọi commit: sạch) | Đạt |
| Môi trường dọn | container, volume, mạng của đồ án | đã xoá, giữ ảnh | Đạt |
| Bảng "Cổng ủy quyền" có ngày xác nhận | 5 dòng | 5 (2026-12-23, PM + QA xác nhận thay chủ đồ án) | Đạt |

**Rủi ro còn lại**
- Ngưỡng là giả định có trích dẫn (Nielsen, khái niệm ngân sách lỗi), không phải SLO đã ký; mốc 1 s là thời gian người dùng cảm nhận đầu cuối, áp cho API là nghiêng về phía nới.
- k6 và hệ thống cùng máy; giới hạn CPU của container cố định nên số đo so được giữa các lần, nhưng không thay cho môi trường giống production.
- Baseline đo dưới trần dữ liệu (Q14); stress, spike chạm trần giữa lần chạy (Q16).
- Kết quả gắn với cấu hình CPU của container: cơ sở dữ liệu 1 CPU là điểm nghẽn ở spike; con số không chuyển sang cấu hình khác.
- Quét bí mật: Gitleaks (ảnh ghim digest `sha256:c00b6bd0…bbb7f`, chế độ che giá trị) ở chế độ `git` và `dir` lần đầu báo 2 dòng `generic-api-key` trong `tests/unit/checks-summary.test.mjs`: đó là token demo công khai của tài khoản `default` của QuickPizza, dữ liệu test để chứng minh `summary.js` xoá token; ghi vào `.gitleaksignore` kèm lý do, quét lại không còn phát hiện (`docs/ai-log.md` #5).
- Quyết định HITL #0 → #3 và pre-flight do orchestrator đưa ra theo ủy quyền; PM + QA đã xác nhận 2026-12-23 (`q-and-a.md`, mục "Căn cứ xác nhận").

## 7. Bài học (Lessons learned)

- Một NFR cho nhiều loại test làm bảng SLO trộn kết luận; mỗi loại test một nhóm NFR, ca đối chứng cùng hình (`docs/ai-log.md` #3).
- `maxVUs` phải tính theo ngưỡng của chính hình tải, không chỉ "dư"; nếu không, lần chạy bị cắt trước khi đo tới ngưỡng.
- `preAllocatedVUs` của hình có đỉnh đặt theo nhịp đỉnh × độ trễ dự kiến lúc đỉnh, không theo ngưỡng của tải mong đợi: spike cấp trước 120 VU, k6 phải khởi tạo thêm 147–217 VU giữa chừng và bỏ gần chừng ấy iteration, nên câu trả lời cho RQ-3 không tách được phần do hệ thống (rủi ro đã nêu ở review PM lúc khởi động, PM-20261223-3).
- Ca đối chứng 30 giây cho mỗi hình đủ chứng minh oracle đỏ được, tốn khoảng 1 phút mỗi lần.
- Bằng chứng hai phía (độ trễ k6, histogram máy chủ, CPU từng container) cho phép nói điểm nghẽn ở cơ sở dữ liệu mà không đọc mã nguồn.

## 8. Khuyến nghị (Recommendation)

- **System under test**: hệ thống mẫu không phát hành. Nếu là sản phẩm thật: tải mong đợi đạt với dư lớn; với sự kiện đột biến cỡ 10 lần tải mong đợi, giả thuyết hàng đầu là thiếu CPU của cơ sở dữ liệu (câu xoá giữ trần chạy sau mỗi lần ghi); kiểm bằng hạng mục spike của mục 9 (tách cấu hình VU khỏi CPU cơ sở dữ liệu) trước khi tăng CPU hay giảm chi phí ghi.
- **Test suite**: giữ baseline ×3 làm mốc so lần sau; lặp stress, soak tới 3 lần khi có ngân sách để NFR-4, NFR-5, NFR-8, NFR-9 có kết luận.
- **Đợt sau**: mục 9.

## 9. Cải tiến trong tương lai (Future improvements)

Các hạng mục dưới đây ngoài phạm vi hay ngân sách của đợt này, chưa có lịch. Mỗi hạng mục khi bắt đầu đi lại từ tiếp nhận `[0a]` hay HITL #0 bổ sung.

| Hạng mục | Mục đích (rủi ro hay khoảng trống được phủ) | Điều kiện trước khi làm | Ước lượng |
|---|---|---|---|
| Lặp stress ×2, soak ×2 | Đủ ≥ 3 lần cho NFR-4, NFR-5, NFR-8, NFR-9 | Pre-flight mới; khoảng 78 phút máy | M |
| Spike chạy lại cùng môi trường, `preAllocatedVUs` = `maxVUs` = 1 020 (nhịp đỉnh 100/giây × W 10 s ở ngưỡng) | Đường (b) của Q17: có lần spike hợp lệ để chấm NFR-6, NFR-7; tách nguyên nhân O-07 (cấp VU giữa chừng hay hệ thống); check ở đỉnh 0,979–0,987 ở lần 2, 3 cho thấy NFR-7 có thể không đạt | "Chốt HITL #2 (bổ sung 1)" duyệt dòng SCN-09 (và SCN-06); pre-flight mới; baseline ×3 mới vì `code_hash` đổi; khoảng 35 phút máy | M |
| Spike với cơ sở dữ liệu 2 CPU | Kiểm giả thuyết thiếu CPU cơ sở dữ liệu (mục 8) | Chỉ sau hạng mục trên, khi nó cho thấy nguyên nhân phía hệ thống; môi trường mới (dấu vân tay khác, baseline mới) | M |
| Baseline ở trạng thái dữ liệu đầy (nạp trước tới 5 000 pizza) | Kết luận RQ-1 khi bảng đã chạm trần, so với baseline dưới trần (Q14) | Lệnh nạp dữ liệu riêng, không qua k6; dọn sau | S |
| Breakpoint | Đo năng lực tối đa (nhịp làm gãy) | Mọi loại khác có kết luận; người duyệt quyết ở pre-flight (PF-02) | S |
| Chấm sao, hành trình đầy đủ | Phủ endpoint "chưa phủ" | Requirement mới, mô hình tải có tỉ trọng hành trình | M |
| Máy tạo tải tách khỏi máy chạy hệ thống | Loại tranh CPU giữa k6 và hệ thống | Máy thứ hai, HITL #0 bổ sung cho đích mới | L |

## Cần người duyệt quyết

Chủ đồ án giao project-manager và qa-reviewer quyết thay; ba việc đã quyết ngày 2026-12-23.

| Việc | Vì sao | Quyết định | Ngày |
|---|---|---|---|
| Ngoại lệ Q15: NFR-4 → NFR-9 không có kết luận đạt / không đạt | Định nghĩa xong của pipeline (`docs/qa-kit/pipeline-performance-k6.md` mục 11) không có ngoại lệ; ngoại lệ do orchestrator duyệt theo ủy quyền | Chấp nhận. NFR-4, NFR-5, NFR-8, NFR-9: lệch do ngân sách, duyệt trước lần chạy, một lần đạt với dư lớn; lặp ×2 ở mục 9. NFR-6, NFR-7: chạy lại sau khi sửa cấu hình VU (Q17, đường b), hoãn sang mục 9; không đổi thành quan sát, không ghi "không đạt" (lý do ở Q17) | 2026-12-23 |
| Xác nhận 5 dòng bảng "Cổng ủy quyền" (`q-and-a.md`) | Cổng HITL #0 → #3 và pre-flight do orchestrator quyết theo ủy quyền | Xác nhận cả 5 dòng, không đổi quyết định nào; căn cứ ở `q-and-a.md` mục "Căn cứ xác nhận" | 2026-12-23 |
| Duyệt báo cáo này | Tiêu chí kết thúc cần người duyệt | Duyệt sau khi ghi hai quyết định trên vào báo cáo | 2026-12-23 |

## Phụ lục cho đội AI agent

- Commit của các lần chạy: `05dd267`; kết quả: `f08194f`.
- Testware dùng lại được (CK-CLOSE-02): `k6/journeys/pizza.js` (tag `phase`), `scenarios.csv` (ca đối chứng theo hình), `scripts/host-snapshot.mjs`; baseline ×3 trong `run-results/` làm mốc so.
- Dọn môi trường (CK-CLOSE-03): `docker compose down -v --remove-orphans` sau đợt; container, volume, mạng `qa-perf_*` đã xoá; ảnh giữ lại.
- Số `BUG-xx` trống tiếp theo: BUG-01; `Qn` tiếp theo: Q18.

## Notes (Ghi chú)

- Mọi số liệu lấy từ `slo.md`, `run-results/run-<UTC>.json` và `triage.md`; không đếm tay.

## Change history (Lịch sử thay đổi)

| Date | Change | Reason |
|---|---|---|
| 2026-12-23 | Tạo báo cáo | Bước 9 |
| 2026-12-23 | Spike ghi là k6 không đưa đủ nhịp, nguyên nhân chưa tách được (tóm tắt, bảng phủ, O-07, khuyến nghị); thêm người duyệt, mục "Cần người duyệt quyết", bài học `preAllocatedVUs`; sửa số dòng cổng (5), p95 canary (5,4 ms), câu Gitleaks | Review hoàn tất B1, B2, C1, C2, D1; review cuối C1, C2; review PM PM-20261223-15 |
| 2026-12-23 | Người duyệt, tiêu chí kết thúc (đóng có ngoại lệ, 5/5 cổng xác nhận), mục "Cần người duyệt quyết" ghi quyết định; mục 9 tách hạng mục spike thành chạy lại sửa cấu hình VU (Q17) và cơ sở dữ liệu 2 CPU | Chủ đồ án giao project-manager, qa-reviewer quyết ngoại lệ Q15, Q17, xác nhận cổng, duyệt báo cáo |
