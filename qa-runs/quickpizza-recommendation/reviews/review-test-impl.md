# Review: test-impl, quickpizza-recommendation

Biên bản review bước 2 (test-impl) của feature quickpizza-recommendation, trước HITL #2.

- **Ngày · Reviewer**: 2026-12-23 · qa-reviewer (agent con độc lập, ngữ cảnh tách khỏi orchestrator)
- **Phiên bản soát**: `90e5be4` cộng đầu ra bước 1, 2 chưa commit
- **Kết luận**: Cần sửa
- **Số phát hiện**: Nghiêm trọng 0, Lớn 1, Nhỏ 7, Nghi ngờ 1
- **Phạm vi · Nguồn đối chiếu**: `scenarios.csv`, `test-data.md`, `workload-model.md` mục 6; đối chiếu `nfr.csv`, `q-and-a.md` (Q5, Q8, Q14, Q15), thẻ bước 2, CK-PF-04, 05, 15, PF-05, PF-15, `tooling-performance-k6.md` mục 4, 5, `k6/lib/config.js`

Lý do kết luận: còn 1 phát hiện Lớn (stress và spike chạm trần 5 000 pizza giữa lần chạy nhưng giới hạn đã duyệt ở Q14 chỉ nói đúng cho soak, sai thời điểm cho stress, bỏ sót spike), sửa được cục bộ bằng câu chữ và một câu hỏi ở HITL #2; độ phủ NFR, ca đối chứng, executor, phép tính VU và ngân sách đều đúng.

## Phạm vi và cách kiểm

- Biên bản do qa-reviewer viết với tư cách agent con độc lập; nhận định của orchestrator không dùng làm bằng chứng.
- Đã đọc hết `scenarios.csv` (10 dòng), `test-data.md`, `workload-model.md` (cả file, trọng tâm mục 4, 6), `nfr.csv` (9 dòng, cả 9 `approved` = `yes`), các câu Q5, Q8 → Q15 của `q-and-a.md`, `k6/journeys/pizza.js`, `k6/lib/data.js`, `k6/data/restrictions.json`, `scripts/run-k6.mjs :: faultEnv`, `scripts/lib/run-record.mjs` (cách chọn kết cục), `scripts/lib/stack.mjs :: appEnvAllowed`.
- Máy kiểm: `npm run check:docs`: 0 lỗi, 1 cảnh báo (ở `reviews/review-intake.md`, không thuộc bước 2). `npm run check:k6`: 0 lỗi, 1 cảnh báo (ở `qa-runs/step0-smoke/`, không thuộc feature này).
- Dựng lại cấu hình k6 của cả 10 kịch bản bằng chính `buildScenario`, `buildThresholds`, `plannedIterations` của `k6/lib/config.js` (script Node ở thư mục nháp ngoài repo, không sửa file nào) và tách biến lỗi của cột `notes` bằng đúng regex của `faultEnv` cộng mẫu `appEnvAllowed`. Kết quả ở các bảng dưới.
- Không gửi request nào tới hệ thống hay Internet, không chạy Docker, không chạy k6 (theo giao việc); `test-results/` không đọc. Vì vậy mục A trống; điểm cần số đo ghi Nghi ngờ kèm cách kiểm.
- Quét riêng tư 3 file đầu ra: không đường dẫn máy, email, token, mật khẩu; LF.

### Cấu hình k6 dựng lại từ `scenarios.csv`

| SCN | Hình | Stages / thời lượng (config.js) | Iteration kế hoạch | Trần bỏ (1 %) | Threshold NFR sinh ra | Biến lỗi (`faultEnv`) |
|---|---|---|---|---|---|---|
| SCN-01 | smoke | 30 s, 1 VU | – | – | `checks{journey:pizza}` `rate>0.99` | – |
| SCN-02 | load | 300 s | 3 000 | 30 | duration `p(95)<1000`, failed `rate<0.01`, checks `rate>0.99` | – |
| SCN-03 | load | 30 s | 300 | 3 | như SCN-02 | `DELAY…=1500ms` |
| SCN-04 | load | 30 s | 300 | 3 | như SCN-02 | `FAIL_RATE…=20` |
| SCN-05 | stress | 6 s → 5, giữ 18 s, 6 s → 0; startRate 1 | 123 | 1 | duration `p(95)<10000`, checks `rate>0.99` | `DELAY…=11s`, `FAIL_RATE…=20` |
| SCN-06 | spike | 9 s nền 1, 2 s → 10, giữ 9 s, 2 s → 1, 9 s nền 1 | 130 | 1 | như SCN-05 | `DELAY…=11s`, `FAIL_RATE…=20` |
| SCN-07 | soak | 30 s | 300 | 3 | duration `p(95)<1000`, checks `rate>0.99` | `DELAY…=1500ms`, `FAIL_RATE…=20` |
| SCN-08 | stress | 96 s → 50, giữ 288 s, 96 s → 0; startRate 5 | 19 440 | 194 | như SCN-05 | – |
| SCN-09 | spike | 72 s nền 10, 12 s → 100, giữ 72 s, 12 s → 10, 72 s nền 10 | 9 960 | 99 | như SCN-05 | – |
| SCN-10 | soak | 1 800 s | 18 000 | 180 | như SCN-07 | – |

- Mọi dòng dựng được, cột `executor` trùng executor của hình, mọi `nfr_ids` có `load_type` chứa hình của kịch bản (không dòng nào ném lỗi). Kịch bản không phải ca đối chứng không tách ra biến lỗi nào, nên lần chạy chính thức của chúng không bị `faultRules` đòi `--control`.

### Độ phủ NFR × kịch bản chấm × ca đối chứng (PF-05, thẻ bước 2)

| NFR | `load_type` | Kịch bản chấm | Ca đối chứng (hình) | Lỗi có chủ đích làm đỏ được không |
|---|---|---|---|---|
| NFR-1 | load | SCN-02 | SCN-03 (load) | Có: làm chậm 1,5 s ≥ ngưỡng p95 1 000 ms |
| NFR-2 | load | SCN-02 | SCN-04 (load) | Có: làm lỗi 20 % ≫ 1 % (lần thử ở tooling mục 4: `http_req_failed` tăng) |
| NFR-3 | load; smoke | SCN-02 (SCN-01 không chấm) | SCN-04 (load) | Có: 2 check của `POST /api/pizza` hỏng khi request lỗi (tooling mục 4: 0,88 → 0,89) |
| NFR-4 | stress | SCN-08 | SCN-05 (stress) | Có trên giấy: 11 s > 10 s; xem Nghi ngờ G-01 |
| NFR-5 | stress | SCN-08 | SCN-05 (stress) | Có: làm lỗi 20 % |
| NFR-6 | spike | SCN-09 | SCN-06 (spike) | Có trên giấy: 11 s > 10 s; xem G-01 |
| NFR-7 | spike | SCN-09 | SCN-06 (spike) | Có: làm lỗi 20 % |
| NFR-8 | soak | SCN-10 | SCN-07 (soak) | Có: làm chậm 1,5 s |
| NFR-9 | soak | SCN-10 | SCN-07 (soak) | Có: làm lỗi 20 % |

- Tự đếm: 9 / 9 NFR đã duyệt có ≥ 1 kịch bản chấm và ≥ 1 ca đối chứng cùng hình; 10 kịch bản, 1 smoke, 1 baseline, 5 ca đối chứng, 3 kịch bản chính stress, spike, soak.
- `run-record.mjs` chọn `control-red-on-target` khi k6 thoát 99 và có threshold hỏng truy về NFR đã khai, xét trước `load-not-delivered`, nên threshold an toàn `dropped_iterations` (trần 1 hay 3 ở ca đối chứng) không che kết cục của ca đối chứng.

### Tính lại phép quy đổi (CK-PF-15)

| Đại lượng | Tính lại | Kết quả | Khớp mục 4, 6 |
|---|---|---|---|
| λ; stress; đỉnh spike | 180 000 × 0,2 ÷ 3 600; × 5; × 10 | 10; 50; 100 iteration/s | Khớp; đỉnh spike bằng trần Q5 ý d |
| W ở ngưỡng NFR-1; NFR-4, NFR-6 | 1,0 + 2 × 0,1; 10 + 2 × 0,1 | 1,2 s; 10,2 s | Khớp |
| Cấp trước load / stress / spike | 10 × 1,2; 50 × 1,2; 100 × 1,2 | 12; 60; 120 | Khớp SCN-02, 08, 09, 10 |
| `maxVUs` load, soak; stress; spike | 60 ÷ 10 = 6 s chịu được; 50 × 10,2; 100 × 10,2 | 60; 510; 1 020 | Khớp |
| SCN-03, SCN-07 | 10 × (1,5 + 0,2) | 17 → cấp trước 20, tối đa 40 | Khớp |
| SCN-05 | 5 × 11,2 | 56 → 60 / 120 | Khớp |
| SCN-06 | 10 × 11,2 | 112 → 120 / 150 | Khớp |
| Iteration kế hoạch load; soak | 10 × 300; 10 × 1 800 | 3 000; 18 000 | Khớp `plannedIterations` |
| Ngân sách chính thức | 1 + 5 × 1 + 3 × 5,5 + 8,5 + 4,5 + 30,5; lặp stress, spike thêm 2 × 8,5 + 2 × 4,5 | 66; tối đa 92 phút | Khớp; cộng nháp 10 phút: 76 → 102, trong 75–130 (Q5 ý f) |

### Thời điểm chạm trần 5 000 pizza (O-06, Q14), tính theo stages của `config.js`

| Kịch bản | Cách tính (bắt đầu 3 pizza, mỗi iteration thành công thêm 1) | Chạm trần | Ghi ở tài liệu |
|---|---|---|---|
| SCN-02 load | 3 000 + 3 | Không chạm | Q14, `test-data.md` mục 3: khớp |
| SCN-10 soak | 4 997 ÷ 10 | khoảng giây 500 (phần `early` là 0 → 600 s) | Q14, `test-data.md`: khớp giây; xem N-07 |
| SCN-08 stress | 96 s đầu: (5 + 50) ÷ 2 × 96 = 2 640; còn 2 357 ÷ 50 = 47 s | khoảng giây **143**, đầu phần giữ | Q14 ghi "khoảng giây 100"; `test-data.md` không nhắc |
| SCN-09 spike | 72 × 10 + 12 × 55 = 1 380 ở giây 84; còn 3 617 ÷ 100 = 36 s | khoảng giây **120**, giữa phần đỉnh (84 → 156 s) | Không nơi nào nhắc |

## Checklist

| Mã | Kết quả | Bằng chứng |
|---|---|---|
| CK-PF-04 | Đạt, kèm N-02 | Arrival-rate cho mọi NFR theo nhịp (SCN-02 → 10), `constant-vus` chỉ ở smoke; hình tải đơn (tăng, giữ, giảm; spike một đỉnh) theo `config.js`; smoke và ca đối chứng đứng trước baseline ở `workload-model.md` mục 5 (thứ tự dòng), chưa ghi thành thứ tự chạy (N-02) |
| CK-PF-05 | Không đạt (một ý, mức Nhỏ) | Đạt: 4 bộ ràng buộc ở `SharedArray`, xoay vòng `__ITER + __VU` (`k6/lib/data.js :: restrictionsFor`), không bộ nhớ đệm kết quả gợi ý (phản hồi ngẫu nhiên); một người dùng có lý do và đã duyệt ở HITL #1 (N-06 về nguồn). Thiếu: khởi động nóng chưa tách hay chưa có quyết định (N-01) |
| CK-PF-15 | Đạt | Bảng tính lại ở trên, mọi số khớp |
| CK-PF-01, 02 | Không soát lại | Đã soát ở `review-test-design.md`; NFR-1 → 9 đã duyệt |
| CK-TI-01 | Đạt | 9 / 9 NFR có kịch bản chấm và ca đối chứng (bảng độ phủ) |
| CK-TI-02 | Không áp | Không dùng kỹ thuật EP, BVA; độ phủ đo bằng NFR × hình tải |
| CK-TI-03 | Đạt | Oracle là threshold sinh từ `nfr.csv` (bảng cấu hình); mỗi ca đối chứng ghi NFR dự kiến đỏ |
| CK-TI-04 | Đạt | Mỗi kịch bản một mục đích; ca đối chứng gộp hai lỗi (SCN-05 → 07) được PF-05 cho phép (một ca đối chứng tính cho mọi NFR đỏ) |
| CK-TI-05 | Đạt | `test-data.md`: không mật khẩu thật, mật khẩu sinh trong `setup()` (`k6/journeys/pizza.js :: setup`), không dùng tài khoản `default` (Q4) |
| CK-TI-06 | Đạt | SCN-03 (độ trễ) và SCN-04 (lỗi) khác rủi ro; ca đối chứng mỗi hình vì `load_type` tách theo loại test |
| CK-TI-07, 08, 09 | Không áp | Không trang feature khác; chưa có HITL #3 |
| PF-05 notes `KHOÁ=GIÁ TRỊ` | Đạt | `faultEnv` tách đúng 1–2 biến ở SCN-03 → 07, cả hai khớp `^QUICKPIZZA_(DELAY|FAIL_RATE)_…$`; giá trị `1500ms`, `11s`, `20` |

## A. Phát hiện mới (đã kiểm chứng trên sản phẩm thật)

Không có: bước này không chạy hệ thống (theo giao việc).

## B. Thiếu sót

| # | Vấn đề | Bằng chứng | Mức | Đề xuất |
|---|---|---|---|---|
| B-01 | Stress và spike chạm trần 5 000 pizza giữa lần chạy, giới hạn đã duyệt không phủ: spike chạm ở khoảng giây 120, giữa phần đỉnh 84 → 156 s, không tài liệu nào nhắc; stress chạm ở khoảng giây 143 chứ không phải 100. Từ mốc đó mỗi lần ghi kèm một câu xoá (O-06), nên p95 của NFR-6 (và NFR-4) đo lẫn hai trạng thái dữ liệu; kết quả "vượt ngưỡng" có thể bị quy cho đỉnh tải trong khi nguyên nhân là câu xoá | Bảng "Thời điểm chạm trần" ở trên; Q14 (`q-and-a.md` dòng 35); `test-data.md` dòng 29 chỉ nói baseline, soak; tag `phase` chia ba theo tiến độ nên với spike phần `mid` (80 → 160 s) chứa cả trước và sau trần | Lớn | Sửa `test-data.md` mục 3 và `workload-model.md` mục 6 (cột "Cách tính" SCN-08, SCN-09): ghi giây chạm trần 143 và 120; đưa lên phiếu HITL #2 một câu (Q16) cho người duyệt: chấp nhận và ghi giới hạn ở báo cáo (như Q14), hay đổi kịch bản (vd nạp trước tới trần để cả lần chạy ở trần) |
| B-02 | Khởi động nóng chưa có quyết định: SCN-02 bắt đầu ngay 10 iteration/s trên môi trường vừa dựng lại (`down -v`), p95 của NFR-1 gộp cả giây đầu; PF-03 yêu cầu số đo khởi động tách khỏi số đo ổn định | `workload-model.md` mục 3, 6; `test-data.md` mục 3; `scenarios.csv` SCN-02; PF-03 ý 2 | Nhỏ | Ghi một dòng quyết định ở `workload-model.md` mục 3: chấp nhận (lý do: vài giây đầu dưới 5 % của 3 000 mẫu nên ít ảnh hưởng p95) và báo p95 phần `early` riêng từ tag `phase` đã có, hoặc thêm khởi động không chấm trước kịch bản chính |
| B-03 | Thứ tự chạy chưa ghi thành một dòng: mã SCN-02 (baseline) đứng trước các ca đối chứng SCN-03 → 07, người chạy dễ hiểu là chạy theo mã | `scenarios.csv`; `workload-model.md` mục 5, 6; CK-PF-04, PF-15 | Nhỏ | Thêm dưới bảng mục 6: "Thứ tự chạy: SCN-01 → SCN-03 → SCN-07 → SCN-02 × 3 → SCN-08, SCN-09, SCN-10" |
| B-04 | Q5 ý (d) ghi "xem lại ở HITL #2" nhưng mục 6 không nói kịch bản nào chạm trần tải 100 iteration/s | Q5 ý (d); SCN-09 đỉnh 100 iteration/s (khoảng 300 request/giây kèm tải nền) | Nhỏ | Thêm một dòng ở mục 6: đỉnh SCN-09 bằng trần Q5 ý (d), không kịch bản nào vượt |
| B-05 | Đo RAM của k6 ở 510, 1 020 VU "bằng lần nháp bước 3" chưa có kịch bản nháp nào ép tới số VU đó (ca đối chứng SCN-05, 06 chỉ cần khoảng 56, 112 VU), và ngân sách nháp 10 phút không đủ cho một lần nháp SCN-08 hay SCN-09 (8, 4 phút) | `workload-model.md` dòng 50 và 85 | Nhỏ | Ghi cách đo (vd lần nháp SCN-09 có `--app-env` làm chậm vừa đủ để VU lên gần `maxVUs`, đọc RAM `qp-k6` từ `stats`) và cộng phút của nó vào ngân sách nháp; tổng vẫn dưới 130 phút |

## C. Không nhất quán giữa các file

| # | Vấn đề | Bằng chứng | Mức | Đề xuất |
|---|---|---|---|---|
| C-01 | Lý do một người dùng trích O-03, nhưng O-03 chỉ nói máy chủ nhận mọi token 16 ký tự; ý "gợi ý không đọc dữ liệu theo người dùng" là giả định của test-design, ở `test-data.md` không mang nhãn giả định | `test-data.md` dòng 14; `workload-model.md` dòng 30 (có nhãn); `spec-review.md` O-03 | Nhỏ | Ở `test-data.md` dòng 14 thêm "(Giả định của test-design, duyệt HITL #1)" như `workload-model.md` |
| C-02 | Q14 nói soak "phần `early` dưới trần", nhưng `early` là một phần ba tiến độ (0 → 600 s) còn trần chạm ở khoảng giây 500: khoảng 100 s cuối của `early` đã ở trần | Q14; `k6/journeys/pizza.js :: phaseNow`; bảng chạm trần | Nhỏ | Sửa cùng lúc với B-01: ghi "`early` phần lớn dưới trần (0 → khoảng 500 s)" hay so `mid`, `late` với baseline thay vì với `early` |
| C-03 | `workload-model.md` thêm mục 6 và đổi dòng "Kịch bản" ở đầu file nhưng "Lịch sử thay đổi" chỉ có hai dòng của bước 1 | `workload-model.md` dòng 8, 68 → 85, 87 → 91 | Nhỏ | Thêm dòng "2026-12-23 · Mục 6, `scenarios.csv`, `test-data.md` · Bước 2" |

## D. Sai kỹ thuật / sai chuẩn

| # | Vấn đề | Bằng chứng | Mức | Đề xuất |
|---|---|---|---|---|
| D-01 | Câu "Nằm trong 75–130 phút" đặt ngay sau "cộng khoảng 66 phút": 66 phút chính thức ở dưới 75, chỉ khi cộng 10 phút nháp mới vào khoảng; người duyệt HITL #2 đọc dễ hiểu nhầm | `workload-model.md` dòng 85 | Nhỏ | Viết rõ: "chính thức 66 → 92 phút, cộng nháp khoảng 10 phút: 76 → 102 phút, trong 75–130 (Q5 ý f)" |

## Nghi ngờ

| # | Vấn đề | Lý do | Cách kiểm | Mức |
|---|---|---|---|---|
| G-01 | Ca đối chứng SCN-05, SCN-06 có thể không làm đỏ NFR-4, NFR-6 (độ trễ) dù kết cục vẫn `control-red-on-target` | Chưa kiểm máy chủ QuickPizza có giới hạn thời gian ghi phản hồi dưới 11 s không; nếu có, request bị cắt thành lỗi nhanh, chỉ `checks` đỏ. Kết cục chỉ xét NFR khai ở `--control`, nên khai `--control=NFR-5` sẽ xanh mà NFR-4 chưa được chứng minh | Ở lần nháp bước 3: chạy SCN-05, SCN-06 với `--control=NFR-4` / `NFR-6`, đọc `run-*.json` thấy `http_req_duration{journey:pizza}` hỏng với p95 ≥ 11 000 ms; lần chính thức khai `--control` là NFR độ trễ | Nghi ngờ (liên quan oracle: chưa kiểm thì coi như Lớn trước lần chạy chính thức, theo `pipeline-principles-core.md` mục 4.3) |

## E. Đề xuất quy trình

- Thẻ bước 2 nên yêu cầu ghi giây chạm trần dữ liệu (hay mốc trạng thái khác) cho mọi kịch bản có hình đổi nhịp, tính theo stages thật của `config.js`; ở đây phép tính tay của Q14 giả định nhịp đỉnh từ giây 0 nên lệch 43 s.

## Việc cần làm trước khi sang bước sau

1. Lớn B-01: ghi giây chạm trần của stress, spike; câu hỏi Q16 lên phiếu HITL #2.
2. Nghi ngờ G-01: giao bước 3 kiểm bằng lần nháp, khai `--control` theo NFR độ trễ.
3. Nhỏ B-02 → B-05, C-01 → C-03, D-01: sửa câu chữ trước HITL #2 (sửa sau được).

## Xử lý sau review

| # | Xử lý | Ở đâu | Người sửa |
|---|---|---|---|
| B-01 | Q16 (gộp phiếu HITL #2): chấp nhận stress, spike chạm trần giữa lần chạy; giây chạm trần ở `workload-model.md` mục 4, `test-data.md` mục 3; Q14 sửa về phần `early` | orchestrator | |
| G-01 | Lần nháp bước 3: SCN-05 `--control=NFR-4` đỏ NFR-4 (p95 11 106 ms) và NFR-5 (0,873); SCN-06 `--control=NFR-6` đỏ NFR-6 (11 110 ms), NFR-7 (0,884); cả hai `control-red-on-target` | orchestrator | `test-results/k6-draft/` (không commit), ghi ở `review-script-gen.md` |
| Nhỏ | Khởi động nóng, thứ tự chạy, đỉnh spike = trần Q5 ý d, RAM k6 đọc từ lần chính thức, nhãn giả định một người dùng, dòng lịch sử mục 6, câu ngân sách viết lại | orchestrator | `workload-model.md` mục 6 |

## Kiểm lại lượt 2

Lượt 2 do qa-reviewer (agent con độc lập) soát ngày 2026-12-23 trên `0031c78` cộng `q-and-a.md` chưa commit; chỉ soát phần đã sửa so với từng phát hiện (`docs/qa-kit/pipeline-principles-core.md` mục 4.4).

- **Kết luận lượt 2**: Đạt. Lớn B-01 và Nghi ngờ G-01 đã đóng có bằng chứng; còn 3 điểm Nhỏ mới (R2-01 → R2-03), sửa sau được.

| # | Kết quả | Bằng chứng |
|---|---|---|
| B-01 (Lớn) | Đã sửa | Q16 ở `q-and-a.md` mục "Sau HITL #1" (Answered, chấp nhận, nạp trước vào "Cải tiến trong tương lai"); giây chạm trần stress 143, spike 120 ở `workload-model.md` mục 4 (dòng "Giây chạm trần ở stress, spike") và `test-data.md` mục 3; đặt ở mục 4 thay vì cột "Cách tính" mục 6 như đề xuất, đủ ý |
| G-01 (Nghi ngờ) | Đã kiểm, đóng | `run-20261222T200805Z.json` (SCN-05, `control_nfr` NFR-4): NFR-4 p95 11 106 ms hỏng, kết cục `control-red-on-target`; `run-20261222T200850Z.json` (SCN-06, NFR-6): p95 11 110 ms; máy chủ không cắt phản hồi trước 11 s. Chi tiết ở `review-script-gen.md` |
| B-02 | Đã sửa | `workload-model.md` mục 6: quyết định không tách khởi động nóng, ghi ở giới hạn của báo cáo |
| B-03 | Đã sửa | `workload-model.md` mục 6: dòng "Thứ tự chạy" đúng đề xuất |
| B-04 | Đã sửa | `workload-model.md` mục 6: đỉnh spike bằng trần Q5 ý d |
| B-05 | Đã sửa một phần, xem R2-02 | `workload-model.md` mục 6: RAM k6 đọc từ lần chính thức, thiếu thì `generator-saturated` |
| C-01 | Đã sửa | `test-data.md` mục 1: "Giả định của test-design" |
| C-02 | Đã sửa | Q14 cột Đề xuất: "`early` (phần lớn dưới trần)" |
| C-03 | Đã sửa | `workload-model.md` Lịch sử thay đổi: dòng mục 6 |
| D-01 | Đã sửa | `workload-model.md` mục 6: "cộng lần nháp ... 76–102 phút, trong 75–130 phút" |

| # | Vấn đề | Bằng chứng | Mức | Đề xuất |
|---|---|---|---|---|
| R2-01 | Q14 cột câu hỏi vẫn ghi "stress ở khoảng giây 100"; Q16 đã sửa thành 143 nhưng Q14 không trỏ sang | `q-and-a.md` Q14 | Nhỏ | Thêm vào Q14 "(đã tính lại ở Q16: khoảng giây 143)" |
| R2-02 | `workload-model.md` mục 4 dòng `maxVUs` stress, spike vẫn ghi "RAM của k6 ở mức này đo bằng lần nháp bước 3", trái mục 6 ("không chạy nháp riêng; đọc từ lần chính thức") | `workload-model.md` mục 4, mục 6 | Nhỏ | Sửa mục 4 cho khớp mục 6 (ước lượng từ nháp SCN-06 khoảng 0,75 MiB mỗi VU, đo thật ở lần chính thức) |
| R2-03 | Bảng "Xử lý sau review" ghi lệch cột: "orchestrator" nằm ở cột "Ở đâu", tên file ở cột "Người sửa"; dòng "Nhỏ" ghi "Ở đâu: `workload-model.md` mục 6" nhưng C-01 sửa ở `test-data.md`, B-01 ở `workload-model.md` mục 4; `workload-model.md` mục 3 lặp nhãn "Giả định của test-design" hai lần trong một câu | Bảng "Xử lý sau review" ở trên; `workload-model.md` mục 3 | Nhỏ | Đổi chỗ hai cột, liệt kê đúng file từng mục; bỏ một nhãn lặp |
