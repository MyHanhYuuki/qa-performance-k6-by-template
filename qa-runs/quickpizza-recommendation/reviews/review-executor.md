# Review: executor, quickpizza-recommendation

Biên bản review bước 4 (executor) của feature quickpizza-recommendation: 14 lần chạy chính thức, `triage.md` mục 2, 3 và quyết định HITL #3.

- **Ngày · Reviewer**: 2026-12-23 · qa-reviewer (agent con độc lập, ngữ cảnh tách khỏi orchestrator)
- **Phiên bản soát**: `f08194f`
- **Kết luận**: Đạt
- **Số phát hiện**: Nghiêm trọng 0, Lớn 0, Nhỏ 3, Nghi ngờ 0
- **Phạm vi · Nguồn đối chiếu**: `triage.md` mục 2, 3; `run-results/run-*.json`, `.md`, `.log` (14 lần); `slo.md`, `pre-flight.md`, Q5, Q14, Q15, Q16; CK-PF-07 → 10, 14; PF-04, 07, 09, 10, 12, 14; pipeline bước 4, mục 6.1

Lý do kết luận: mọi số của bảng triage khớp bản ghi thô sau làm tròn, một dấu vân tay cho cả 14 lần, thứ tự và nhãn đúng thẻ bước; ba điểm Nhỏ là câu chữ, thời điểm rơi của `dropped_iterations` chưa ghi và hai bằng chứng không được lưu, không đổi kết luận theo NFR nào.

## Phạm vi và cách kiểm (đã chạy / mở / đo những gì)

- Đọc 14 file `run-*.json` bằng script node một dòng: `scenario`, `role`, `control_nfr`, `commit`, `dirty`, `code_hash`, `images` (ref và digest cục bộ), `limits`, `env.app`, `db_start`, `planned`, `actual`, `thresholds`, `metrics` (p95 theo `journey:pizza` và theo `phase`), `server.paths./api/pizza`, `stats.per_container`, `k6_exit_code`, `outcome`.
- Dựng dòng thời gian CPU theo khung 10 giây từ `stats.samples` cho ba lần spike (app, db, k6) và theo khung 5 phút cho soak (CPU trung vị, RAM).
- Đếm request phía máy chủ trên 1 s (`count` trừ bucket `1`) và tỉ số trung bình máy chủ so baseline cho ba lần spike.
- Tìm `token`, `setup_data`, `bearer`, `authorization` trong mọi file `run-results/`: không có.
- Đọc `.log` của k6 (một dòng tóm tắt và dòng lỗi threshold) và `.md` tóm tắt của lần spike 3.
- Kiểm `k6/lib/config.js` (canary `abortOnFail` kèm `delayAbortEval: '10s'`), `scripts/run-k6.mjs` (`down -v` trước mỗi lần chính thức, không `--out`), `k6/lib/summary.js` (không jslib từ mạng), `scripts/host-snapshot.mjs` (chỉ in ra console).
- `npm run check:docs`: 0 lỗi, 1 cảnh báo cũ ở `review-intake.md` (không thuộc bước này). `npm run slo -- quickpizza-recommendation`: đạt 3, không đạt 0, chưa kết luận 0, chưa đủ bằng chứng 4, N/A 2; sau đó `git status --porcelain` không có `slo.md` (bảng sinh lại không đổi). Lúc soát cây làm việc có `README.md`, `docs/ai-log.md` sửa và `docs/test-completion-report-20261223.md` mới, ngoài phạm vi review này.
- Không chạy Docker, k6, không gửi request mạng.

## Checklist (mục 5: mã CK, Đạt / Không đạt + bằng chứng)

| Mã | Kết quả | Bằng chứng |
|---|---|---|
| CK-PF-07 | Đạt | 14 / 14 lần: `commit` `05dd267`, `code_hash` `bb7ae7e3fa61811d`, `dirty` false; tập (`commit`, `code_hash`, ba ref ảnh, ba digest cục bộ, `limits`) chỉ có 1 giá trị; `limits` app 2 CPU / 512 MiB, db 1 CPU / 512 MiB, k6 không giới hạn; `env.app` có đúng biến làm chậm, làm lỗi ở 5 ca đối chứng, rỗng ở 9 lần còn lại; `db_start` 3 / 12 / 103 ở cả 14 lần; `planned`, `actual` (iteration, request, `dropped_iterations`, `vus_max`) có mặt; không token, không `setup_data`; không đầu ra gửi ra ngoài |
| CK-PF-08 | Đạt | NFR-1 → NFR-3: 3 lần baseline cùng dấu vân tay, min / trung vị / max 109,10 / 109,22 / 109,34 ms (`slo.md` cùng số); NFR-4, 5, 8, 9 một lần, `slo.md` "chưa đủ bằng chứng" theo Q5 ý i; NFR-6, 7 N/A vì ba lần `load-not-delivered` (Q15); không lần nào bị `--exclude`, không chọn lần đẹp nhất |
| CK-PF-09 | Đạt (kèm A-01) | Có mẫu CPU, RAM `qp-k6` ở 14 lần (spike: 481 mẫu mỗi container); đỉnh k6 209 / 194 % rơi ở khung 0–10 s (khởi tạo 120 VU), trong phần đỉnh tối đa 63 / 66 / 67 % trên 18 CPU; giả thuyết điểm nghẽn có hai phía (xem mục "Phân loại spike"); thời điểm rơi của `dropped_iterations` chưa ghi ở `triage.md` (A-01) |
| CK-PF-10 | Đạt | `pre-flight.md` đủ mục theo khung, `Duyệt pre-flight` điền 2026-12-23; commit `05dd267` lúc 20:23:22 UTC, trước lần chạy đầu tiên 20:23:43 UTC (smoke) và lần lớn hơn smoke đầu tiên 20:24:25 UTC; canary `abortOnFail` kèm `delayAbortEval: '10s'` ở `k6/lib/config.js`; dừng tay ghi rõ; phút máy khoảng 72 phút chính thức (20:23 → 21:35) cộng khoảng 7 phút nháp, dưới trần 130 phút (Q5 ý f) |
| CK-PF-14 | Đạt | Hệ thống không có chỗ ghi mã lần chạy: `run-k6 --official` dựng lại bằng `docker compose down -v` rồi `up --wait`; `db_start` giống nhau ở 14 lần chứng minh mỗi lần bắt đầu từ gốc (PF-12) |
| Thẻ bước 4: thứ tự | Đạt | Theo `started_at`: smoke 20:23 → 5 ca đối chứng 20:24 → 20:27 → baseline ×3 20:28 → 20:38 → stress 20:43 → spike 20:52 → soak 20:56 → spike lần 2, 3 21:27, 21:31 |
| Mục 6.1: nhãn | Đạt | 5 ca đối chứng `control-red-on-target`, mã thoát 99, threshold hỏng đúng NFR dự kiến (SCN-03 chỉ NFR-1; SCN-04 NFR-2 0,2159 và NFR-3; SCN-05 NFR-4, 5; SCN-06 NFR-6, 7; SCN-07 NFR-8, 9); spike không gán `env-issue` hay `generator-saturated` (lý do ở mục dưới) |

### Đối chiếu bảng triage mục 2 với bản ghi thô

Mọi ô của 14 dòng khớp sau làm tròn: mã thoát, kết cục, iteration thật / kế hoạch (cột `main_iterations`), bỏ (150 / 229 / 218, các lần khác 0), p95 gợi ý, check gợi ý, CPU tối đa app / db / k6, trung bình máy chủ `/api/pizza`. Ví dụ đã kiểm: smoke p95 106,7 → 107, CPU 2,30 / 5,61 / 10,24; SCN-05 122 / 123, p95 11 105,2, k6 5,67 → 6; stress 19 440 / 19 440, 115,57 / 76,6 / 80,3; spike 1 9 809 / 9 960, p95 1 987,6, check 0,9982, 153,88 / 103,61 / 208,82, máy chủ 622,57; spike 3 9 741, p95 2 609,0, check 0,9869, k6 67,17, máy chủ 891,39. Mục 2.1, 2.2, 2.4: p95 theo phần của stress 108 / 115 / 119, soak 120 / 129 / 130, trung vị CPU soak theo 5 phút app 19,9 → 26,5 %, db 11,6 → 16,0 %, RAM db 57 → 71 rồi 66 MiB: khớp. RAM `qp-k6` tối đa 251,6 MiB ở 337 VU: khớp.

### Phân loại spike (ba lần `load-not-delivered`)

- Không phải `generator-saturated`: k6 không giới hạn CPU trên 18 CPU (`pre-flight.md`), trong phần đỉnh (khung 80–160 s) CPU k6 trung bình 28–39 %, tối đa 67 %; `vus_max` 267 / 337 / 329 dưới `maxVUs` 1 020.
- Không phải `env-issue`: dấu vân tay, `db_start`, canary đạt (p95 dưới 6 ms, lỗi 0) ở cả ba lần.
- Hai phía cùng chiều: phía k6 p95 phần giữa 2 067 / 2 949 / 2 710 ms so phần đầu 118 / 126 / 125 ms; phía máy chủ trung bình 623 / 1 050 / 891 ms, request trên 1 s 3 019 / 4 538 / 4 034; CPU `qp-db` trung bình khung 10 s khoảng 99 % từ giây 110 tới 160, app 126–147 %; sau đỉnh (khung 170 s) app về 21–26 %. Giả thuyết cơ sở dữ liệu thiếu CPU đứng được; `triage.md` ghi đúng là chưa kiểm bằng nâng giới hạn CPU.
- Quyết định HITL #3 đúng Q15 (kết cục không chấm NFR, là câu trả lời RQ-3, không đổi ngưỡng, không đổi VU) và PF-04, PF-11 (NFR-7 dưới 0,99 ở 2 / 3 lần nhưng không lần nào hợp lệ, nên quan sát O-07, không bug).

## A. Phát hiện mới (đã kiểm chứng trên sản phẩm thật)

| # | Vấn đề | Bằng chứng | Mức | Đề xuất |
|---|---|---|---|---|
| A-01 | `triage.md` mục 2.3 không ghi thời điểm rơi của `dropped_iterations` (CK-PF-09, PF-09: "đọc theo thời điểm") | Bản ghi đọc được: số mẫu phần đầu 1 039 và phần cuối 1 040 giống nhau ở cả ba lần, phần giữa 7 730 / 7 651 / 7 662; hiệu của phần giữa đúng bằng số bỏ (cộng trừ 1), nên mọi iteration bỏ rơi ở phần đỉnh, lúc k6 cấp thêm VU vượt 120 cấp trước | Nhỏ | Thêm một câu vào mục 2.3: "iteration bỏ rơi hết ở phần đỉnh (phần đầu, cuối đủ số), đúng lúc VU tăng quá 120 cấp trước do độ trễ tăng; theo PF-09 đây là dấu hiệu hệ thống chậm đi, phần do khởi tạo VU theo nhu cầu chưa tách được (O-07: cấp trước đủ VU)" |
| A-02 | Hai khẳng định không có bằng chứng lưu lại: "log ứng dụng của lần 3 có 854 dòng `ERROR`" (mục 2.3) và "trước và sau mỗi lần, `host-snapshot.mjs` thấy hai container ngoài đồ án ở 0,00–0,04 % CPU" (mục 2) | `run-*.log` chỉ là log k6 (2 dòng ở lần spike 3); không file nào trong repo có log ứng dụng hay dòng `host-snapshot`; `scripts/host-snapshot.mjs` chỉ in ra console | Nhỏ | Lưu đầu ra `host-snapshot` trước và sau mỗi lần (vd vào `run-results/run-<UTC>.json` hay một file `host-snapshots.log` cạnh đó) và số dòng `ERROR` của log ứng dụng kèm lệnh đếm; tạm thời ghi ở `triage.md` rằng hai số này đọc lúc chạy, không lưu file |

## B. Thiếu sót

Không có ngoài A-01.

## C. Không nhất quán giữa các file

| # | Vấn đề | Bằng chứng | Mức | Đề xuất |
|---|---|---|---|---|
| C-01 | Bốn câu chữ ở `triage.md` mục 2.3, 2.4 lệch nhẹ so với bản ghi | (1) "so với phần đầu 118 ms": chỉ đúng lần 1, ba lần là 118 / 126 / 125 ms; (2) "gấp 10–16 lần baseline": 622,6 / 1 049,6 / 891,4 chia 63,1 là 9,9 / 16,6 / 14,1, theo dải baseline 62,5–64,3 là 9,7–16,8; (3) "CPU cơ sở dữ liệu chạm trần … suốt phần đỏ": trung bình khung 10 s là 71–93 % ở 20–30 s đầu của đỉnh, khoảng 99 % từ giây 110; (4) soak "RAM ứng dụng 14–15 MiB": khung 5 phút đầu thấp nhất 11 MiB, tối đa 14–15 MiB | Nhỏ | Sửa thành: "phần đầu 118–126 ms"; "khoảng 10–17 lần"; "chạm trần từ khoảng giây 110 tới hết đỉnh"; "RAM ứng dụng tối đa 14–15 MiB" |

## D. Sai kỹ thuật / sai chuẩn

Không có.

## E. Đề xuất quy trình

Không có ngoài đề xuất lưu bằng chứng ở A-02.

## Việc cần làm trước khi sang bước sau (xếp theo mức độ)

1. Nhỏ, A-01: ghi thời điểm rơi của `dropped_iterations` ở mục 2.3.
2. Nhỏ, A-02: lưu hay ghi rõ nguồn của số dòng `ERROR` và ảnh chụp tải máy.
3. Nhỏ, C-01: sửa bốn câu chữ ở mục 2.3, 2.4.

Chỉ còn Nhỏ: theo luật lượt 2, orchestrator tự kiểm bảng "Xử lý sau review" rồi ghi `## Orchestrator tự kiểm`.

## Xử lý sau review

| # | Xử lý | Người sửa | Ghi chú |
|---|---|---|---|
| A-01 | Triage 2.3: thời điểm bỏ iteration theo số iteration của từng phần (mọi lần bỏ rơi vào phần đỉnh) | orchestrator |  |
| A-02 | Lưu `run-results/host-snapshots.txt` và `run-results/app-errors-run-20261222T213113Z.txt` (đếm dòng ERROR theo msg, err) | orchestrator |  |
| C-01 | Sửa bốn câu chữ: 118–126 ms, 10–17 lần, CPU cơ sở dữ liệu từ khoảng giây 110, RAM tối đa mỗi đoạn | orchestrator |  |

## Orchestrator tự kiểm

- Chỉ còn Nhỏ, Nghi ngờ: đã sửa theo bảng "Xử lý sau review", đọc lại `triage.md` mục 2.3, 3 và `defects.md` sau khi sửa; `npm run check:docs` 0 lỗi; `npm run slo` không đổi `slo.md`.
