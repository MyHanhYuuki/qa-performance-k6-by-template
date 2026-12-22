# Review: defects, quickpizza-recommendation

Biên bản review bước 6 (bug report) và bước 7 (bảng SLO) của feature quickpizza-recommendation, sau HITL #3.

- **Ngày · Reviewer**: 2026-12-23 · qa-reviewer (agent con độc lập, ngữ cảnh tách khỏi orchestrator)
- **Phiên bản soát**: `f08194f`
- **Kết luận**: Đạt
- **Số phát hiện**: Nghiêm trọng 0, Lớn 0, Nhỏ 3, Nghi ngờ 1
- **Phạm vi · Nguồn đối chiếu**: `defects.md`, `slo.md`; đối chiếu `triage.md`, `nfr.csv`, `scenarios.csv`, `workload-model.md`, `q-and-a.md` (Q5, Q15, Cổng ủy quyền), `run-results/*.json`, kế hoạch test mục 5, 5.1, PF-06, PF-08, PF-11

Lý do kết luận: quyết định "không có bug" đúng theo PF-04, PF-11 và vẫn đúng kể cả khi tính ba lần spike là hợp lệ; `slo.md` sinh lại không đổi, kết luận từng NFR khớp luật của `build-slo` và số đo thô; không ngưỡng nào bị nới. Còn 3 phát hiện Nhỏ về câu chữ, bằng chứng của O-07 và 1 Nghi ngờ (có cách kiểm, không đổi quyết định bug, không đụng oracle) về nguyên nhân `load-not-delivered` của spike.

## Phạm vi và cách kiểm

- Máy kiểm: `npm run check:docs` 0 lỗi, 1 cảnh báo cũ ở `review-intake.md`; `npm run check:k6` 0 lỗi, 0 cảnh báo.
- Sinh lại bảng SLO: `npm run slo -- quickpizza-recommendation` ra "đạt 3, không đạt 0, chưa kết luận 0, chưa đủ bằng chứng 4, N/A 2"; `git status --porcelain` sau đó không có file đã theo dõi nào đổi (chỉ có `docs/test-completion-report-20261223.md` chưa theo dõi, đầu ra của bước 9, không thuộc lượt soát này).
- Đọc 14 file `run-results/run-*.json` bằng node: `role`, `control_nfr`, kịch bản, `commit`, `dirty`, `code_hash`, `outcome`, `planned`, `actual`, từng threshold (`nfr`, `expr`, `value`, `ok`), `checks{journey:pizza}`, `http_req_failed`, `server`.
- Lịch sử ngưỡng: `git log -p -- qa-runs/quickpizza-recommendation/nfr.csv`; `git diff 0031c78 HEAD` của `nfr.csv`, `scenarios.csv`, `k6/lib/config.js`; `git diff 0031c78 05dd267 -- k6/`; `git diff 05dd267 f08194f -- q-and-a.md`.
- Không chạy Docker, k6 hay request mạng nào.

## Checklist

| Mã | Kết quả | Bằng chứng |
|---|---|---|
| CK-PF-11 | Đạt | `nfr.csv` chỉ có một commit `0031c78` (2026-12-23 03:14 +0700, NFR-1 → NFR-9 `approved` = yes); không đổi ở `05dd267` (03:23) hay `f08194f` (04:38). Lần chạy chính thức đầu `run-20261222T202337Z` bắt đầu 20:23:37Z (03:23:37 +0700), sau `05dd267`. Cả 14 lần ghi `commit` = `05dd267`, `dirty` = false, `code_hash` `bb7ae7e3fa61811d`. `expr` của threshold trong JSON khớp `nfr.csv` (`p(95)<1000`, `rate<0.01`, `rate>0.99`, `p(95)<10000`). `scenarios.csv`, `k6/lib/config.js` không đổi từ `0031c78`; diff `k6/` ở `05dd267` chỉ thêm tag `phase`, không thêm threshold. Diff `q-and-a.md` ở `f08194f` chỉ thêm dòng HITL #3 và dòng lịch sử, không đổi ngưỡng |
| CK-PF-12 | Đạt (phần của bước 7) | `slo.md` ghi từng NFR với kịch bản, baseline, đối chứng, lần chính thức khác, kết luận; không có câu "thoát 0 là đạt". NFR-6, NFR-7 ghi N/A vì 0 lần hợp lệ chấm (ba lần SCN-09 `load-not-delivered`), không tính vào số đạt. Bảng tương đương môi trường thuộc báo cáo hoàn tất (bước 9), soát ở lượt đó |
| CK-PF-13 | Không áp (0 bug), kiểm ngược đạt | Tự đếm số lần vượt trên lần không phải đối chứng: NFR-1 → NFR-5, NFR-8, NFR-9: 0; NFR-6: 0 / 3 (p95 1 988 / 2 836 / 2 609 ms < 10 000); NFR-7: 2 / 3 (0,9793, 0,9869; lần 1 0,9982), cả ba lần không hợp lệ. Không NFR nào có ≥ 3 lần vượt nên không bug nào bị bỏ sót, không bug nào báo sai. Khung severity / priority có sẵn ở kế hoạch test mục 5.1 nếu sau này có bug |
| CK-PF-16 | Đạt | Bảng phủ ở `spec-review.md` mục 4, ô "chưa phủ" dẫn tới mục "Cải tiến trong tương lai" của báo cáo hoàn tất |
| CK-PF-08 (đối chiếu số) | Đạt | Baseline tự tính: p95 109,1017 / 109,2162 / 109,3355 ms, `slo.md` ghi 109.102 / 109.216 / 109.335 (min / trung vị / max); lần không tính có nhãn và lý do ở bảng "Lần chạy" |
| CK-DEF-01, 02, 04, 05, 06 | Không áp | Không có bug report; xét theo tinh thần cho quan sát O-07 ở B-01, B-02 |
| CK-DEF-03 | Đạt | Không bug nên không chấm severity; quyết định HITL #3 ghi ngày, người quyết theo ủy quyền (`triage.md` mục 3, `q-and-a.md` bảng Cổng ủy quyền) |
| CK-DEF-07 | Không áp | Topic hiệu năng dùng `slo.md` thay RTM; đã soát ở CK-PF-12 |
| Thẻ bước 7 | Đạt | Không NFR nào "đạt" khi không có lần chạy hợp lệ: NFR-1 → NFR-3 đạt từ 3 baseline hợp lệ, mỗi NFR có 1 / 2 ca đối chứng đỏ đúng threshold (SCN-03 đỏ NFR-1; SCN-04 đỏ NFR-2 0,2159 và NFR-3 0,8605); NFR-4, 5, 8, 9 có 1 lần hợp lệ đạt và đối chứng đỏ nên "chưa đủ bằng chứng" (luật `build-slo`: dưới 3 lần) |
| Q15, lệch đã duyệt | Đạt | NFR-4, 5, 8, 9 "chưa đủ bằng chứng" và NFR-6, 7 N/A khớp Q15 ("chưa đủ bằng chứng" khi không vượt; `load-not-delivered` không chấm NFR) và kế hoạch test mục 5; được công bố ở `triage.md` mục 2.3, quyết định HITL #3 và dòng HITL #3 của `q-and-a.md` |

## A. Phát hiện mới

| # | Vấn đề | Bằng chứng | Mức | Đề xuất |
|---|---|---|---|---|
| A-01 | Số iteration bị bỏ ở ba lần spike gần bằng số VU k6 phải khởi tạo giữa lần chạy, nên kết cục `load-not-delivered` (và câu "hệ thống không giữ được nhịp 100" của O-07, RQ-3) có thể một phần do cấu hình cấp VU của lần chạy, không chỉ do hệ thống | JSON SCN-09: `preAllocatedVUs` 120, `actual.vus_max` 267 / 337 / 329 (thêm khoảng 147 / 217 / 209 VU giữa lần chạy, số này có thể gồm 1 VU canary), `main_dropped_iterations` 150 / 229 / 218. `workload-model.md` mục 4 đặt cấp trước bằng L ở ngưỡng NFR-1 (W 1,2 s) trong khi W đo ở đỉnh lớn hơn nhiều (p95 `iteration_duration` 3,7 s ở lần 2). Phía hệ thống chậm đi là có thật (trung bình `/api/pizza` 623 / 1 050 / 891 ms, CPU `qp-db` ở trần), nên đây là nghi ngờ về tỉ lệ đóng góp, chưa kiểm chứng | Nghi ngờ | Cách kiểm: một lần nháp SCN-09 với `preAllocatedVUs` khoảng 400 (4,5 phút, còn khoảng 50 phút ngân sách) xem số bỏ còn quá 99 không; hoặc đọc `dropped_iterations` theo giây so với `vus` (PF-09). Không đổi quyết định bug (xem B-01); nếu đúng thì sửa câu trả lời RQ-3 ở O-07 và báo cáo hoàn tất thành "hệ thống chậm đi tới p95 2–3 s ở đỉnh, k6 bỏ 1,5–2,3 % iteration khi cấp thêm VU" |

## B. Thiếu sót

| # | Vấn đề | Bằng chứng | Mức | Đề xuất |
|---|---|---|---|---|
| B-01 | Cột "Vì sao không là bug" của O-07 chỉ dựa vào việc ba lần spike không hợp lệ; nếu A-01 đúng và lần chạy được tính, lý do này mất mà người đọc không biết quyết định có còn đứng không | `defects.md` dòng 17. Tự tính: nếu tính cả ba lần, NFR-7 hỏng 2 / 3 thì `build-slo` ra "chưa kết luận", NFR-6 đạt 3 / 3; vẫn dưới ngưỡng ≥ 3 lần vượt của PF-11 | Nhỏ | Thêm câu: "Kể cả tính ba lần là hợp lệ: NFR-7 hỏng 2 / 3 (chưa kết luận), NFR-6 đạt 3 / 3; không đủ ≥ 3 lần vượt (PF-11)" |
| B-02 | Ý "lỗi `context canceled` ở máy chủ" của O-07 chỉ có nguồn là log ứng dụng không được lưu trong repo (`triage.md` mục 2.3: 854 dòng `ERROR` ở lần 3); người đọc không mở được bằng chứng | Không file đã commit nào ngoài `triage.md`, `defects.md`, README chứa `context canceled`; số đo phía k6 đã commit có sẵn: `http_req_failed` cả lần chạy 0,0012 / 0,0129 / 0,0079 (36 / 376 / 232 request lỗi) | Nhỏ | Ghi kèm số `http_req_failed` từ JSON làm bằng chứng đã commit, và ghi rõ log ứng dụng không lưu (hoặc lưu đoạn trích đã lọc bí mật cạnh `run-results/`) |

## C. Không nhất quán giữa các file

| # | Vấn đề | Bằng chứng | Mức | Đề xuất |
|---|---|---|---|---|
| C-01 | Quyết định HITL #3 viết ba lần spike "không phải lỗi môi trường hay testware", nhưng cải tiến của chính O-07 là "cấp trước đủ VU", tức thừa nhận cấu hình VU có thể góp phần | `triage.md` mục 3, ý "Spike" và ý "Quan sát O-07" | Nhỏ | Sửa câu thành "không loại bằng `--exclude`: không có lỗi môi trường hay script; cấu hình cấp trước 120 VU có thể góp phần vào số bị bỏ (A-01), ghi ở cải tiến" |

## D. Sai kỹ thuật / sai chuẩn

Không có. `defects.md` mở đầu đúng chuẩn (1 câu, 3 nhãn), số `BUG-xx` trống tiếp theo có ghi; `slo.md` sinh bằng script, không sửa tay.

## E. Đề xuất quy trình

| # | Vấn đề | Bằng chứng | Mức | Đề xuất |
|---|---|---|---|---|
| E-01 | Luật cấp trước VU bằng L ở ngưỡng NFR-1 hợp với load, soak nhưng ở spike dễ sinh `load-not-delivered` khi hệ thống chậm vượt ngưỡng đó, làm NFR của spike không chấm được | A-01; `workload-model.md` mục 4 | Nhỏ | Đề xuất cho bài học topic: ở spike, đặt cấp trước theo W ở ngưỡng NFR của chính hình đó (NFR-6) hay đọc số bỏ theo số VU khởi tạo giữa lần chạy trước khi kết luận "không giữ được nhịp" |

## Việc cần làm trước khi sang bước sau (xếp theo mức độ)

1. A-01 (Nghi ngờ): quyết định có chạy lần nháp kiểm hay chỉ sửa câu chữ của RQ-3 cho khỏi khẳng định quá mức; ghi quyết định ở `triage.md`.
2. B-01, B-02 (Nhỏ): bổ sung lý do thứ hai và bằng chứng đã commit cho O-07 ở `defects.md`.
3. C-01 (Nhỏ): sửa câu "không phải lỗi testware" ở `triage.md` mục 3.
4. E-01 (Nhỏ): cân nhắc đưa vào bài học của đồ án.

## Xử lý sau review

| # | Xử lý | Người sửa | Ghi chú |
|---|---|---|---|
| A-01 | Triage 2.3 thêm giả thuyết (2): cấp VU giữa chừng (số bỏ ≈ số VU khởi tạo thêm); chưa tách được, kiểm ở đợt sau (báo cáo mục 9) | orchestrator |  |
| B-01, B-02 | O-07 trong `defects.md` thêm lý do thứ hai và `http_req_failed` từ JSON đã commit; log lỗi tóm tắt lưu ở `run-results/` | orchestrator |  |
| C-01 | Câu ở triage mục 3 đổi thành "không có bằng chứng tách được lỗi testware", khớp cải tiến cấp trước đủ VU | orchestrator |  |

## Orchestrator tự kiểm

- Chỉ còn Nhỏ, Nghi ngờ: đã sửa theo bảng "Xử lý sau review", đọc lại `triage.md` mục 2.3, 3 và `defects.md` sau khi sửa; `npm run check:docs` 0 lỗi; `npm run slo` không đổi `slo.md`.
