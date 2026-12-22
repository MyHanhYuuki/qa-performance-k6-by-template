# Review: script-gen, quickpizza-recommendation

Biên bản review bước 3 (script-gen) của feature quickpizza-recommendation, trước lần chạy chính thức đầu tiên.

- **Ngày · Reviewer**: 2026-12-23 · qa-reviewer (agent con độc lập, ngữ cảnh tách khỏi orchestrator)
- **Phiên bản soát**: `0031c78` cộng thay đổi bước 3 chưa commit (`k6/journeys/pizza.js`, `scripts/host-snapshot.mjs`, `triage.md` mục 1)
- **Kết luận**: Đạt
- **Số phát hiện**: Nghiêm trọng 0, Lớn 0, Nhỏ 3, Nghi ngờ 0
- **Phạm vi · Nguồn đối chiếu**: `pizza.js` (tag `phase`), `host-snapshot.mjs`, 6 lần nháp ở `test-results/k6-draft/`; `nfr.csv`, `scenarios.csv`, Q12, Q16, CK-PF-03, 06, PF-05, 08, 14, 15, pipeline mục 5.2

Lý do kết luận: không còn Nghiêm trọng hay Lớn; 9 / 9 NFR đã duyệt có lần nháp thoát 99 đỏ đúng threshold dự kiến, threshold chỉ sinh từ `nfr.csv`, tag `phase` không đổi được khoá NFR nào; ba điểm Nhỏ là nhãn kết cục và câu chữ.

**Luật trước lần chạy chính thức** (`docs/qa-kit/pipeline-performance-k6.md` mục 5.2, `docs/qa-kit/pipeline-principles-core.md` mục 4.3): **cho phép chạy chính thức**. Không còn Nghiêm trọng, Lớn, Nghi ngờ; `check:k6` 0 lỗi; ca đối chứng nháp thoát 99 đúng threshold; ảnh k6, QuickPizza, Postgres ghim digest. Điều kiện của chính lệnh chạy (không thuộc luật này): commit thay đổi bước 3 trước, vì `run-k6 --official` từ chối cây làm việc bẩn ở các file của `code_hash`; `pre-flight.md` có dòng duyệt cho mọi hình khác smoke.

## Phạm vi và cách kiểm

- Biên bản do qa-reviewer viết với tư cách agent con độc lập; nhận định của orchestrator và bảng ở `triage.md` không dùng làm bằng chứng, mọi số tự đọc lại từ `run-*.json`.
- Máy kiểm: `npm run lint` 20 file, 0 lỗi; `npm test` 50 / 50 pass; `npm run check:k6` 0 lỗi, 0 cảnh báo (cảnh báo của `qa-runs/step0-smoke/` ở review bước 2 đã hết sau khi xoá thư mục ở `0031c78`); `npm run check:docs` 0 lỗi, 1 cảnh báo cũ ở `reviews/review-intake.md`, không thuộc bước 3.
- Đã đọc: `git diff` của `pizza.js`, cả file `pizza.js`, `host-snapshot.mjs`, `k6/lib/config.js :: nfrThreshold, buildThresholds, loadRun`, `scripts/lib/run-record.mjs :: outcome, codeHash`, `scripts/run-k6.mjs` (ghi kết quả, chặn token), `k6/lib/summary.js`, `docker-compose.yml` (ảnh), `qa-targets.json`, `triage.md` mục 1, Q12, Q16.
- Đã kiểm 6 lần nháp bằng Node đọc `run-*.json`: mã thoát, kết cục, threshold hỏng kèm giá trị và số mẫu, `control_nfr`, CPU / RAM tối đa của `qp-k6`, metric `phase`.
- `code_hash` tính lại trên cây hiện tại bằng chính `codeHash` và danh sách file của `run-k6.mjs`: `bb7ae7e3fa61811d`, trùng cả 6 lần nháp, nên lần nháp chạy đúng code, `nfr.csv`, `scenarios.csv` đang soát.
- Gọi `outcome()` của `run-record.mjs` trên threshold của SCN-03, SCN-04 với `controlNfr` giả định (N-01).
- Không chạy k6, Docker, không gửi request nào (theo giao việc). Họ chung CK-SG của checklist web không áp (topic không có topic nền, `checklist-performance-k6.md` mục Quy ước).
- Quét riêng tư file review này: không đường dẫn máy, tên máy, token; LF.

### Đối chiếu bảng lần nháp của `triage.md` mục 1

| Lần nháp | SCN | `control_nfr` | Mã thoát | Kết cục | Threshold hỏng (giá trị, số mẫu) | Threshold khác | CPU / RAM tối đa `qp-k6` | Khớp `triage.md` |
|---|---|---|---|---|---|---|---|---|
| run-20261222T200605Z | SCN-01 | – | 0 | `thresholds-ok` | – (NFR-3 1,0 trên 56 mẫu) | canary đạt | 11,43 % / 17,21 MiB | Khớp |
| run-20261222T200640Z | SCN-03 | – | 99 | `thresholds-failed` | NFR-1 p95 1 612,97 ms (301) | NFR-2 0, NFR-3 1,0, `dropped_iterations` 0, canary đạt | 7,54 % / 34,36 MiB | Khớp |
| run-20261222T200717Z | SCN-04 | – | 99 | `thresholds-failed` | NFR-2 0,2027 (301); NFR-3 0,8738 (602) | NFR-1 111 ms, `dropped_iterations` 0, canary đạt | 25,41 % / 28,10 MiB | Khớp |
| run-20261222T200805Z | SCN-05 | NFR-4 | 99 | `control-red-on-target` | NFR-4 p95 11 106,50 ms (122); NFR-5 0,873 (244) | `dropped_iterations` 0, canary đạt | 94,22 % / 59,69 MiB | Khớp |
| run-20261222T200850Z | SCN-06 | NFR-6 | 99 | `control-red-on-target` | NFR-6 p95 11 110,50 ms (129); NFR-7 0,8837 (258) | `dropped_iterations` 0, canary đạt | 166,38 % / 91,45 MiB | Khớp |
| run-20261222T200935Z | SCN-07 | NFR-8 | 99 | `control-red-on-target` | NFR-8 p95 1 609,22 ms (301); NFR-9 0,8721 (602) | `dropped_iterations` 0, canary đạt | 6,04 % / 33,71 MiB | Khớp |

- Tự đếm: 9 / 9 NFR đã duyệt có một lần nháp thoát 99 với threshold của chính NFR đó hỏng; mỗi lần chỉ hỏng đúng các NFR dự kiến ở cột `notes`, không threshold nào khác (canary, `dropped_iterations`) hỏng, nên không phải mã lỗi script hay dừng giữa chừng.
- Biến lỗi đã đặt trong `env.app` khớp `notes` (vd SCN-05 `DELAY…=11s`, `FAIL_RATE…=20`). Mỗi kịch bản một lần nháp, dưới trần 2 lần của thẻ bước 3.
- Tag `phase` ở SCN-01: `early` 10, `mid` 9, `late` 9 mẫu, cộng 28 bằng số mẫu `http_req_duration{journey:pizza}`; p95 110, 110, 118 ms.
- Nghi ngờ G-01 của review bước 2 (máy chủ cắt phản hồi trước 11 s) không xảy ra: p95 11 106 ms và 11 110 ms ở SCN-05, SCN-06, threshold độ trễ hỏng thật.
- RAM `qp-k6` 91 MiB ở 120 VU khớp ước lượng khoảng 0,75 MiB mỗi VU của `triage.md`; 1 020 VU khoảng 0,8 GiB, xa 7,5 GiB (LPF-02).

### Tag `phase` không đổi được khoá NFR (Q12)

- Khoá NFR chỉ sinh ở `config.js :: nfrThreshold` dạng `<metric>{journey:<hành trình>}`; khoá `phase` là `http_req_duration{journey:pizza,phase:<phần>}`, khác chuỗi mọi khoá NFR.
- `loadRun` chỉ gán `[]` cho khoá `report` khi khoá chưa có (`if (!thresholds[k])`); test `config.test.mjs` khẳng định "report never replaces an NFR threshold"; `extractK6` bỏ khoá có mảng rỗng khỏi danh sách threshold (test `checks-summary.test.mjs`), nên 6 file nháp không có threshold `phase` nào.
- Metric con `{journey:pizza}` lọc theo tập con tag, nên thêm tag `phase` vào request không đổi mẫu của NFR-1, 2, 4, 6, 8 (đếm ở trên: 10 + 9 + 9 = 28). `check()` mang tag riêng `{journey:'pizza'}`, không nhận tag `phase`, nên NFR-3, 5, 7, 9 không đổi.
- `phaseNow()` chỉ gọi trong `journey`, đọc `exec.scenario.progress` của kịch bản chính; 3 giá trị cố định, không tăng số chuỗi thời gian.

## Checklist

| Mã | Kết quả | Bằng chứng |
|---|---|---|
| CK-PF-03 | Đạt | `qa-targets.json` chỉ `http://qp-app:3333`, `http://127.0.0.1:3333`; `loadRun` gọi `assertTarget` trước khi dựng options; test "check-target.mjs of the starter allows the two QuickPizza targets only" pass; `docker-compose.yml` chỉ 3 dịch vụ cục bộ; không đích nào là bản công khai (review-intake CK-PF-03) |
| CK-PF-06 | Đạt về nội dung, kèm N-01 | Threshold sinh từ `nfr.csv` theo `journey:pizza` có trong hành trình (K6-6 của `check:k6` 0 lỗi); 2 check của `POST /api/pizza` đọc nội dung (`pizzaOk`, `pizzaVegetarianOk`) và có NFR trên `checks`; không khoá lặp; 9 / 9 NFR đỏ đúng threshold; nhãn `control-red-on-target` có ở 6 / 9 NFR, SCN-03, SCN-04 chạy không khai `--control` (N-01) |
| PF-05 | Đạt | Như CK-PF-06; mã thoát 99, không 105, 107, 108 |
| PF-08 | Đạt | `grep thresholds k6/journeys/` chỉ thấy chú thích; `options = run.options` sinh từ `nfr.csv`; `nfr.csv` không đổi so với `0031c78` (`git status`); `check:k6` 0 lỗi (K6-2, K6-3) |
| PF-14 | Đạt | `summary.js` xoá `setup_data`, che header dạng token; `run-k6.mjs` từ chối ghi khi tóm tắt còn `setup_data` hay `Token` 16 ký tự; `grep -il "token\|setup_data"` trên 18 file nháp: 0 file; không đầu ra đám mây |
| PF-15 | Đạt | Một file hành trình, hình chọn bằng `SHAPE`; mô hình mở cho mọi NFR theo nhịp, `constant-vus` chỉ ở smoke; threshold ở một nơi (`config.js`) |
| Luật mục 5.2 | Đạt | `check:k6` 0 lỗi; ca đối chứng nháp thoát 99 đúng threshold (bảng trên); ảnh `grafana/k6`, `quickpizza-local`, `postgres` ghim `@sha256` ở `docker-compose.yml`, `local_digests` của lần nháp trùng |

## A. Phát hiện mới (đã kiểm chứng trên sản phẩm thật)

Không có: reviewer không chạy hệ thống (theo giao việc); số đo lấy từ 6 file nháp do bước 3 tạo, đã đối chiếu `code_hash`.

## B. Thiếu sót

| # | Vấn đề | Bằng chứng | Mức | Đề xuất |
|---|---|---|---|---|
| N-01 | SCN-03, SCN-04 chạy nháp không khai `--control`, kết cục ghi `thresholds-failed` chứ không phải `control-red-on-target` như chữ của CK-PF-06; `triage.md` mục 1 câu "Mỗi NFR đã duyệt có ca đối chứng nháp đỏ đúng threshold" không nói hai lần này thiếu nhãn. Nội dung đủ cho luật mục 5.2 ("thoát 99 đúng threshold"): gọi `outcome()` trên threshold của hai lần với `controlNfr` NFR-1 (SCN-03), NFR-2 và NFR-3 (SCN-04) đều ra `control-red-on-target`; không threshold ngoài dự kiến hỏng | `run-20261222T200640Z.json`, `run-20261222T200717Z.json` (`control_nfr` null); `run-record.mjs :: outcome`; `triage.md` mục 1 dòng 22 | Nhỏ | Lần chính thức khai `--control=NFR-1` cho SCN-03, `--control=NFR-2` cho SCN-04 (NFR-3 được tính theo luật "một lần đối chứng tính cho mọi NFR đỏ" của `build-slo`); thêm vào `triage.md` mục 1 một câu: hai lần này chạy không `--control`, kết cục suy lại bằng `outcome()` là `control-red-on-target` |

## C. Không nhất quán giữa các file

| # | Vấn đề | Bằng chứng | Mức | Đề xuất |
|---|---|---|---|---|
| N-02 | `triage.md` mục 1 gọi lần đo tag `phase` là "smoke nháp của bước 0", nhưng đó là lần nháp SCN-01 của bước 3 (`run-20261222T200605Z`, có metric `phase`, `code_hash` của bước 3) | `triage.md` dòng 22; `run-20261222T200605Z.json` | Nhỏ | Sửa thành "lần nháp SCN-01 (run-20261222T200605Z)" |

## D. Sai kỹ thuật / sai chuẩn

| # | Vấn đề | Bằng chứng | Mức | Đề xuất |
|---|---|---|---|---|
| N-03 | `host-snapshot.mjs` khi không gọi được `docker` (không có trong PATH, sai context): `spawnSync` trả `status` null và `stderr` null, `r.stderr.trim()` ném `TypeError` thay vì thông báo rõ và mã 3; script chưa có test đơn vị và là bước tay (`pre-flight.md` dòng 10 hẹn chụp trước, sau mỗi lần chính thức), không nối vào `run-k6.mjs` | `scripts/host-snapshot.mjs` dòng 8 → 11 | Nhỏ | Dùng `(r.stderr ?? r.error?.message ?? '').trim()`; cân nhắc gọi từ `run-k6.mjs` trước và sau lần chạy rồi ghi vào `run-<UTC>.json` để không phụ thuộc trí nhớ người chạy |

## E. Đề xuất quy trình

- Tag `phase` chia theo thời gian, không theo số mẫu: ở SCN-08, SCN-09 các phần có nhịp khác nhau nên số mẫu mỗi phần khác nhau, và một phần ba (160 s, 80 s) thô để đọc giây chạm trần của Q16; khi đọc nên kèm số mẫu mỗi phần và mẫu `db` theo thời gian, không kết luận chỉ từ p95 của từng phần.
- Thẻ bước 3 có thể ghi rõ: lần nháp của ca đối chứng luôn khai `--control`, để nhãn kết cục có sẵn trong file nháp (N-01).

## Việc cần làm trước khi sang bước sau

1. Không có mục chặn. Luật trước lần chạy chính thức cho phép chạy.
2. Trước lệnh chính thức: commit thay đổi bước 3 (cây sạch cho `code_hash`); lần chính thức của SCN-03, SCN-04 khai `--control` (N-01).
3. Nhỏ N-01 (câu ở `triage.md`), N-02, N-03: sửa sau được, ghi vào bảng "Xử lý sau review".

## Xử lý sau review

| # | Xử lý | Ở đâu | Người sửa |
|---|---|---|---|
