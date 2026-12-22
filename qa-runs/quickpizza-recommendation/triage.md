# Triage: quickpizza-recommendation

Phân loại kết quả các lần chạy của luồng gợi ý pizza: lần nháp của bước 3, lần chạy chính thức của bước 4, nhãn và bằng chứng.

- **Nhãn**: `docs/qa-kit/pipeline-performance-k6.md` mục 6.1
- **Bảng SLO**: `slo.md` (sinh bằng `npm run slo -- quickpizza-recommendation`)
- **Kết quả chính thức**: `run-results/run-<UTC>.json`, `.md`, `.log`

## 1. Lần nháp của bước 3 (không vào `qa-runs/`, không chấm NFR)

Chạy 2026-12-23 trên môi trường đang chạy (`--draft`), file ở `test-results/k6-draft/` (không commit).

| Lần nháp | Kịch bản | Mã thoát k6 | Kết cục | Threshold hỏng (đo) | CPU tối đa `qp-k6` | RAM tối đa `qp-k6` |
|---|---|---|---|---|---|---|
| run-20261222T200605Z | SCN-01 smoke | 0 | `thresholds-ok` | – | 11,4 % | 17 MiB |
| run-20261222T200640Z | SCN-03 làm chậm 1,5 s (không khai `--control`) | 99 | `thresholds-failed` | NFR-1 p95 1 613 ms | 7,5 % | 34 MiB |
| run-20261222T200717Z | SCN-04 làm lỗi 20 % (không khai `--control`) | 99 | `thresholds-failed` | NFR-2 0,203; NFR-3 0,874 | 25,4 % | 28 MiB |
| run-20261222T200805Z | SCN-05 `--control=NFR-4` | 99 | `control-red-on-target` | NFR-4 p95 11 106 ms; NFR-5 0,873 | 94,2 % | 60 MiB |
| run-20261222T200850Z | SCN-06 `--control=NFR-6` | 99 | `control-red-on-target` | NFR-6 p95 11 110 ms; NFR-7 0,884 | 166,4 % | 91 MiB |
| run-20261222T200935Z | SCN-07 `--control=NFR-8` | 99 | `control-red-on-target` | NFR-8 p95 1 609 ms; NFR-9 0,872 | 6,0 % | 34 MiB |

- Mỗi NFR đã duyệt có ca đối chứng nháp đỏ đúng threshold (luật trước lần chạy chính thức, `docs/qa-kit/pipeline-performance-k6.md` mục 5.2). Ngoài ra lần smoke nháp trên feature khung (trước khi bỏ `qa-runs/step0-smoke/`) với tag `phase`: p95 theo ba phần đọc được (10, 9, 9 mẫu).
- RAM của k6 khoảng 0,75 MiB mỗi VU ở SCN-06 (120 VU, 91 MiB): 1 020 VU ước khoảng 0,8 GiB, xa RAM máy ảo Docker 7,5 GiB.
- CPU `qp-k6` 166 % ở SCN-06 là lúc khởi tạo 120 VU đầu lần chạy.

## 2. Lần chạy chính thức

Chạy 2026-12-23 (giờ máy UTC 20:23 → 21:35 ngày 2026-12-22), commit `05dd267`, `code_hash` `bb7ae7e3fa61811d` ở mọi lần, cây làm việc sạch; mỗi lần dựng lại ứng dụng và cơ sở dữ liệu, `db_start` = `pizzas` 3, `pizza_to_ingredients` 12, `users` 103. Số đo theo `run-results/run-<UTC>.json`; p95 là của `http_req_duration{journey:pizza}` (`POST /api/pizza`); CPU tính theo một lõi (ứng dụng trần 200 %, cơ sở dữ liệu trần 100 %).

| Lần chạy | Kịch bản | Mã thoát k6 | Kết cục | Iteration thật / kế hoạch, bỏ | p95 gợi ý (ms) | Check gợi ý | CPU tối đa app / db / k6 (%) | TB phía máy chủ `/api/pizza` (ms) | Nhãn |
|---|---|---|---|---|---|---|---|---|---|
| run-20261222T202337Z | SCN-01 smoke | 0 | `thresholds-ok` | 28 iteration (1 VU) | 107 | 1,000 | 2 / 6 / 10 | 72,6 | smoke đạt |
| run-20261222T202418Z | SCN-03 đối chứng, làm chậm 1,5 s | 99 | `control-red-on-target` | 301 / 300, 0 | 1 609 | 1,000 | 13 / 9 / 34 | 1 564 | NFR-1 đỏ |
| run-20261222T202502Z | SCN-04 đối chứng, làm lỗi 20 % | 99 | `control-red-on-target` | 301 / 300, 0 | 105 | 0,861 | 14 / 10 / 22 | 49,5 | NFR-2 (0,216), NFR-3 đỏ |
| run-20261222T202543Z | SCN-05 đối chứng stress, 11 s + 20 % | 99 | `control-red-on-target` | 122 / 123, 0 | 11 105 | 0,869 | 12 / 7 / 6 | 11 055 | NFR-4, NFR-5 đỏ |
| run-20261222T202634Z | SCN-06 đối chứng spike, 11 s + 20 % | 99 | `control-red-on-target` | 129 / 130, 0 | 11 111 | 0,861 | 11 / 8 / 140 | 11 051 | NFR-6, NFR-7 đỏ |
| run-20261222T202727Z | SCN-07 đối chứng soak, 1,5 s + 20 % | 99 | `control-red-on-target` | 301 / 300, 0 | 1 609 | 0,861 | 17 / 11 / 27 | 1 552 | NFR-8, NFR-9 đỏ |
| run-20261222T202810Z | SCN-02 baseline 1 | 0 | `thresholds-ok` | 3 000 / 3 000, 0 | 109 | 1,000 | 18 / 10 / 19 | 64,3 | đạt NFR-1 → NFR-3 |
| run-20261222T203322Z | SCN-02 baseline 2 | 0 | `thresholds-ok` | 3 001 / 3 000, 0 | 109 | 1,000 | 16 / 16 / 23 | 62,5 | đạt NFR-1 → NFR-3 |
| run-20261222T203834Z | SCN-02 baseline 3 | 0 | `thresholds-ok` | 3 001 / 3 000, 0 | 109 | 1,000 | 23 / 12 / 4 | 63,1 | đạt NFR-1 → NFR-3 |
| run-20261222T204345Z | SCN-08 stress 50 iteration/s | 0 | `thresholds-ok` | 19 440 / 19 440, 0 | 115 | 1,000 | 116 / 77 / 80 | 68,1 | đạt NFR-4, NFR-5 (một lần, quan sát) |
| run-20261222T205159Z | SCN-09 spike 100 iteration/s | 99 | `load-not-delivered` | 9 809 / 9 960, 150 | 1 988 | 0,998 | 154 / 104 / 209 | 622,6 | không giữ được nhịp (Q15) |
| run-20261222T205614Z | SCN-10 soak 30 phút | 0 | `thresholds-ok` | 18 001 / 18 000, 0 | 127 | 1,000 | 32 / 28 / 14 | 78,9 | đạt NFR-8, NFR-9 (một lần, quan sát) |
| run-20261222T212656Z | SCN-09 spike, lần 2 | 99 | `load-not-delivered` | 9 730 / 9 960, 229 | 2 836 | 0,979 | 150 / 106 / 194 | 1 049,6 | không giữ được nhịp; check dưới 0,99 |
| run-20261222T213113Z | SCN-09 spike, lần 3 | 99 | `load-not-delivered` | 9 741 / 9 960, 218 | 2 609 | 0,987 | 159 / 105 / 67 | 891,4 | không giữ được nhịp; check dưới 0,99 |

- Tải của máy: trước và sau mỗi lần, `node scripts/host-snapshot.mjs` (bản ghi ở `run-results/host-snapshots.txt`) thấy hai container ngoài đồ án (`pst-cron-1`, `portainer`) ở 0,00–0,04 % CPU; không ảnh hưởng số đo.
- Máy tạo tải không bão hoà: CPU `qp-k6` tối đa 80 % ở stress (trên 18 CPU, không giới hạn); các đỉnh 140–209 % ở spike rơi vào giây đầu (khởi tạo VU) hay giây chạy cấp thêm VU; RAM `qp-k6` tối đa 252 MiB ở 337 VU.
- Phút máy đã dùng: lần chính thức khoảng 73 phút (gồm hai lần spike lặp), lần nháp khoảng 7 phút; tổng khoảng 80 phút, trong ngân sách 75–130 phút.

### 2.1 Tải mong đợi (RQ-1)

- Baseline ×3: p95 109,1 / 109,2 / 109,3 ms (min / trung vị / max), lỗi 0 %, check 100 %; trung bình phía máy chủ 62,5–64,3 ms. Dải dao động giữa ba lần 0,2 ms. NFR-1 → NFR-3 đạt (`slo.md`).
- Dữ liệu dưới trần 5 000 pizza (3 → 3 003 dòng, Q14).

### 2.2 Tải căng (RQ-2)

- Stress 50 iteration/s (5 lần tải mong đợi), một lần: p95 115 ms, không lỗi, không bỏ iteration; p95 theo phần: đầu 108, giữa 115, cuối 119 ms. CPU ứng dụng tối đa 116 % / 200 %, cơ sở dữ liệu 77 % / 100 %. Hệ thống còn dư ở nhịp này.

### 2.3 Đột biến (RQ-3)

- Spike đỉnh 100 iteration/s, ba lần: cả ba `load-not-delivered` (bỏ 150, 229, 218 iteration, quá ngưỡng an toàn 99 = 1 % kế hoạch), nên NFR-6, NFR-7 không có lần chấm hợp lệ (`slo.md` N/A, Q15).
- Hai phía cùng chỉ hệ thống chậm đi ở phần đỉnh:
  - phía k6: p95 phần giữa (đỉnh) 2 067 / 2 949 / 2 710 ms so với phần đầu 118–126 ms; phần cuối (nền sau đỉnh) 401 / 1 532 / 1 174 ms; VU tăng từ 120 cấp trước tới 267 / 337 / 329 (dưới `maxVUs` 1 020);
  - phía máy chủ: trung bình `/api/pizza` 623 / 1 050 / 891 ms (gấp khoảng 10–17 lần baseline); 3 019 / 4 538 / 4 034 request trên 1 s (trên khoảng 9 700 mỗi lần); CPU cơ sở dữ liệu gần trần 1 CPU (99–106 %) từ khoảng giây 110 tới hết phần đỉnh, ứng dụng 150–159 % / 200 %.
- Thời điểm bỏ iteration: số iteration theo phần là 1 039 / khoảng 7 650–7 730 / 1 040 ở cả ba lần; phần đầu và phần cuối đủ kế hoạch, nên mọi iteration bị bỏ rơi vào phần đỉnh (PF-09), lúc k6 phải cấp thêm VU giữa chừng (từ 120 lên 267–337).
- Lỗi: check gợi ý 0,998 / 0,979 / 0,987; `http_req_failed` của mọi request 0,12 / 1,29 / 0,79 % (`run-<UTC>.json`); log ứng dụng của lần 3 có 854 dòng `ERROR`, gồm 201 `context canceled` khi đọc cơ sở dữ liệu và 193 lời gọi nội bộ lỗi (`run-results/app-errors-run-20261222T213113Z.txt`).
- Giả thuyết điểm nghẽn (bảng tra ở `docs/qa-kit/tooling-performance-k6.md` mục 6): (1) cơ sở dữ liệu thiếu CPU khi nhịp ghi gấp đôi stress và bảng `pizzas` vừa chạm trần (giây 120, Q16, câu xoá chạy sau mỗi lần ghi); có bằng chứng hai phía (độ trễ k6 và phía máy chủ tăng cùng lúc, CPU `qp-db` ở trần, CPU `qp-k6` thấp ở phần đỉnh). (2) cấp VU giữa chừng góp phần vào số iteration bị bỏ: số bị bỏ (150 / 229 / 218) gần bằng số VU k6 phải khởi tạo thêm (147 / 217 / 209); máy tạo tải không bão hoà (CPU `qp-k6` ≤ 67 % ở phần đỉnh) nhưng thời gian khởi tạo VU không đo được từ tóm tắt. Hai giả thuyết chưa tách được; kiểm bằng nâng CPU cơ sở dữ liệu và cấp trước khoảng 400 VU ở đợt sau (báo cáo mục 9).
- Hồi phục: sau đỉnh, CPU ứng dụng về 22–26 % trong khoảng 20 giây; p95 phần cuối vẫn cao hơn phần đầu vì gồm hàng đợi còn lại lúc hạ nhịp.

### 2.4 Chạy lâu (RQ-4)

- Soak 30 phút ở 10 iteration/s, một lần: p95 127 ms, không lỗi; p95 theo phần 120 / 129 / 130 ms (đầu / giữa / cuối). Bảng chạm trần ở khoảng giây 500 (trong phần đầu): p95 tăng khoảng 8 % rồi giữ, không tăng tiếp giữa phần giữa và cuối.
- Phía máy chủ: trung bình `/api/pizza` 78,9 ms so 63,1 ms của baseline (dưới trần); CPU trung vị theo 5 phút: ứng dụng 20 → 26 %, cơ sở dữ liệu 11,6 → 16 %; RAM ứng dụng tối đa 14–15 MiB mỗi đoạn 5 phút, cơ sở dữ liệu 57 → 71 MiB rồi 66 MiB, không tăng dần. Không thấy suy giảm dần trong 30 phút.

## 3. Ứng viên bug và quyết định HITL #3

| Mục | Số lần | Kết luận |
|---|---|---|
| NFR-1 → NFR-3 ở tải mong đợi | 0 / 3 vượt | Không có ứng viên |
| NFR-4, NFR-5 stress; NFR-8, NFR-9 soak | 0 / 1 vượt | Không có ứng viên |
| NFR-7 (check) ở spike | 2 / 3 dưới 0,99, nhưng cả ba lần `load-not-delivered` | Không đủ điều kiện bug (PF-04, PF-11: cần ≥ 3 lần vượt trên lần chạy hợp lệ); ghi là quan sát O-07 |

### Quyết định HITL #3

- **Ngày, người quyết**: 2026-12-23, orchestrator theo ủy quyền (bảng Cổng ủy quyền của `q-and-a.md`)
- **Bug**: không có bug report; `defects.md` ghi "không có".
- **Spike**: kết cục `load-not-delivered` ở ba lần là câu trả lời cho RQ-3 theo Q15 ("không giữ được nhịp 100 iteration/s; cơ sở dữ liệu chạm trần CPU, p95 gợi ý khoảng 2–3 s, lỗi tới 2 %"); không loại lần nào bằng `--exclude` (không có bằng chứng tách được lỗi môi trường hay testware; cấu hình VU có thể góp phần, giả thuyết (2) ở mục 2.3), không đổi ngưỡng, không đổi cấu hình VU sau khi thấy kết quả (PF-08).
- **Quan sát O-07** (spec-gap không cần câu hỏi mới): khi nhịp vượt năng lực, ứng dụng trả lỗi do `context canceled` thay vì chỉ chậm; đưa vào "Cải tiến trong tương lai" (đo spike với cơ sở dữ liệu 2 CPU, cấp trước đủ VU).
