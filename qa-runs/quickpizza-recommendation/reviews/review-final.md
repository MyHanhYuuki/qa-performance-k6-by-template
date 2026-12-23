# Review: final, quickpizza-recommendation

Biên bản review cuối (bước 8) của feature quickpizza-recommendation theo họ CK-FINAL và CK-PF, trước cổng commit.

- **Ngày · Reviewer**: 2026-12-23 · qa-reviewer
- **Phiên bản soát**: 9b6cac9
- **Kết luận**: Cần sửa
- **Số phát hiện**: Nghiêm trọng 0, Lớn 1, Nhỏ 2, Nghi ngờ 0
- **Phạm vi · Nguồn đối chiếu**: toàn bộ `qa-runs/quickpizza-recommendation/`, `README.md`, `CLAUDE.md`, `docs/`, `k6/`, `scripts/`; `docs/qa-kit/pipeline-performance-k6.md` mục 4 (bước 7, 8, 9), 11; `docs/qa-kit/checklist-performance-k6.md`

Phát hiện Lớn duy nhất (B1, điều kiện xong "mọi NFR đã duyệt có kết luận") là lệch đã biết và đã duyệt trước ở Q15, chỉ đóng được bằng quyết định của chủ đồ án hay lần chạy mới; không sửa được bằng tài liệu. Bảng "Cổng ủy quyền" chưa có ngày xác nhận là trạng thái chờ đúng quy trình (PM và QA xem lại, chủ đồ án điền sau đợt), ghi ở mục "Chờ xác nhận", không tính là lỗi của lần chạy.

## Phạm vi và cách kiểm (đã chạy / mở / đo những gì)

- Máy kiểm ở `9b6cac9`: `npm test` 50/50 pass; `npm run lint` 20 file, 0 lỗi; `npm run check:k6` 0 lỗi, 0 cảnh báo; `npm run check:docs` 0 lỗi, 1 cảnh báo (câu chữ ở `reviews/review-intake.md:71`, biên bản lịch sử, không thuộc phạm vi sửa).
- `npm run slo -- quickpizza-recommendation` rồi `git status --short`: không thay đổi; `slo.md` dựng lại trùng bản commit (đạt 3, không đạt 0, chưa kết luận 0, chưa đủ bằng chứng 4, N/A 2).
- Tự đọc lại 14 file `run-results/run-<UTC>.json` bằng script riêng (không chép từ `triage.md`): kết cục, `main_iterations`, `main_dropped_iterations`, `vus_max`, p95 `journey:pizza` và theo `phase`, `checks{journey:pizza}`, p95 tải nền và canary, `code_hash`; đối chiếu với `slo.md`, `triage.md`, `defects.md`, báo cáo hoàn tất và `README.md`.
- Không chạy Docker hay lần chạy tải nào: đợt đã xong, container đã dọn; lệnh "Thử nhanh" của README chỉ đối chiếu với `docker-compose.yml`, `scripts/run-k6.mjs`.
- Quét riêng tư và bí mật: `git grep` và `git log --all -p` tìm đường dẫn máy, tên tài khoản cá nhân, email ngoài miền noreply và `example.com`, chuỗi dạng token (`eyJ…`, `ghp_…`, `sk-…`, `"token":"…"`), header `Authorization` trong log lần chạy: sạch; tác giả commit chỉ có địa chỉ noreply.

## Checklist (mục 5: mã CK, Đạt / Không đạt + bằng chứng)

| Mã | Kết quả | Bằng chứng |
|---|---|---|
| CK-FINAL-01 | Không đạt một dòng (B1); còn lại Đạt hay chờ xác nhận | bảng "Điều kiện xong nhóm 1" dưới đây; nhóm 2 không áp dụng (hệ thống mẫu, không phát hành) |
| CK-FINAL-02 | Đạt sau sửa C1, C2 | họ `test-cases.csv`, `rtm.md` không có ở topic hiệu năng; thay bằng `nfr.csv` 9 NFR, `scenarios.csv` 10 kịch bản, `slo.md` 14 lần, `triage.md` 14 dòng, `defects.md` 0 bug: số khớp ở README, báo cáo; lệch nhỏ ở C1, C2 |
| CK-FINAL-03 | Đạt | link tương đối do `check:docs` kiểm; quét riêng tư, bí mật sạch (mục trên) |
| CK-FINAL-04 | Đạt | testware dùng lại: `k6/journeys/pizza.js` (tag `phase`), ca đối chứng theo hình ở `scenarios.csv`, `scripts/host-snapshot.mjs`, baseline ×3 làm mốc so |
| CK-FINAL-05 | Đạt | README, kế hoạch, báo cáo nêu hai dòng bản công khai và môi trường chạy test; thân bài là trạng thái hiện tại, diễn biến ở "Lịch sử thay đổi" |
| CK-FINAL-06 | Chờ xác nhận | 5 dòng của bảng "Cổng ủy quyền" (`q-and-a.md`) có người được ủy quyền, phạm vi, ngày ủy quyền, hạn 2026-12-30; cột ngày xác nhận trống đúng quy trình |
| CK-PF-07 | Đạt | 14/14 lần có digest, giới hạn container, `db_start`, iteration thật / kế hoạch, `dropped_iterations`, mẫu `docker stats`; tóm tắt không chứa token |
| CK-PF-08 | Đạt | NFR-1 → NFR-3 từ 3 baseline hợp lệ (min / trung vị / max 109,1 / 109,2 / 109,3 ms); 3 spike không tính có kết cục `load-not-delivered` và số bỏ ở `slo.md` |
| CK-PF-09 | Đạt | CPU, RAM `qp-k6` mỗi lần (`triage.md` mục 2); thời điểm bỏ iteration đọc theo `phase` (mục 2.3); hai giả thuyết điểm nghẽn có bằng chứng hai phía, ghi là chưa tách được |
| CK-PF-11 | Đạt | `nfr.csv` không đổi từ `0031c78`; không threshold nào nới |
| CK-PF-12, CK-PF-16 | Đạt | báo cáo theo từng NFR, N/A cho NFR-6, NFR-7; bảng tương đương môi trường và bảng phủ endpoint × loại test có mặt |
| CK-PF-13, CK-PF-14 | Đạt | không có bug; môi trường dựng lại kèm volume trước mỗi lần chính thức (`db_start` giống nhau ở 14 lần) |

### Điều kiện xong nhóm 1 (`pipeline-performance-k6.md` mục 11), từng dòng

| Dòng | Kết quả | Bằng chứng |
|---|---|---|
| Đủ tài liệu mục 4; review mọi bước; máy kiểm tài liệu, `check:k6` 0 lỗi | Đạt | `reviews/` có intake, test-design, test-impl, script-gen, executor, defects, final; `reviews/review-test-plan.md`, `reviews/review-completion-20261223.md`, `reviews/pm/`; máy kiểm ở mục trên |
| Mô hình tải, `nfr.csv`, kịch bản, pre-flight đã duyệt; smoke đạt trước mọi loại khác | Đạt | `Chốt HITL #1`, `Chốt HITL #2`, `Duyệt pre-flight` đã điền; smoke `run-20261222T202337Z` là lần chính thức đầu, `thresholds-ok` |
| Mỗi NFR đã duyệt có ca đối chứng chính thức `control-red-on-target` | Đạt | `slo.md` dòng "NFR đã duyệt chưa có ca đối chứng đỏ": không có; 5 lần đối chứng thoát 99 |
| Mỗi kịch bản chạy ≥ 3 lần hay có lý do; dấu vân tay khớp | Đạt | SCN-02 ×3, SCN-09 ×3; SCN-08, SCN-10 một lần theo Q5 ý (i), Q15; `code_hash` `bb7ae7e3fa61811d` ở cả 14 lần |
| Mọi NFR đã duyệt có kết luận đạt hay không đạt | **Không đạt** (B1) | ngoại lệ Q15 ở kế hoạch mục 7, chưa qua chủ đồ án; `slo.md`: NFR-4, NFR-5, NFR-8, NFR-9 "chưa đủ bằng chứng", NFR-6, NFR-7 N/A; cả 9 dòng `approved` = yes |
| Kết quả không chứa token; môi trường về trạng thái thỏa thuận | Đạt | quét ở mục trên; container, volume, mạng của đồ án đã xoá (báo cáo, phụ lục) |
| Cổng ủy quyền đã có ngày xác nhận | Chờ xác nhận | CK-FINAL-06; việc của chủ đồ án trước 2026-12-30 |

## A. Phát hiện mới (đã kiểm chứng trên sản phẩm thật)

Không có.

## B. Thiếu sót

| # | Vấn đề | Bằng chứng | Mức | Đề xuất |
|---|---|---|---|---|
| B1 | Điều kiện xong "mọi NFR đã duyệt có kết luận đạt / không đạt" chưa đạt: 6/9 NFR (NFR-4 → NFR-9) không có kết luận, trong khi cả 9 dòng có `approved` = yes. Lệch đã được chấp nhận trước ở Q15 ("báo cáo ghi rõ đây là lệch khỏi định nghĩa xong do ngân sách"), kế hoạch mục 7 ghi thành "ngoại lệ đã duyệt" và báo cáo ghi đúng ("Không (lệch đã duyệt)"); nhưng định nghĩa xong của pipeline không có ngoại lệ, và ngoại lệ do chính orchestrator duyệt theo ủy quyền, nên feature chỉ tính là đóng khi chủ đồ án chấp nhận ngoại lệ này. Báo cáo trỏ quyết định tới mục "Cần người duyệt quyết" nhưng mục đó không có (`reviews/review-completion-20261223.md` B2) | `slo.md` bảng SLO; `nfr.csv`; `q-and-a.md` Q15; báo cáo mục 6 | Lớn | Đưa quyết định vào mục "Cần người duyệt quyết" của báo cáo; chủ đồ án chọn một trong hai: (a) chấp nhận ngoại lệ Q15 khi điền ngày xác nhận dòng HITL #1 của bảng "Cổng ủy quyền"; (b) chạy hạng mục "Lặp stress ×2, soak ×2" và spike có cấu hình mới (báo cáo mục 9). Không sửa `nfr.csv` hay kết quả |

## C. Không nhất quán giữa các file

| # | Vấn đề | Bằng chứng | Mức | Đề xuất |
|---|---|---|---|---|
| C1 | Báo cáo ghi bảng "Cổng ủy quyền" có 6 dòng; bảng có 5 dòng (HITL #0, #1, #2, Pre-flight, #3; "HITL #1 (bổ sung 1)" gộp vào dòng HITL #2) | `docs/test-completion-report-20261223.md:113`; `q-and-a.md` mục "Cổng ủy quyền" | Nhỏ | Sửa thành 5 dòng |
| C2 | Bảng phủ ghi canary ở spike "p95 ≤ 5 ms"; lần spike 1 đo 5,4 ms (lần 2, 3: 4,8, 4,6 ms) | `docs/test-completion-report-20261223.md:47`; `run-20261222T205159Z.json` `http_req_duration{scenario:canary}` | Nhỏ | Ghi "p95 ≤ 5,4 ms" |

## D. Sai kỹ thuật / sai chuẩn

Không có. Cách đọc kết cục `load-not-delivered` của báo cáo và README soát ở `reviews/review-completion-20261223.md` (B1 của review đó).

## E. Đề xuất quy trình

Không có.

## Chờ xác nhận (không tính là phát hiện)

- Bảng "Cổng ủy quyền" của `q-and-a.md`: 5 dòng chưa có ngày xác nhận của chủ đồ án; hạn 2026-12-30. PM và QA xem lại các quyết định (`reviews/pm/20261223-closing.md`, biên bản này), chủ đồ án điền ngày.

## Việc cần làm trước khi sang bước sau (xếp theo mức độ)

1. B1 (Lớn): việc của chủ đồ án, cùng lúc xác nhận bảng "Cổng ủy quyền".
2. C1, C2 (Nhỏ): orchestrator sửa báo cáo.

## Xử lý sau review

| # | Xử lý | Ở đâu |
|---|---|---|
| B1 | Không sửa được bằng tài liệu; đưa vào mục "Cần người duyệt quyết" của báo cáo (chấp nhận ngoại lệ Q15 hay giao lần chạy thêm); `nfr.csv`, kết quả không đổi | `docs/test-completion-report-20261223.md` mục "Cần người duyệt quyết" |
| C1 | Đã sửa: 5 dòng | báo cáo mục 6, bảng tiêu chí kết thúc |
| C2 | Đã sửa: p95 ≤ 5,4 ms | báo cáo mục 1, bảng phủ |
| Chờ xác nhận | Việc của chủ đồ án trước 2026-12-30 | `q-and-a.md` mục "Cổng ủy quyền" |
