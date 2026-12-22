# Review: test-design, quickpizza-recommendation

Biên bản review bước 1 (test-design) của feature quickpizza-recommendation, trước HITL #1.

- **Ngày · Reviewer**: 2026-12-23 · qa-reviewer (agent con độc lập, ngữ cảnh tách khỏi orchestrator)
- **Phiên bản soát**: `90e5be4` cộng đầu ra bước 1 chưa commit
- **Kết luận**: Cần sửa
- **Số phát hiện**: Nghiêm trọng 0, Lớn 3, Nhỏ 12, Nghi ngờ 2
- **Phạm vi · Nguồn đối chiếu**: `requirement/requirement.md`, `spec-review.md`, `nfr.csv`, `workload-model.md` mục 1 → 5, `q-and-a.md` mục "Bước 1"; đối chiếu `intake.md`, Q5, quy tắc, checklist, thẻ bước 1 và khung mô hình tải của topic

Lý do kết luận: còn 3 phát hiện Lớn (trạng thái dữ liệu của baseline chưa thành câu hỏi, `maxVUs` không đủ để quan sát NFR-4, Q11 trỏ biên bản soát kế hoạch chưa có), đều sửa được cục bộ bằng câu hỏi, câu chữ hay một biên bản riêng; phạm vi, test basis và phép tính của mô hình tải đúng.

## Phạm vi và cách kiểm

- Biên bản do qa-reviewer viết với tư cách agent con độc lập; nhận định của orchestrator không dùng làm bằng chứng.
- Đã đọc hết 5 file đầu ra (`requirement.md` 28 dòng, `spec-review.md` 63, `nfr.csv` 5, `workload-model.md` 72, `q-and-a.md` 65) và `intake.md`, `docs/he-thong-duoc-test.md`, `docs/ke-hoach-kiem-thu.md` (phần liên quan); đối chiếu `rules-performance-k6.md` (PF-01 → PF-15), `checklist-performance-k6.md`, `pipeline-performance-k6.md` (thẻ bước 1, mục 2.2, 2.4, 5.1, 7), `template-workload-model-performance-k6.md`, `tooling-performance-k6.md` mục 4, 5, `sources-core.md` mục 2.11, `pipeline-principles-core.md` mục 4.2; đọc `k6/lib/config.js` (hình stress, spike, ngưỡng giao tải, canary) và `k6/journeys/pizza.js` để kiểm NFR có quan sát được không.
- Máy kiểm: `npm run check:docs`: 0 lỗi, 1 cảnh báo (ở `reviews/review-intake.md`, không thuộc đầu ra bước 1). `npm run check:k6`: 0 lỗi, 1 cảnh báo (ở `qa-runs/step0-smoke/`); feature này chưa có `scenarios.csv` nên `check-k6` chưa soát `nfr.csv` của feature.
- Không gửi request nào tới hệ thống hay Internet, không chạy Docker, không chạy k6 (theo giao việc). Vì vậy mục A trống; điểm cần số đo ghi ở mức Nghi ngờ kèm cách kiểm.
- Tự đếm `q-and-a.md`: 13 câu; blocking Q1, Q2, Q5 → Q11 (9 câu); Answered 4 (Q2 → Q5); Open 9 (Q1, Q6 → Q13); khớp dòng "Tổng hợp".
- Quét riêng tư 5 file: không có đường dẫn máy, tên người dùng, email, token; cả 5 file lưu LF (0 ký tự CR).

### Tính lại phép quy đổi (CK-PF-15)

| Đại lượng | Tính lại | Kết quả | Khớp `workload-model.md` mục 4 |
|---|---|---|---|
| Nhịp giờ cao điểm | 180 000 × 0,20 | 36 000 lượt / giờ | Khớp |
| λ tải mong đợi | 36 000 ÷ 3 600 | 10 iteration / giây | Khớp |
| Stress; đỉnh spike | 10 × 5; 10 × 10 | 50; 100 (bằng trần Q5 ý d, không vượt) | Khớp |
| Request / giây | 10 × (1 + 2) | 30 (10 chấm, 20 nền; tối đa 2 đọc vì `GET /api/pizza/{id}` chỉ gọi khi có `pizza.id`) | Khớp |
| W | 1,0 + 2 × 0,1 | 1,2 giây | Khớp (0,1 giây mỗi lần đọc là giả định, B-03) |
| L = λW | 10 × 1,2; 50 × 1,2; 100 × 1,2 | 12; 60; 120 | Khớp |
| W tối đa mà `maxVUs` chịu được | 60 ÷ 10; 300 ÷ 50; 500 ÷ 100 | 6; 6; 5 giây | Ghi "6 giây" cho cả ba; spike là 5 giây (D-01) |
| Iteration load 5 phút; soak 30 phút | 10 × 300; 10 × 1 800 | 3 000; 18 000 | Khớp |
| Thời điểm soak chạm trần 5 000 pizza | (5 000 − 3) ÷ 10 | 499,7 giây | Khớp "khoảng 500 giây" |
| Load 5 phút có chạm trần không | 3 + 3 000 | 3 003 < 5 000: không | Không ghi (B-01) |

- Đơn vị thống nhất (giây, iteration / giây); W lấy ở ngưỡng p95 của NFR-1, đúng khung mục 4 (cấp trước đủ VU khi hệ thống chậm tới ngưỡng); số không chép từ ví dụ của khung (ví dụ 72 000, 15 %).
- Hình spike trong `k6/lib/config.js :: buildScenario` đặt nền `startRate = rate / 10`, với đỉnh 100 cho nền 10 = λ; khớp Q10 "trên nền tải mong đợi" (xem C-03).

## Checklist

| Mã | Kết quả | Bằng chứng |
|---|---|---|
| CK-REQ-01 | Đạt (tương đương) | Topic không dùng `AC-n` (`pipeline-performance-k6.md` mục 7 dùng `NFR-n`); `requirement.md` mục 2 có RQ-1 → RQ-4, mỗi dòng một câu hỏi; mã `RQ-n` chưa đăng ký (C-04) |
| CK-REQ-02 | Đạt | RQ-1 → RQ-4 trỏ RN-03 → RN-05 nguyên văn của `intake.md` mục 7; kiểm được qua NFR-1 → NFR-4 và quan sát soak (Q12) |
| CK-REQ-03 | Đạt | Thiếu số nghiệp vụ và NFR thành Q1, Q6 → Q10; "suy giảm" không có ngưỡng thành Q12 |
| CK-TD-01 | Đạt | RQ-1 kiểm bằng NFR-1 → NFR-4; RQ-2, RQ-3 bằng NFR-2 → NFR-4; RQ-4 không có ngưỡng có nguồn, đã hỏi Q12 |
| CK-TD-02 | Đạt | O-05 ghi "gợi ý điểm bắt đầu, không phải ngưỡng"; O-03 (token chỉ kiểm độ dài) ghi quan sát theo thẻ bước 0 |
| CK-TD-03 | Đạt | Bảng phủ endpoint × loại test (`spec-review.md` mục 4), breakpoint và chấm sao ngoài phạm vi có lý do |
| CK-TD-04, 05, 06 | Không áp | Không có trang, luồng giao diện hay ma trận quyền; xác thực ngoài phạm vi hiệu năng (O-03) |
| CK-TD-07 | Không đạt | Câu hỏi có bối cảnh, đề xuất, ảnh hưởng; nhưng thiếu câu về trạng thái dữ liệu (B-01), Q7 thiếu số đo đã có (B-02), Q11 trỏ file chưa có (C-01) |
| CK-TD-08 | Không áp | Chưa có bug; O-03 ghi quan sát theo thẻ bước 0 |
| CK-TD-09 | Đạt | `spec-review.md` mục 5: bốn rủi ro có khả năng × ảnh hưởng và cách đo |
| CK-TD-10 | Không áp | Bước 1 không có phiên khám phá |
| CK-PF-01 | Không đạt | Có nguồn số liệu, nhịp cao điểm 20 % trong một giờ (không chia đều), tỉ trọng, dữ liệu, think time; phần duyệt chờ HITL #1 đúng thẻ bước; thiếu quyết định về trạng thái dữ liệu khi đo (B-01) |
| CK-PF-02 | Đạt | 4 dòng `nfr.csv` đủ metric, phân vị, ngưỡng, đơn vị, loại test, nguồn; cột `source` ghi "giả định của người duyệt, Qn"; đơn vị hợp lệ với `k6/lib/config.js` (`s` → ×1 000, `%` → ÷100); ngưỡng lấy từ mốc Nielsen và ngân sách lỗi, không lấy từ số đo (O-05 ghi rõ không phải ngưỡng), nên không phải ngưỡng chỉnh cho xanh; ghi chú ở D-02, D-04 |
| CK-PF-15 | Không đạt | Phép tính khớp từng dòng (bảng trên); cách chọn `maxVUs` không đủ để quan sát NFR-4 ở stress, spike (D-01) |
| CK-PF-04 | Đạt | NFR theo nhịp, mô hình mở; smoke đóng 1 VU; thứ tự smoke → ca đối chứng → average-load ×3 → stress, spike, soak (`workload-model.md` mục 5) |
| CK-PF-05 | Không đạt | 4 bộ ràng buộc nạp `SharedArray`, xoay vòng; nhưng mọi VU dùng một người dùng không ghi lý do (B-06); trạng thái dữ liệu của baseline khác lúc vận hành (B-01) |

## A. Phát hiện mới (đã kiểm chứng trên sản phẩm thật)

Không có: lượt soát không gửi request tới hệ thống (theo giao việc).

## B. Thiếu sót

| # | Vấn đề | Bằng chứng | Mức | Đề xuất |
|---|---|---|---|---|
| B-01 | Baseline đo ở trạng thái gần rỗng mà không có câu hỏi: môi trường dựng lại với 3 pizza, load 5 phút ở 10 iteration/giây tạo 3 000 pizza nên không bao giờ chạm trần 5 000 và câu xoá mỗi lần ghi; soak chạm trần ở giây 500, stress ở 50 iteration/giây chỉ cần khoảng 100 giây giữ tải. Kết luận RQ-1 (tải mong đợi) đo ở trạng thái lạc quan hơn lúc hệ thống chạy lâu, và cột so theo loại test (Q5 ý i) lẫn hai trạng thái dữ liệu. Mức tác động lên độ trễ chưa đo (rủi ro ở `spec-review.md` dòng 87, `intake.md` mục 9) | `workload-model.md` dòng 31, 48, 49; `spec-review.md` O-06 dòng 65; PF-03 (đầu vào đại diện, khởi động tách riêng), PF-12 | Lớn | Thêm câu blocking cho HITL #1: (a) chấp nhận và ghi giới hạn trong báo cáo; (b) nạp trước tới trần (chạy làm nóng không chấm điểm ≥ 500 giây ở λ, hay nạp dữ liệu bằng lệnh riêng sau khi dựng lại) rồi mới đo; (c) thêm một baseline ở trạng thái đầy. Q12 ghi thêm: phần `early` của soak (0 → 600 giây) phần lớn ở trước trần, nên chênh `early` / `late` gồm cả bước nhảy do trần, không chỉ suy giảm dần |
| B-02 | Q7 thiếu số đo đã có: lần thử của topic trên cùng phiên bản, cùng giới hạn container đo p95 `POST /api/pizza` 108–113 ms ở 20 iteration/giây (gấp đôi λ); NFR-1 < 1 000 ms dư khoảng 9 lần, chỉ bắt suy giảm rất lớn. Đây không phải ngưỡng chỉnh cho xanh (ngưỡng lấy từ Nielsen), nhưng người duyệt cần biết trước khi chốt | `tooling-performance-k6.md` mục 4 (hai dòng "Load"); `q-and-a.md` Q7 dòng 102 | Nhỏ | Thêm vào Context của Q7 số đo này và câu "hồi quy so với baseline dùng dải dao động của PF-04, không dùng NFR-1"; giữ đề xuất ngưỡng như cũ |
| B-03 | Giả định 0,1 giây cho mỗi lần đọc trong W không ghi người đặt, lý do, không có câu ở `q-and-a.md`, trái khung mục 1 ("giả định cũng là một câu ở `q-and-a.md`") | `workload-model.md` dòng 42; `template-workload-model-performance-k6.md` mục 1 | Nhỏ | Ghi "Giả định: test-design đề xuất, lý do: dư gấp khoảng 30 lần số đo lẻ 3 ms" và nhắc trong Q6 hay Q13 |
| B-04 | Mục 5 của mô hình tải chép "1 lần (Q5 ý i)" nhưng bỏ ý cùng câu trả lời: loại nào vượt ngưỡng (gồm soak) thì chạy thêm tới ≥ 3 lần trước HITL #3; ngân sách phút máy dự phòng cho các lần chạy thêm phụ thuộc ý này | `workload-model.md` dòng 60 → 62; `q-and-a.md` Q5 ý (i), (f) | Nhỏ | Thêm vào cột "Lý do" của stress, spike, soak: "vượt ngưỡng thì chạy thêm tới ≥ 3 lần (Q5 ý i)" |
| B-05 | Check nội dung chỉ kiểm ràng buộc chay; ba bộ còn lại (tối đa 1 000 calo mỗi miếng; loại Pepperoni, 2–5 topping; không ràng buộc) chỉ kiểm có pizza đủ trường, nên NFR-3 "check nội dung" đo ít hơn tên gọi với 3/4 bộ dữ liệu | `spec-review.md` dòng 54; `k6/data/restrictions.json`; `k6/journeys/pizza.js :: journey` (hai check của `journey:pizza`) | Nhỏ | Ghi ở `spec-review.md` mục 2 vì sao chỉ kiểm chay (phản hồi có hay không có trường để kiểm calo, Pepperoni, số topping), hay thêm check cho từng ràng buộc kiểm được |
| B-06 | Mọi VU dùng một người dùng và một token (`setup()` đăng ký một người mỗi lần chạy), trái ý "không mọi VU cùng một người dùng" của PF-03 mà không ghi lý do; Q4 đã duyệt cách lấy tài khoản nhưng không bàn số người dùng | `workload-model.md` dòng 30; `spec-review.md` TX-05; PF-03, CK-PF-05; `q-and-a.md` Q4 | Nhỏ | Ghi lý do ở mục 3 (vd: gợi ý không đọc dữ liệu theo người dùng, O-03 cho thấy máy chủ chỉ kiểm độ dài token) hay đề xuất `setup()` tạo N người dùng, chia theo VU |

## C. Không nhất quán giữa các file

| # | Vấn đề | Bằng chứng | Mức | Đề xuất |
|---|---|---|---|---|
| C-01 | Q11 xin duyệt kế hoạch test với Context là `reviews/review-test-plan.md`, nhưng file này chưa có (thư mục `reviews/` gốc repo chỉ có `pm/`). CK-KICKOFF-17 (Bắt buộc) đòi qa-reviewer soát kế hoạch theo họ CK-PLAN trước khi người duyệt duyệt ở HITL #1 | `q-and-a.md` dòng 106; `docs/ke-hoach-kiem-thu.md` dòng 6; `kickoff-checklist-core.md` CK-KICKOFF-17 | Lớn | Chạy review CK-PLAN ra `reviews/review-test-plan.md` trước khi lập phiếu HITL #1; chưa có thì không đưa Q11 vào phiếu |
| C-02 | O-05 (POST 41–110 ms qua 3 lần, GET 3 ms) ghi nguồn "bước 0", nhưng bảng quan sát của bước 0 ở `docs/he-thong-duoc-test.md` chỉ có O-01 → O-04 và không file nào khác ghi các số này; O-05 được dùng làm căn cứ cho khả năng "Thấp" của rủi ro và cho giả định đọc trong W | `spec-review.md` dòng 64, 84; `workload-model.md` dòng 42; `docs/he-thong-duoc-test.md` dòng 58 → 65 | Nhỏ | Ghi O-05 (số lần, ngày, lệnh) vào bảng quan sát của `docs/he-thong-duoc-test.md`, hay đổi nguồn sang dòng "Smoke chính thức" (p95 100 ms) của `tooling-performance-k6.md` mục 4 |
| C-03 | Công thức nền spike ghi "100 ÷ 10" (chép cách code tính `startRate = rate / 10`), còn yêu cầu là "nền bằng tải mong đợi" (Q10, mục 1). Hai cách chỉ trùng khi hệ số spike là 10; người duyệt đổi hệ số ở Q10 (vd 5) thì nền thành 5, không còn bằng λ, mà tài liệu không báo | `workload-model.md` dòng 17, 40; `k6/lib/config.js :: buildScenario`; `q-and-a.md` Q10 | Nhỏ | Ghi công thức nền là "λ = 10" và thêm câu: hình spike của code mẫu đặt nền bằng 1/10 đỉnh, nên hệ số khác 10 cần sửa code ở bước 3 |
| C-04 | `requirement.md` ghi "Trạng thái: chốt ở HITL #0", nhưng file viết ở bước 1 (chưa commit); HITL #0 chốt `intake.md`. Mã `RQ-n` dùng ở `requirement.md`, kế hoạch test nhưng chưa có trong danh sách mã của feature | `requirement.md` dòng 7; `pipeline-performance-k6.md` mục 7; `doc-standard-core.md` dòng 185 | Nhỏ | Đổi thành "viết ở bước 1 từ intake đã chốt ở HITL #0; duyệt ở HITL #1"; giải thích `RQ-n` ở lần đầu trong file (câu hỏi cần trả lời) |
| C-05 | Bảng phủ: cột breakpoint ghi "ngoài phạm vi" ở 4 dòng nhưng "chưa phủ" ở dòng "Đăng ký, đăng nhập", trong khi breakpoint ngoài phạm vi cho cả feature | `spec-review.md` dòng 71 → 76 | Nhỏ | Ghi "ngoài phạm vi" cho mọi ô cột breakpoint |

## D. Sai kỹ thuật / sai chuẩn

| # | Vấn đề | Bằng chứng | Mức | Đề xuất |
|---|---|---|---|---|
| D-01 | `maxVUs` chịu iteration tới 6 giây (stress) và 5 giây (spike, chặn ở 500), trong khi NFR-4 chấm stress, spike ở ngưỡng 10 giây. Khi độ trễ tiến tới vùng 5–10 giây, k6 hết VU, bỏ iteration; code mẫu có ngưỡng an toàn bỏ quá 1 % thì thoát 99, và `build-slo` không tính lần chạy dưới 95 % iteration kế hoạch. Kết quả: NFR-4 không quan sát được trong vùng nó định đo, lần chạy kết thúc là "không giao đủ tải" thay cho kết luận theo NFR-4. Lý do chặn 500 "giữ RAM của k6" không có số đo | `workload-model.md` dòng 47; `nfr.csv` NFR-4; `k6/lib/config.js` (`LOAD_TOLERANCE`, ngưỡng `load-delivery`) | Lớn | Hoặc tính `maxVUs` theo W ở ngưỡng NFR-4 (λ × (10 + 0,2): 510 cho stress, 1 020 cho spike) và đo RAM của k6 bằng một lần chạy nháp ở bước 3; hoặc ghi ở Q8 rằng NFR-4 chỉ quan sát được tới khoảng 5–6 giây và stress, spike có thể kết thúc là "không giao đủ tải", để người duyệt chọn |
| D-02 | Cột `source` của NFR-2, NFR-3 và Q9 trích Google SRE Book như nguồn của ngưỡng, nhưng sách cho khái niệm ngân sách lỗi, không cho con số 1 % hay 99 % của hệ thống này; khác NFR-1, NFR-4 (mốc số của Nielsen) | `nfr.csv` dòng 3, 4; `q-and-a.md` Q9 | Nhỏ | Ghi "1 % do người duyệt chọn; khái niệm ngân sách lỗi theo Google SRE Book ch. 3, 4" và thêm lý do chọn 1 % (không phải 0,1 %) vào Q9 |
| D-03 | NFR-4 áp cả load và soak, nơi NFR-1 (< 1 000 ms) chặt hơn nên NFR-4 không thể đỏ khi NFR-1 đạt; nhưng theo PF-05 mỗi NFR đã duyệt cần một ca đối chứng đỏ đúng threshold của nó, nên NFR-4 kéo theo một ca làm chậm ≥ 10 giây | `nfr.csv` dòng 5; PF-05; `pipeline-performance-k6.md` thẻ bước 2 | Nhỏ | Nêu trong Q8 chi phí ca đối chứng làm chậm ≥ 10 giây, hay đề xuất `load_type` của NFR-4 chỉ `stress;spike` |
| D-04 | Câu "ISTQB CT-PT 4.4 không đòi 100 %" ở NFR-2 và Q9 chưa thấy ở tài liệu nào của kit (`sources-core.md` mục 2.11 chỉ ghi đã đọc mục 4.4), lượt soát không mở được nguồn để kiểm | `nfr.csv` dòng 3; `q-and-a.md` Q9 | Nghi ngờ | Kiểm: mở PDF CT-PT v1.0 mục 4.4 trên istqb.org, trích câu gốc và số trang vào Q9; không có câu tương ứng thì bỏ ý này khỏi cột `source` |
| D-05 | Canary dừng lần chạy khi p95 `GET /api/quotes` ≥ 1 giây; endpoint này chạy chung 2 CPU với `POST /api/pizza`. Ngoại suy từ 21–38 % CPU ở 20 iteration/giây thì đỉnh spike 100 iteration/giây cần khoảng 105–190 % trên trần 200 %, nên canary có thể dừng spike (và stress) trước khi NFR-2 → NFR-4 có số; RQ-3 khi đó được trả lời bằng "canary dừng" chứ không bằng NFR | `intake.md` mục 6, 12; `k6/lib/config.js` `CANARY_THRESHOLDS`; `tooling-performance-k6.md` mục 4 | Nghi ngờ | Kiểm bằng một lần spike nháp ở bước 3 hay 4 (trong khung giờ Q5); trước đó ghi vào Q10 rằng kết cục `canary-abort` ở spike là một câu trả lời hợp lệ cho RQ-3, hay đề xuất cách khác cho canary ở stress, spike |

## E. Đề xuất quy trình

| # | Vấn đề | Bằng chứng | Mức | Đề xuất |
|---|---|---|---|---|
| E-01 | `k6/journeys/pizza.js` đã sửa (chưa commit) để thêm tag `phase` và báo p95 theo ba phần của lần chạy, thực hiện trước cách kết luận Q12 còn Open; file code nằm ngoài quyền ghi của bước 1 | `git status`: `M k6/journeys/pizza.js`; `q-and-a.md` Q12 | Nhỏ | Giữ thay đổi tách riêng, soát ở `review-script-gen.md` bước 3; người duyệt không đồng ý Q12 thì bỏ thay đổi |

## Việc cần làm trước khi sang bước sau (xếp theo mức độ)

1. Lớn: B-01 thêm câu blocking về trạng thái dữ liệu khi đo baseline (trần 5 000 pizza) và ghi giới hạn vào Q12.
2. Lớn: D-01 tính lại `maxVUs` theo NFR-4 hay ghi giới hạn quan sát của NFR-4 vào Q8.
3. Lớn: C-01 có `reviews/review-test-plan.md` trước phiếu HITL #1, hay bỏ Q11 khỏi phiếu.
4. Nhỏ: B-02 → B-06, C-02 → C-05, D-02, D-03, E-01 (câu chữ, nguồn, lý do).
5. Nghi ngờ: D-04 kiểm câu gốc CT-PT mục 4.4; D-05 kiểm bằng lần spike nháp, trước đó ghi vào Q10.

## Xử lý sau review

| # | Xử lý | Người sửa | Ghi chú |
|---|---|---|---|
| B-01 | Thêm Q14 (blocking): chấp nhận baseline dưới trần, soak so dưới trần và ở trần; nạp trước vào Cải tiến | orchestrator | q-and-a.md, workload-model.md mục 5 |
| D-01 | `maxVUs` stress, spike = λ × W ở ngưỡng 10 s: 510, 1 020; RAM của k6 đo ở lần nháp bước 3 | orchestrator | workload-model.md mục 4; Q8 |
| C-01 | Review kế hoạch đã chạy (`reviews/review-test-plan.md`), kế hoạch bản 1.1 trước khi duyệt Q11 | orchestrator |  |
| B-02, D-02, D-04 | Q7 ghi số đo 110 ms và dải PF-04; Q9 ghi 1 % do người duyệt chọn, SRE chỉ cho khái niệm; ISTQB CT-PT 4.4 trỏ `docs/qa-kit/sources-core.md` mục 2.11 | orchestrator | nfr.csv cột source |
| B-03, B-04, B-06, C-03 | Nhãn Giả định cho 0,1 s đọc; lặp tới 3 lần ở mục 5; lý do một người dùng; công thức nền spike | orchestrator | workload-model.md |
| B-05, C-02, C-05 | Lý do chỉ kiểm chay; nguồn O-05; cột breakpoint ghi ngoài phạm vi | orchestrator | spec-review.md |
| D-03, D-05 | NFR theo loại test: NFR-4 chỉ stress, NFR-6 chỉ spike; Q15: `canary-abort` ở spike là câu trả lời hợp lệ cho RQ-3 | orchestrator |  |
| C-04 | Requirement ghi trạng thái chốt; RQ-n là câu hỏi cần trả lời | orchestrator | giữ |
| E-01 | Tag `phase` soát ở review script-gen bước 3; Q12 đã duyệt | orchestrator |  |

## Kiểm lại lượt 2

- **Ngày · Reviewer**: 2026-12-23 · qa-reviewer (agent con độc lập)
- **Phiên bản soát**: `90e5be4` cộng thay đổi chưa commit (lượt sửa sau review)
- **Phạm vi**: chỉ phần đã sửa theo bảng "Xử lý sau review": `nfr.csv` (NFR-1 → NFR-9), `workload-model.md` mục 1 → 5, `q-and-a.md` Q6 → Q15 và bảng Cổng ủy quyền, `spec-review.md` (dòng có mã NFR), `docs/ke-hoach-kiem-thu.md` bản 1.1 (phần liên quan), `CLAUDE.md`, `docs/ai-log.md` mục #3; đối chiếu `scripts/build-slo.mjs`, `scripts/run-k6.mjs`, `k6/journeys/pizza.js`. Không gửi request, không chạy Docker, không chạy k6.
- **Máy kiểm**: `npm run check:docs`: 0 lỗi, 1 cảnh báo (cũ, ở `reviews/review-intake.md`); `npm run check:k6`: 0 lỗi, 1 cảnh báo (cũ, ở `qa-runs/step0-smoke/`).
- **Kết luận**: Đạt. Ba phát hiện Lớn đã sửa và kiểm chứng; còn 5 điểm Nhỏ mới (N2-01 → N2-04, N2-06) và 1 Nghi ngờ mang sang bước 3 (N2-05), phải kiểm bằng lần nháp trước lần chạy chính thức theo `docs/qa-kit/pipeline-principles-core.md` mục 4.3.

### Phát hiện Lớn của lượt 1

| # | Kết quả | Bằng chứng |
|---|---|---|
| B-01 | Đã sửa | Q14 (blocking, Answered): baseline chạy dưới trần, kết luận RQ-1 ghi "dữ liệu dưới trần", soak so `early` dưới trần với `mid`, `late` ở trần, nạp trước vào "Cải tiến"; `workload-model.md` mục 5 dòng average-load trỏ Q14; kế hoạch mục 5 "Kết luận" ý cuối khớp |
| D-01 | Đã sửa | Tính lại: W ở ngưỡng 10 s = 10 + 2 × 0,1 = 10,2 s; stress 50 × 10,2 = 510; spike 100 × 10,2 = 1 020; khớp `workload-model.md` mục 4 và Q8. `preAllocatedVUs` (12, 60, 120) và `maxVUs` load, soak 60 không đổi, đúng. RAM của k6 ở 1 020 VU đo ở lần nháp bước 3 (xem N2-03) |
| C-01 | Đã sửa | `reviews/review-test-plan.md` có (CK-PLAN); Q11 trỏ kế hoạch bản 1.1 và file review đó; Q11 Answered |

### Nhỏ, Nghi ngờ của lượt 1 (đối chiếu nhanh)

- B-02, D-02 (Q7 số đo 110 ms và dải PF-04; Q9 "1 % do người duyệt chọn", SRE chỉ cho khái niệm; cột `source` NFR-2 khớp), B-03, B-04, B-06, C-03 (`workload-model.md` mục 3, 4, 5), D-03 (NFR-4 chỉ `stress`), D-05 (Q15) đã sửa.
- C-04 giữ nguyên theo quyết định của orchestrator (`requirement.md` vẫn ghi "chốt ở HITL #0"); Nhỏ, chấp nhận.
- D-04 (Nghi ngờ): Q9 nay trỏ `docs/qa-kit/sources-core.md` mục 2.11; câu gốc CT-PT mục 4.4 vẫn chưa được trích, giữ Nghi ngờ, không ảnh hưởng ngưỡng (1 % do người duyệt chọn).

### Phát hiện của review PM (`reviews/pm/20261223-kickoff.md`)

| # | Kết quả | Bằng chứng |
|---|---|---|
| PM-1 (Nghiêm trọng) | Đã sửa, phương án (A) | `nfr.csv` mỗi dòng đúng một hình chấm điểm: NFR-1 → NFR-3 `load` (NFR-3 thêm `smoke`, hình không chấm điểm theo `build-slo.mjs` `NOT_SCORING_SHAPES`), NFR-4, NFR-5 `stress`, NFR-6, NFR-7 `spike`, NFR-8, NFR-9 `soak`; cả 9 dòng `approved` = yes. `build-slo` không còn gộp hình khác nhau vào một kết luận. Mã NFR khớp ở `workload-model.md` mục 2, 4, 5, `spec-review.md` TX-01, bảng phủ, bảng rủi ro, Q7 → Q9, Q15, kế hoạch mục 5, 5.1, 7, `docs/ai-log.md` #3 |
| PM-3 (Lớn) | Đã sửa | Như D-01 ở trên |
| PM-5 (Lớn) | Đã sửa câu chữ; còn một việc khi chạy | Kế hoạch mục 7 (tiêu chí bắt đầu) và mục 11 dòng "Ngưỡng do AI đề xuất": commit `nfr.csv` trước lần chạy chính thức đầu, mã commit ghi ở bảng Cổng ủy quyền, PM + QA đọc `git log`. Dòng HITL #1 của bảng Cổng ủy quyền chưa có mã commit (chưa commit); orchestrator điền khi commit, trước lần chạy chính thức đầu |
| PM-6 (Lớn) | Sửa phần lớn | Kế hoạch mục 5 "Bằng chứng hai phía" và mục 11: ảnh chụp CPU của mọi container trước mỗi lần chạy chính thức, ghi ở `triage.md`. PM đề xuất trước **và sau** mỗi lần; kế hoạch chỉ ghi "trước" (N2-04) |

### Điểm mới sinh ra từ lượt sửa

| # | Vấn đề | Bằng chứng | Mức | Đề xuất |
|---|---|---|---|---|
| N2-01 | Tách NFR theo hình làm số ca đối chứng tăng: 8 NFR chấm điểm, mỗi NFR một ca đối chứng "cùng hình tải với NFR đó" (kế hoạch mục 5, mục 7 nhóm 1); NFR checks đỏ cần làm lỗi, NFR độ trễ cần làm chậm, nên ít nhất 2 ca mỗi hình (8 lần, gồm hình stress, spike, soak). Ước lượng phút máy chưa tính lại; ca đối chứng soak đủ 30 phút thì vượt ngân sách 130 phút | `workload-model.md` mục 5 dòng "ca đối chứng"; `build-slo.mjs` (một lần đối chứng tính cho mọi NFR đỏ trong lần đó); ước lượng ở `reviews/pm/20261223-kickoff.md` | Nhỏ | Ở bước 2 ghi thời lượng ca đối chứng trong `scenarios.csv` (cùng hình, rút ngắn 0,5–2 phút) và ước lượng phút máy theo kịch bản ở phiếu HITL #2 |
| N2-02 | Q5 ý (i) vẫn ghi "loại nào vượt ngưỡng (gồm soak) thì chạy thêm tới ≥ 3 lần", trong khi Q15 đổi: stress, spike "tới 3 lần", soak "dừng và hỏi". Người đọc Q5 không thấy câu đã được thay | `q-and-a.md` Q5 ý (i); Q15; kế hoạch mục 5 | Nhỏ | Thêm vào câu trả lời Q5 ý (i) "(cách chạy lại: xem Q15)" và ghi ở lịch sử thay đổi |
| N2-03 | `maxVUs` spike 1 020 tăng gấp đôi cấp cũ; kế hoạch mục 11 chưa có rủi ro RAM của `qp-k6` (máy ảo Docker 7,5 GiB) mà PM-7 đã nêu | `workload-model.md` mục 4; kế hoạch mục 11; PM-20261223-7 ý 3 | Nhỏ | Thêm dòng rủi ro: dấu hiệu RAM `qp-k6` cao ở lần nháp spike; cách giảm: đo ở bước 3, hạ `maxVUs` kèm ghi giới hạn đo của NFR-6 nếu cần |
| N2-04 | Ảnh chụp container ngoài đồ án chỉ "trước" mỗi lần chạy | Kế hoạch mục 5, mục 11 | Nhỏ | Ghi "trước và sau" để thấy tải chen vào trong lần chạy |
| N2-05 | Ca đối chứng làm chậm 11 s (Q8) cần 50 × 11,2 = 560 VU ở stress, 100 × 11,2 = 1 120 ở spike, quá `maxVUs` 510, 1 020: lần đối chứng sẽ bỏ iteration cùng lúc với đỏ NFR-4, NFR-6. Đọc code thì kết cục xét NFR đích trước (PM-14, review kế hoạch E-02), chưa chạy thử | `workload-model.md` mục 4; Q8; `scripts/run-k6.mjs` (`outcome`, `controlNfr`) | Nghi ngờ | Kiểm ở lần nháp bước 3 (`--draft --control=NFR-4`, `--control=NFR-6`): kết cục phải là `control-red-on-target`; không được thì đổi độ chậm (vd 10,5 s) hay rút ngắn hình, ghi ở pre-flight |
| N2-06 | File review này có hai mục "## Xử lý sau review"; mục đầu chỉ có bảng rỗng | File này, hai tiêu đề liền nhau trước mục lượt 2 | Nhỏ | Xoá mục rỗng |
