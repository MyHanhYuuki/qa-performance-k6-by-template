# Review: completion, đợt 20261223

Biên bản review báo cáo hoàn tất `docs/test-completion-report-20261223.md` và `README.md` (bước 9) theo họ CK-CR và CK-PF-12, CK-PF-16.

- **Ngày · Reviewer**: 2026-12-23 · qa-reviewer
- **Phiên bản soát**: 9b6cac9
- **Kết luận**: Cần sửa
- **Số phát hiện**: Nghiêm trọng 0, Lớn 2, Nhỏ 2, Nghi ngờ 1
- **Phạm vi · Nguồn đối chiếu**: báo cáo hoàn tất, `README.md`; `slo.md`, `triage.md`, `defects.md`, `q-and-a.md` (Q5, Q14 → Q16), `run-results/run-<UTC>.json`; `docs/qa-kit/template-test-completion-report-core.md`

Báo cáo theo khung, số liệu khớp nguồn sinh bằng script, NFR chưa đủ bằng chứng và N/A được ghi thẳng. Hai phát hiện Lớn: câu tóm tắt về spike ở báo cáo và README nói hệ thống "không giữ được" đỉnh như một kết luận, trong khi bằng chứng ở `triage.md` mục 2.3 cho thấy hai nguyên nhân của việc k6 bỏ iteration chưa tách được; và báo cáo trỏ quyết định của chủ đồ án tới mục "Cần người duyệt quyết" không có trong file.

## Phạm vi và cách kiểm (đã chạy / mở / đo những gì)

- Đọc lại 14 file `run-<UTC>.json` bằng script riêng: p95 `journey:pizza` toàn lần và theo `phase`, `checks{journey:pizza}`, p95 tải nền và canary, `main_dropped_iterations`, `vus_max`, `executor_options`; đối chiếu từng số ở mục tóm tắt, mục 3, bảng phủ, README "Kết quả".
- Spike (3 lần SCN-09, `preAllocatedVUs` 120, `maxVUs` 1 020): bỏ 150 / 229 / 218 iteration; `vus_max` 267 / 337 / 329; p95 phần đỉnh 2 067 / 2 949 / 2 710 ms; check 0,998 / 0,979 / 0,987; p95 canary 5,4 / 4,8 / 4,6 ms.
- Đối chiếu bảng tiêu chí kết thúc với `pipeline-performance-k6.md` mục 11 và review cuối.
- Không chạy Docker (đợt đã xong); lệnh "Thử nhanh" đối chiếu với `docker-compose.yml` (dịch vụ `db`, `app`), `scripts/run-k6.mjs` (`--draft`, `--control`), `/ready` (`docs/he-thong-duoc-test.md`).

## Checklist (mục 5: mã CK, Đạt / Không đạt + bằng chứng)

| Mã | Kết quả | Bằng chứng |
|---|---|---|
| CK-CR-01 | Đạt sau sửa B2 | đủ 9 mục của khung; tiêu chí kết thúc từng dòng, sai lệch (mục 6), rủi ro còn lại, bài học |
| CK-CR-02 | Đạt sau sửa B1 | số từ `slo.md`, file kết quả; không tỉ lệ nào mẫu số 0; khuyến nghị, giới hạn và phần chưa kiểm ở đầu |
| CK-CR-03 | Không đạt (C1) | người lập orchestrator, người soát qa-reviewer; thiếu dòng người duyệt |
| CK-PF-12 | Đạt | kết quả theo từng NFR, N/A cho NFR-6, NFR-7, "chưa đủ bằng chứng" cho NFR-4, NFR-5, NFR-8, NFR-9 kèm lý do (Q5 ý i, Q15); bảng tương đương môi trường và giới hạn của kết luận đứng trước mục 1 |
| CK-PF-16 | Đạt sau sửa C2 | bảng phủ endpoint × loại test có, phần chưa phủ vào mục 9 |

Các điểm được giao soát riêng:

| Điểm | Kết quả |
|---|---|
| Câu chữ cho NFR "chưa đủ bằng chứng", N/A | Đạt: tóm tắt, mục 3, mục 6 và README dòng RQ-2 ghi "một lần, chưa đủ bằng chứng"; NFR-6, NFR-7 "N/A (không giữ được nhịp)"; bảng phủ có ô dễ đọc thành kết luận (C2) |
| Spike `load-not-delivered` | Không đạt (B1) |
| Mục 9 "Cải tiến trong tương lai" | Đạt: 6 hạng mục, mỗi dòng có mục đích, điều kiện trước, ước lượng; lặp stress, soak và spike cấu hình mới đứng đầu, đúng thứ tự rủi ro; mục 8 trỏ mục 9 |
| Giới hạn môi trường đặt trước | Đạt: dòng "Giới hạn của kết luận" ở tóm tắt, bảng tương đương môi trường ngay sau; rủi ro còn lại nêu k6 cùng máy, ngưỡng là giả định, kết quả gắn cấu hình CPU |
| README: sơ đồ | Đạt: hai sơ đồ Mermaid có chú giải hình khối, đúng agent, cổng, file; luồng HITL #3 vẽ theo nhánh "vượt ngưỡng ≥ 3 lần" (đợt này cổng vẫn ghi quyết định "không có bug", đã có ở `triage.md`) |
| README: "Vì sao kết quả không thể xanh giả" | Đạt: bốn lớp khớp `check-k6.mjs`, `run-k6.mjs`, `build-slo.mjs` (≥ 95 % iteration, bỏ ≤ 1 %, dấu vân tay, ≥ 3 lần, ca đối chứng) |
| README: bảng kiểm chứng | Đạt: mỗi lệnh có ngày, kết quả, cột "Không chứng minh"; khớp lần chạy máy kiểm của review cuối |
| README: lệnh thử | Đạt (đối chiếu, không chạy): tên dịch vụ, cờ `--draft`, `--control=NFR-1`, `/ready` đúng; có `docker compose down -v` dọn |

## A. Phát hiện mới (đã kiểm chứng trên sản phẩm thật)

Không có.

## B. Thiếu sót

| # | Vấn đề | Bằng chứng | Mức | Đề xuất |
|---|---|---|---|---|
| B1 | Kết cục `load-not-delivered` nghĩa là k6 không đưa đủ nhịp kế hoạch; báo cáo và README đọc nó thành kết luận một phía "hệ thống **không giữ được** đỉnh 100 gợi ý mỗi giây" và khuyến nghị "cần tăng CPU của cơ sở dữ liệu" như đã biết nguyên nhân. Bằng chứng hai phía ở `triage.md` mục 2.3 ủng hộ hệ thống chậm rõ ở đỉnh (CPU `qp-db` 99–106 %, trung bình phía máy chủ gấp 10–17 lần baseline, lỗi `context canceled`), nhưng cũng cho thấy số iteration bị bỏ (150 / 229 / 218) gần bằng số VU k6 phải khởi tạo giữa chừng (147 / 217 / 209, từ 120 cấp trước lên 267–337; `maxVUs` 1 020 chưa chạm); máy tạo tải không bão hoà. `triage.md` và `defects.md` O-07 ghi đúng "hai giả thuyết chưa tách được"; báo cáo và README không giữ câu này. Q15 chấp nhận trước rằng `load-not-delivered` là câu trả lời cho RQ-3, nhưng câu trả lời phải nêu cả phần chưa tách được | báo cáo dòng 15, 45, 86, 132; `README.md` dòng 7, 43; `triage.md` mục 2.3 ý giả thuyết (1), (2); `run-20261222T205159Z.json`, `run-20261222T212656Z.json`, `run-20261222T213113Z.json` (`actual.vus_max`, `main_dropped_iterations`) | Lớn | Viết lại: "k6 không đưa đủ nhịp đỉnh 100/giây ở cả ba lần (bỏ 1,5–2,3 %); ở đỉnh hệ thống chậm rõ (p95 2,1–2,9 s, cơ sở dữ liệu chạm trần 1 CPU); phần do hệ thống và phần do cấp VU giữa chừng chưa tách được (mục 9)"; khuyến nghị về CPU cơ sở dữ liệu ghi là giả thuyết cần kiểm bằng hạng mục spike của mục 9. Không đổi kết quả, ngưỡng hay kết cục |
| B2 | Mục 6 ghi "Chủ đồ án quyết ở mục 'Cần người duyệt quyết'" nhưng báo cáo không có mục đó; ba việc chủ đồ án phải quyết (chấp nhận ngoại lệ Q15 cho 6 NFR không kết luận, xác nhận 5 dòng "Cổng ủy quyền", duyệt báo cáo) nằm rải ở tóm tắt và mục 6, người duyệt không có một chỗ để quyết | báo cáo dòng 102; `grep` "Cần người duyệt quyết" chỉ thấy dòng 102 | Lớn | Thêm mục "Cần người duyệt quyết" (sau mục 8): mỗi việc một dòng, vì sao, đề xuất, hạn 2026-12-30 |

## C. Không nhất quán giữa các file

| # | Vấn đề | Bằng chứng | Mức | Đề xuất |
|---|---|---|---|---|
| C1 | Đầu báo cáo không có người duyệt và ngày duyệt (CK-CR-03) | báo cáo dòng 5 | Nhỏ | Thêm "Approved by (Người duyệt): chủ đồ án, chưa duyệt (hạn 2026-12-30)" |
| C2 | Bảng phủ ghi "NFR-4, NFR-5 một lần đạt", "NFR-8, NFR-9 một lần đạt": đọc lướt dễ hiểu là kết luận đạt, khác `slo.md` | báo cáo dòng 45 | Nhỏ | Thêm "(chưa đủ bằng chứng)" vào hai ô |

Hai lệch số nhỏ (6 dòng cổng, canary ≤ 5 ms) ghi ở `review-final.md` C1, C2, không đếm lại ở đây.

## D. Sai kỹ thuật / sai chuẩn

| # | Vấn đề | Bằng chứng | Mức | Đề xuất |
|---|---|---|---|---|
| D1 | Báo cáo ghi Gitleaks chế độ `git` quét "5 commit"; theo thứ tự công việc, lần quét chạy trước commit báo cáo `9b6cac9` (lịch sử lúc đó 4 commit), `.gitleaksignore` chỉ ghi commit `90e5be4`. Không kiểm lại được vì không chạy Docker | báo cáo dòng 111; `.gitleaksignore`; `git log` | Nghi ngờ | Bỏ số commit ở câu Gitleaks, ghi thêm lần quét chuỗi của review cuối trên cả 5 commit (sạch); lần quét Gitleaks sau commit kế tiếp ghi đúng số commit |

## E. Đề xuất quy trình

Không có.

## Việc cần làm trước khi sang bước sau (xếp theo mức độ)

1. B1 (Lớn): orchestrator sửa câu chữ ở báo cáo và README.
2. B2 (Lớn): orchestrator thêm mục "Cần người duyệt quyết".
3. C1, C2 (Nhỏ), D1 (Nghi ngờ): orchestrator sửa báo cáo.
4. Chủ đồ án duyệt báo cáo cùng lúc xác nhận bảng "Cổng ủy quyền".

## Xử lý sau review

| # | Xử lý | Ở đâu |
|---|---|---|
| B1 | Đã sửa: spike ghi là "k6 không đưa đủ nhịp", hệ thống chậm rõ ở đỉnh, nguyên nhân chưa tách được; khuyến nghị CPU cơ sở dữ liệu ghi là giả thuyết cần kiểm ở mục 9; kết quả, kết cục, ngưỡng không đổi | báo cáo: tóm tắt RQ-3, bảng phủ, O-07, mục 6, mục 8; `README.md` dòng tóm tắt, bảng "Kết quả" RQ-3 |
| B2 | Đã sửa: thêm mục "Cần người duyệt quyết" (ngoại lệ Q15, 5 dòng cổng, duyệt báo cáo; hạn 2026-12-30) | báo cáo, sau mục 9 |
| C1 | Đã sửa: dòng người duyệt "chủ đồ án, chưa duyệt" | báo cáo, đầu file |
| C2 | Đã sửa: thêm "(chưa đủ bằng chứng)" | báo cáo, bảng phủ |
| D1 | Đã sửa: bỏ số commit ở câu Gitleaks, thêm lần quét chuỗi của review cuối trên mọi commit | báo cáo, bảng tiêu chí kết thúc |
