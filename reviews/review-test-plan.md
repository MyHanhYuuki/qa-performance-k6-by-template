# Review: kế hoạch test, đồ án qa-performance-k6-by-template

Biên bản review kế hoạch kiểm thử `docs/ke-hoach-kiem-thu.md` bản 1.0 theo họ CK-PLAN, trước khi duyệt ở HITL #1 (Q11).

- **Ngày · Reviewer**: 2026-12-23 · qa-reviewer (agent con độc lập, không viết kế hoạch)
- **Phiên bản soát**: `90e5be4` cộng thay đổi chưa commit (kế hoạch, `nfr.csv`, `spec-review.md`, `workload-model.md` chưa có commit)
- **Kết luận**: Cần sửa. Còn 5 phát hiện Lớn, sửa được cục bộ từng mục; không sai phạm vi hay test basis.
- **Số phát hiện**: Nghiêm trọng 0, Lớn 5, Nhỏ 9, Nghi ngờ 1
- **Phạm vi · Nguồn đối chiếu**: `docs/ke-hoach-kiem-thu.md`; khung `template-test-plan-core.md`; `rules-performance-k6.md`, `pipeline-performance-k6.md`, `rules-core.md` C-16, C-49; feature `quickpizza-recommendation`; `CLAUDE.md`, `docs/he-thong-duoc-test.md`

## Phạm vi và cách kiểm

- Đọc hết kế hoạch (159 dòng), khung kế hoạch (mục "Khung", "Hướng dẫn điền theo mục"), `intake.md`, `q-and-a.md`, `requirement/requirement.md`, `spec-review.md`, `nfr.csv`, `workload-model.md`, `CLAUDE.md`, `docs/he-thong-duoc-test.md`; các mục liên quan của `pipeline-performance-k6.md` (mục 1, 2.4, 4 bước 1–2, 5.1, 9, 11), `rules-performance-k6.md` (PF-01 → PF-15), `rules-core.md` C-16, C-49, `pipeline-principles-core.md` mục 4.2, `kickoff-checklist-core.md` CK-KICKOFF-14 → 17.
- Máy kiểm tài liệu: `npm run check:docs` cho 0 lỗi, 1 cảnh báo (ở `reviews/review-intake.md`, không thuộc kế hoạch).
- Đọc code mẫu để kiểm cách kết luận mà kế hoạch dựa vào: `scripts/build-slo.mjs` (`runProblem`, `sloRows`), `k6/lib/config.js` (`CANARY_THRESHOLDS`, `LOAD_TOLERANCE`, ngưỡng an toàn `load-delivery`), `scripts/lib/run-record.mjs` (`CONTROL_OK`).
- Không gửi request tới hệ thống, không dùng mạng, không chạy Docker hay k6.

## Checklist

| Mã | Kết quả | Bằng chứng |
|---|---|---|
| CK-PLAN-01 | Không đạt (một phần) | Mục tiêu (mục 1), phạm vi trong / ngoài (mục 4), mã feature và người duyệt (mục 2) có; phần ngoài phạm vi thiếu lý do từng mục (B-03) |
| CK-PLAN-02 | Không đạt | Mục 3 không chấm K × A theo thang của khung, dòng 1 lệch `spec-review.md` mục 5; thiếu bảng chiến lược theo tính năng (D-01) |
| CK-PLAN-03 | Không đạt (một phần) | Tiêu chí bắt đầu, kết thúc 2 nhóm, tạm dừng, chạy lại có (mục 7); trần tải, ngân sách phút máy có số (mục 6.1); nhưng một tiêu chí kết thúc có thể không bao giờ đạt với luật của `build-slo` (A-02), thiếu smoke đạt ở tiêu chí bắt đầu (B-04) |
| CK-PLAN-04 | Không đạt | Severity có khung theo PF-11; priority suy 1–1 từ severity, không có bảng và ví dụ (D-02); cột "Người quyết" ở mục 10 ghi chủ đồ án trong khi đợt này ủy quyền cho orchestrator (C-01) |
| CK-KICKOFF-14 | Đạt | Mục 1–12 đều có nội dung; các dòng con bị bỏ ghi ở B-02 |
| CK-KICKOFF-15 | Đạt (Khuyến nghị) | Phụ lục có bảng quyết định và người chốt; không có bảng việc cần làm, không có hạn (B-02) |
| CK-KICKOFF-17 | Đang thực hiện | File review này; trạng thái kế hoạch "chờ duyệt" đúng thời điểm; cần ghi "đã duyệt" và ngày trước bước 2 |

## A. Phát hiện mới (đã kiểm chứng trên code mẫu)

| # | Vấn đề | Bằng chứng | Mức | Đề xuất |
|---|---|---|---|---|
| A-01 | NFR-4 (p95 < 10 s "khi quá tải", Q8) gần như không thể hỏng hợp lệ ở stress, spike: lần chạy nào hệ thống quá tải đều bị loại khỏi bảng SLO, nên NFR-4 có thể ra "đạt" chỉ từ ba lần average-load, đúng loại false negative mà ca đối chứng muốn chặn. Kế hoạch không có luật xử lý các kết cục này như câu trả lời cho RQ-2, RQ-3 | `k6/lib/config.js` `loadRun`: ngưỡng an toàn `dropped_iterations` ≤ 1 % iteration kế hoạch; `CANARY_THRESHOLDS`: canary `/api/quotes` p95 < 1 000 ms, lỗi < 10 %, `abortOnFail`; `scripts/build-slo.mjs` `runProblem`: `canary-abort`, `load-not-delivered`, bỏ > 1 % iteration "never score". `workload-model.md` mục 4: `maxVUs` 300 (stress, 50 iteration/s) chỉ giữ nhịp khi iteration ≤ 6 s, 500 (spike, 100 iteration/s) khi ≤ 5 s; vùng p95 6–10 s không bao giờ đo được hợp lệ. Kế hoạch mục 5 "Kết luận", mục 7 không nói gì về hai kết cục này | Lớn | Thêm vào mục 5 (Kết luận) và mục 7: lần stress, spike bị `canary-abort` hay bỏ iteration là kết quả quan sát của RQ-2, RQ-3 ("hệ thống không giữ được nhịp X iteration/s"), ghi ở `triage.md` và báo cáo, không phải `env-issue`; nói rõ NFR-4 ở `slo.md` chỉ phản ánh lần chạy hợp lệ, báo cáo tách cột theo loại test (Q5 ý i). Cân nhắc ở HITL #2: `maxVUs` của stress, spike đủ cho iteration 10–12 s, hoặc ghi giới hạn này thành giả định của NFR-4 |
| A-02 | Tiêu chí kết thúc nhóm 1 "Mỗi NFR đã duyệt có kết luận đạt hay không đạt" có thể không bao giờ đạt: `build-slo` trả "chưa kết luận" khi có 1–2 lần hỏng, bất kể bao nhiêu lần đạt. Theo kế hoạch, stress hỏng 1 lần rồi chạy thêm 2 lần đều đạt thì NFR-2, 3, 4 kẹt "chưa kết luận" mãi; kế hoạch không có luật cho trường hợp này | `scripts/build-slo.mjs` `sloRows`: `fails >= 3` → không đạt; `fails > 0` → chưa kết luận; kế hoạch mục 3 dòng 3 "vượt ngưỡng thì lặp tới 3 lần", mục 5.2, mục 7 nhóm 1 ý 2; `pipeline-performance-k6.md` mục 11 (không còn "chưa kết luận") | Lớn | Thêm luật ở mục 5.2 hoặc mục 7: sau tối đa N lần lặp (ghi số) mà vẫn 1–2 lần hỏng thì làm gì (chạy thêm tới đủ 3 lần hỏng hay 3 lần đạt liên tiếp; hay ghi "chưa kết luận" là trạng thái được chấp nhận kèm quyết định của người duyệt ở HITL #3, như tiêu chí kết thúc theo ngân sách ở khung mục 7); tính lần lặp này vào ngân sách phút máy |

## B. Thiếu sót

| # | Vấn đề | Bằng chứng | Mức | Đề xuất |
|---|---|---|---|---|
| B-01 | Thiếu mục `## Ghi chú` với "Thời điểm viết"; bảng "Lịch sử thay đổi" thiếu cột Phiên bản, Lý do | Khung "Cách dùng" ý 4, khối "Khung" mục "Ghi chú", "Lịch sử thay đổi"; `doc-standard-core.md` dòng `ke-hoach-kiem-thu.md`; kế hoạch dòng 155–159 | Nhỏ | Thêm `## Ghi chú` trước "Phụ lục": "Thời điểm viết: trước khi test"; phân biệt kế hoạch với tổng quan dự án; thêm hai cột cho bảng lịch sử |
| B-02 | Nhiều dòng của khung bị bỏ mà không ghi "Không áp dụng" kèm lý do (khung "Cách dùng" ý 2) | Mục 1: thiếu đoạn "Bối cảnh" (có PO / dev thật không, ai viết requirement, ai trả lời câu hỏi); mục 2: thiếu cột endpoint, trạng thái và mục 2.1; mục 4: thiếu "Trình duyệt / nền tảng", "Theo từng feature"; mục 5: thiếu "Kỹ thuật thiết kế", "Bug đã biết", "Tái hiện độc lập", "Chiến lược hồi quy theo CI", "Lịch chạy" (thứ tự loại test có ở dòng "Loại test"); mục 6.1: thiếu "Công cụ tự gửi dữ liệu ra ngoài" (C-42, PF-14); mục 7: thiếu tạm dừng khi chạm hạn mức token AI; mục 10: thiếu khối "Quy tắc giao tiếp"; mục 12: câu hỏi mở không có cột "Ai trả lời", "Hạn"; phụ lục: không có bảng việc cần làm | Nhỏ | Điền từng dòng; ví dụ mục 5 "Kỹ thuật thiết kế": mô hình tải theo định luật Little, ca đối chứng; "Bug đã biết": không áp dụng, chưa có bug; "Tái hiện độc lập": ≥ 3 lần cùng dấu vân tay (PF-04); "Hồi quy theo CI": CI không tạo tải (PF-13); mục 6.1: không dùng đầu ra đám mây của k6, `handleSummary` tự viết (PF-14) |
| B-03 | Phần ngoài phạm vi không ghi lý do từng mục; thiếu mục "đăng ký, đăng nhập ngoài `setup()`" mà `intake.md` có | Kế hoạch dòng 42 chỉ liệt kê; `spec-review.md` mục 4 chỉ có lý do cho breakpoint, "chấm sao, hành trình đầy đủ" ghi "chưa phủ" không lý do; `intake.md` mục 5 dòng "Ngoài" thứ 2 | Nhỏ | Mỗi mục ngoài phạm vi một lý do (breakpoint: yêu cầu không hỏi năng lực tối đa, PF-02; chấm sao, hành trình đầy đủ: lời yêu cầu chỉ nêu luồng gợi ý; trình duyệt: topic chỉ phía máy chủ; bản demo: bên thứ ba, PF-02; tối ưu mã: ngoài vai QA) |
| B-04 | Tiêu chí bắt đầu, kết thúc bỏ sót dòng của định nghĩa xong ở pipeline: smoke đạt trước mọi loại khác; máy kiểm tài liệu 0 lỗi; dấu vân tay khớp giữa các lần được so; mọi bug lặp lại ≥ 3 lần; NFR ngoài phạm vi để `approved` khác `yes` kèm lý do | `pipeline-performance-k6.md` mục 11 nhóm 1; khung "Hướng dẫn điền" mục 7 (chất lượng ban đầu đạt, vd smoke pass); kế hoạch dòng 84–94 | Nhỏ | Thêm "smoke chính thức đạt" vào tiêu chí bắt đầu của lần chạy lớn hơn smoke; chép đủ các dòng nhóm 1 của mục 11 hoặc ghi rõ "theo `pipeline-performance-k6.md` mục 11, đủ mọi dòng" |
| B-05 | Mục 5.2 ghi "Kết quả không tất định: có" nhưng không ghi đơn vị đếm, cách báo khoảng tin cậy theo C-49, hay lý do không áp C-49 | `rules-core.md` C-49; khung mục 5.2 "nếu có: đơn vị đếm, N mỗi nhóm, cách tính khoảng tin cậy"; kế hoạch dòng 65–67 | Nhỏ | Ghi đơn vị (lần chạy chính thức hợp lệ), N = 3 viết trước lần đo; nói rõ topic thay khoảng tin cậy bằng min / trung vị / max theo PF-04 (quy tắc topic thắng core) |
| B-06 | Không có ước lượng phút máy theo từng kịch bản, kể cả lần lặp khi vượt ngưỡng; bảng rủi ro dự án thiếu rủi ro vượt ngân sách và rủi ro trần 100 iteration/s (đỉnh spike đúng bằng trần, là số ngoại suy có thể sát trần CPU) | Kế hoạch mục 6.1 "ngân sách 75–130 phút máy", mục 11; soak lặp thêm 2 lần đã tốn 60 phút; `intake.md` mục 6 dòng cuối (100 iteration/s là ước tính ngoại suy); `workload-model.md` mục 4 (đỉnh spike 100) | Nhỏ | Thêm hai dòng vào mục 11: vượt ngân sách khi phải lặp (cách xử lý: dừng và hỏi theo Q5 ý f, ưu tiên lặp loại nào); spike chạm trần CPU (cách xử lý: pre-flight ghi CPU của `qp-app`, nhãn `generator-saturated` hay quan sát). Bảng phút máy chi tiết để ở HITL #2 nhưng kế hoạch nói rõ điều đó |

## C. Không nhất quán giữa các file

| # | Vấn đề | Bằng chứng | Mức | Đề xuất |
|---|---|---|---|---|
| C-01 | Ai quyết thực tế không khớp: bảng HITL mục 10 ghi "Người quyết: chủ đồ án" ở mọi cổng, trong khi đợt này orchestrator (tác giả kế hoạch, R trong RACI) quyết theo ủy quyền, kể cả duyệt chính kế hoạch này ở Q11. Biện pháp ở mục 11 dòng 3 "người duyệt chốt trước khi chạy" không đúng cho đợt này: người xác nhận ngưỡng chỉ xem sau đợt chạy (hạn 2026-12-30) | Kế hoạch dòng 123–131, 113–120, 138, 141; `q-and-a.md` Q11, bảng "Cổng ủy quyền" (chỉ có dòng HITL #0), đoạn dưới bảng; `CLAUDE.md` nhãn "Người duyệt"; `pipeline-performance-k6.md` mục 5.1 (HITL #1: PO hay người duyệt requirement) | Lớn | Cột "Người quyết" ghi "orchestrator theo ủy quyền của chủ đồ án; chủ đồ án xác nhận trước 2026-12-30"; mục 11 dòng 3 sửa biện pháp: ngưỡng chốt và commit trước lần chạy chính thức đầu tiên (`run-k6 --official` đòi file đã commit, `git log` của `nfr.csv` là bằng chứng không nới sau khi thấy kết quả), chủ đồ án từ chối ở bước xác nhận thì kết luận dựa trên ngưỡng đó bị hủy; ghi rõ kế hoạch được duyệt dựa trên review độc lập này. Đầu ra HITL #1 thêm "trạng thái kế hoạch: đã duyệt, ngày" |
| C-02 | Mức rủi ro dòng 1 mục 3 "Cao" lệch phân tích ở `spec-review.md` mục 5 (Khả năng Thấp, Ảnh hưởng Cao): theo thang của khung, K 1 × A 3 = 3 là Trung bình | Kế hoạch dòng 32; `spec-review.md` dòng 56; khung mục 3 "Mức" | Lớn (đếm ở D-01) | Xem D-01 |
| C-03 | Số lần lặp khi vượt ngưỡng nói khác Q5 ý (i): kế hoạch "lặp tới 3 lần", "thêm tới 3 lần"; Q5 "chạy thêm tới ≥ 3 lần". Kế hoạch cũng không chép ý đã chốt "báo cáo tách cột theo loại test; câu hỏi tải căng, đột biến, chạy lâu được trả lời bằng quan sát của một lần chạy" | Kế hoạch dòng 34, 53, 66; `q-and-a.md` Q5 ý (i) cột "Trả lời" | Nhỏ | Viết một câu thống nhất: "tổng ≥ 3 lần cùng kịch bản"; thêm hai ý của câu trả lời Q5 (i) vào mục 5 "Kết luận" |

C-02 là bằng chứng của D-01, không đếm thành phát hiện riêng.

## D. Sai kỹ thuật / sai chuẩn

| # | Vấn đề | Bằng chứng | Mức | Đề xuất |
|---|---|---|---|---|
| D-01 | Phân tích rủi ro không theo khung: không có thang K (1–3) × A (1–3) và lý do từng ô, không có "Mức rủi ro quyết định gì", không có bảng "Chiến lược theo tính năng"; dòng 1 ghi Cao trái với `spec-review.md` (C-02) | Khung mục 3 (câu chung giữ nguyên văn); kế hoạch dòng 28–37; CK-PLAN-02 | Lớn | Chấm K, A từng rủi ro kèm lý do (ví dụ dòng 1: K 1 vì O-05 đo 41–110 ms, A 3 vì hành trình chính → 3 Trung bình, hoặc nâng K có lý do); ghi mức quyết định độ sâu (Cao: ca đối chứng + ×3 + bằng chứng hai phía; Trung bình: 1 lần, lặp khi vượt); thêm bảng chiến lược một dòng cho `quickpizza-recommendation` (loại test, kỹ thuật, dữ liệu, môi trường, tự động) |
| D-02 | Priority suy 1–1 từ severity, trái C-16 (Bắt buộc): High "vượt NFR chính ở tải mong đợi" ↔ P1 "hành trình chính ở tải mong đợi"; Medium "chỉ ở stress, spike" ↔ P2 "chỉ ở tải căng, đột biến". Không có bảng P1–P3 kèm ví dụ, "Yếu tố điều chỉnh", "Cách dùng" của khung | Kế hoạch dòng 59–60; `rules-core.md` C-16 ("không suy từ severity", LC-19); khung mục 5.1; CK-PLAN-04 | Lớn | Bảng priority theo câu hỏi "gấp sửa tới đâu" với trục khác severity (ví dụ: P1 chặn kết luận của RQ-1 hay ảnh hưởng mọi người dùng ở giờ cao điểm; P2 chỉ khi vượt trần nghiệp vụ đã giả định; P3 chỉ ở soak hay số phía máy chủ), mỗi dòng một ví dụ của đồ án; chép bảng severity của C-16 thay cột ví dụ bằng ví dụ hiệu năng (PF-11) |
| D-03 | Khung severity chưa phủ hai trường hợp sẽ gặp: vượt NFR ở soak (soak chạy ở tải mong đợi: High hay Medium?), và vượt NFR-4 (có phải "NFR chính"?) | Kế hoạch dòng 59; `nfr.csv` NFR-1 `load;soak`, NFR-4 `load;stress;spike;soak`; Q8 ("ngưỡng còn dùng được khi quá tải, không phải mục tiêu ở tải mong đợi") | Nhỏ | Ghi rõ NFR chính là NFR-1 → NFR-3 ở average-load; soak vượt là Medium (hay High) kèm lý do; NFR-4 ở stress, spike là Medium |

## E. Đề xuất quy trình

| # | Vấn đề | Bằng chứng | Mức | Đề xuất |
|---|---|---|---|---|
| E-01 | Lịch mục 8 đặt mọi mốc vào 2026-12-23 trong khi khung giờ cho phép tới 2026-12-30 và bước xác nhận ủy quyền sau đợt; không có mốc cho xác nhận của chủ đồ án | Kế hoạch dòng 102–109; `q-and-a.md` bảng "Cổng ủy quyền" cột "Hạn xác nhận" | Nhỏ | Thêm mốc "chủ đồ án xác nhận các cổng ủy quyền, hạn 2026-12-30"; ghi lịch là dự kiến, mốc lùi thì ghi ở "Lịch sử thay đổi" |
| E-02 | Nghi ngờ: ca đối chứng của NFR-4 (cần làm chậm `POST /api/pizza` trên 10 s) có thể tốn nhiều phút máy và VU; với `maxVUs` 60 ở nhịp 10 iteration/s, iteration 10 s cần khoảng 100 VU, sẽ bỏ iteration. Ca đối chứng không bị luật bỏ iteration loại (`runProblem` chỉ xét `control-red-on-target`), nhưng ngưỡng an toàn `load-delivery` có thể đỏ cùng lúc; chưa chạy thử nên chưa biết kết cục có ra đúng `control-red-on-target` | `scripts/build-slo.mjs` `runProblem`; `scripts/lib/run-record.mjs` `outcome`; `workload-model.md` mục 4; kế hoạch dòng 52 | Nghi ngờ | Kiểm ở bước 3: chạy nháp ca đối chứng NFR-4 (`--draft --control=NFR-4`) với độ trễ 11–12 s, xem kết cục và phút máy; đưa số phút vào ngân sách ở HITL #2 |

## Việc cần làm trước khi sang bước sau (xếp theo mức độ)

1. Lớn A-01: thêm luật xử lý lần stress, spike bị `canary-abort` hay bỏ iteration như câu trả lời của RQ-2, RQ-3; nói rõ giới hạn đo của NFR-4 với `maxVUs` hiện tại.
2. Lớn A-02: thêm luật khi NFR kẹt "chưa kết luận" sau số lần lặp tối đa (đi với tiêu chí kết thúc theo ngân sách).
3. Lớn C-01: cột "Người quyết" và biện pháp rủi ro mục 11 khớp với ủy quyền của đợt; đầu ra HITL #1 có trạng thái kế hoạch.
4. Lớn D-01: chấm rủi ro K × A theo khung, sửa mức dòng 1, thêm bảng chiến lược.
5. Lớn D-02: bảng priority riêng, không suy từ severity, có ví dụ.
6. Nhỏ B-01 → B-06, C-03, D-03, E-01: điền theo đề xuất từng dòng.
7. Nghi ngờ E-02: kiểm bằng lần chạy nháp ở bước 3.

Sau khi sửa: còn phát hiện Lớn ở lượt này nên cần qa-reviewer kiểm lại lượt 2 (`pipeline-principles-core.md` mục 4.2), chỉ soát phần thay đổi.

## Xử lý sau review

| # | Xử lý | Người sửa | Ghi chú |
|---|---|---|---|
| A-01, A-02 | Mục 5 "Kết luận": luật cho `canary-abort`, `load-not-delivered`, lặp tới 3 lần, "chưa kết luận"; Q15 | orchestrator | kế hoạch 1.1 |
| C-01 | Cột người quyết: orchestrator theo ủy quyền, chủ đồ án xác nhận; rủi ro ngưỡng: commit `nfr.csv` trước lần chạy chính thức, mã commit vào bảng Cổng ủy quyền, PM + QA đọc git log | orchestrator |  |
| D-01 | Mục 3: chấm K × A có lý do, bảng chiến lược theo tính năng | orchestrator |  |
| D-02, D-03 | Priority theo "gấp sửa tới đâu", tách khỏi severity; NFR chính NFR-1 → NFR-3 | orchestrator |  |
| B-01 → B-06, C-03, E-01 | Ghi chú thời điểm viết, kỹ thuật, ngoài phạm vi có lý do, smoke trong tiêu chí bắt đầu, N viết trước, hai rủi ro thêm, mốc xác nhận | orchestrator |  |
| E-02 | Ca đối chứng 11 s chạy nháp ở bước 3 trước HITL #2 chốt phút máy | orchestrator |  |

## Kiểm lại lượt 2

- **Ngày · Reviewer**: 2026-12-23 · qa-reviewer (agent con độc lập)
- **Phiên bản soát**: `90e5be4` cộng thay đổi chưa commit; kế hoạch bản 1.1
- **Phạm vi**: chỉ phần đã sửa của `docs/ke-hoach-kiem-thu.md` (mục 3, 5, 5.1, 5.2, 7, 8, 10, 11, Ghi chú, Lịch sử thay đổi) theo bảng "Xử lý sau review"; đối chiếu `qa-runs/quickpizza-recommendation/nfr.csv`, `q-and-a.md` Q11, Q14, Q15, bảng Cổng ủy quyền, `spec-review.md` mục 5, `scripts/build-slo.mjs` (`sloRows`, `runProblem`). Không gửi request, không chạy Docker.
- **Máy kiểm**: `npm run check:docs`: 0 lỗi, 1 cảnh báo (cũ, ở `reviews/review-intake.md`).
- **Kết luận**: Đạt. Năm phát hiện Lớn đã sửa và kiểm chứng; còn Nhỏ (N2-01 → N2-03) và Nghi ngờ E-02 (kiểm ở lần nháp bước 3, trước lần chạy chính thức).

### Phát hiện Lớn của lượt 1

| # | Kết quả | Bằng chứng |
|---|---|---|
| A-01 | Đã sửa | Mục 5 "Kết luận" ý 4: `canary-abort`, `load-not-delivered` ở stress, spike không chấm NFR, là câu trả lời "không giữ được nhịp X" cho RQ-2, RQ-3, ghi ở `triage.md` (Q15); mục 11 dòng "Spike chạm trần CPU". Giới hạn đo của NFR-4, NFR-6 gỡ bằng `maxVUs` 510, 1 020 (tính lại: 50 × 10,2; 100 × 10,2), khớp `workload-model.md` mục 4 |
| A-02 | Đã sửa | Mục 5 "Kết luận" ý 3 và mục 7 nhóm 1 ý 2: chạy thêm tới 3 lần, còn 1–2 lần hỏng thì giữ "chưa kết luận", không gọi là bug; NFR-4 → NFR-9 "chưa đủ bằng chứng" là ngoại lệ đã duyệt (Q15). Khớp nhãn của `build-slo.mjs` (`fails > 0` → "chưa kết luận"; đạt hết mà dưới 3 lần → "chưa đủ bằng chứng") |
| C-01 | Đã sửa | Mục 10 cột "Người quyết": orchestrator theo ủy quyền, chủ đồ án xác nhận; thêm dòng Pre-flight; mục 11 dòng "Ngưỡng do AI đề xuất": commit `nfr.csv` trước lần chạy chính thức đầu, mã commit ở bảng Cổng ủy quyền, PM + QA đọc `git log`; đầu trang ghi trạng thái "đã duyệt ngày 2026-12-23 ở HITL #1". Mã commit chưa có vì chưa commit: việc của orchestrator trước lần chạy chính thức đầu |
| D-01 (gồm C-02) | Đã sửa | Mục 3 có thang K, A (1–3), quy tắc mức, lý do từng dòng; R-1 K 1 × A 3 = 3 Trung bình khớp `spec-review.md` mục 5 (Thấp, Cao); R-2 → R-4 khớp mức của `spec-review.md`; có "Mức rủi ro quyết định gì" và bảng chiến lược theo tính năng |
| D-02 | Đã sửa | Mục 5.1 bảng priority P1 → P3 theo "gấp sửa tới đâu" (giờ cao điểm hằng ngày, sự kiện đã lên lịch, chưa có sự kiện), có ví dụ, ghi rõ không suy từ severity (C-16); severity xác định NFR chính NFR-1 → NFR-3 và xếp soak (NFR-8, NFR-9) vào High (D-03) |

### Nhỏ của lượt 1 (đối chiếu nhanh)

- B-02 → B-06, D-03, E-01 đã sửa: Ghi chú thời điểm viết, kỹ thuật thiết kế, ngoài phạm vi có lý do từng mục, smoke trong tiêu chí bắt đầu, N viết trước, rủi ro vượt ngân sách và spike chạm trần, mốc xác nhận trước 2026-12-30.
- B-01 sửa một phần: có `## Ghi chú`; bảng "Lịch sử thay đổi" vẫn thiếu cột Phiên bản (N2-03). C-03 sửa một phần (N2-02).

### Điểm mới sinh ra từ lượt sửa

| # | Vấn đề | Bằng chứng | Mức | Đề xuất |
|---|---|---|---|---|
| N2-01 | Mục 5 và mục 7 đòi mỗi NFR một ca đối chứng chính thức cùng hình tải; với 8 NFR chấm điểm theo 4 hình, ít nhất 8 lần đối chứng (làm chậm cho độ trễ, làm lỗi cho checks), gồm hình soak. Mục 6.1, 11 chưa ước lượng lại phút máy; ca đối chứng soak đủ 30 phút thì vượt 130 phút | `nfr.csv`; kế hoạch mục 5, 7; `build-slo.mjs` (một lần đối chứng tính cho mọi NFR đỏ trong lần đó) | Nhỏ | Ghi ở mục 5: ca đối chứng cùng hình nhưng rút ngắn, thời lượng chốt ở `scenarios.csv` và ước lượng phút máy ở HITL #2 |
| N2-02 | C-03 còn lệch: kế hoạch "chạy thêm tới 3 lần" (stress, spike), soak "dừng và hỏi", nhưng `q-and-a.md` Q5 ý (i) vẫn ghi "loại nào vượt ngưỡng (gồm soak) thì chạy thêm tới ≥ 3 lần"; kế hoạch theo Q15 là đúng, Q5 chưa trỏ sang Q15. Rủi ro RAM của `qp-k6` ở 1 020 VU (PM-7 ý 3) chưa có ở mục 11 | Kế hoạch mục 5, 11; `q-and-a.md` Q5, Q15; `workload-model.md` mục 4 | Nhỏ | Q5 ý (i) thêm "(cách chạy lại: xem Q15)"; mục 11 thêm dòng rủi ro RAM, đo ở lần nháp spike bước 3 |
| N2-03 | Bảng "Lịch sử thay đổi" thiếu cột Phiên bản (B-01 lượt 1); file review này có hai mục "## Xử lý sau review", mục đầu bảng rỗng | Kế hoạch cuối file; file này trước mục lượt 2 | Nhỏ | Thêm cột Phiên bản (1.0, 1.1); xoá mục rỗng |
