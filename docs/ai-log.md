# Nhật ký dùng AI (AI usage log)

Nhật ký dùng AI của đồ án: AI đã làm gì, sai ở đâu, người kiểm soát thế nào.

- **Công cụ**: Claude Code (orchestrator và agent theo bước trong một phiên; qa-reviewer, project-manager chạy là agent con độc lập); k6, QuickPizza, PostgreSQL trong Docker; không dùng MCP
- **Số mục**: 7 (#1 → #7)
- **Cách ghi**: mỗi mục một dòng ở "Tổng hợp"; mục quan trọng có thêm phần "Chi tiết"

## Tổng hợp
| # | Ngày | Việc | AI đóng góp | Sai sót / rủi ro phát hiện | Kiểm soát của người |
|---|---|---|---|---|---|
| 1 | 2026-12-23 | Mở đồ án từ qa-agent-kit `v0.2.0-dev+f6bfd6e`, topic performance-k6 | Tiếp nhận `[0a]`, copy kit bằng `kickoff-copy.mjs`, điền phiếu setup-env, dựng bước 0: lint, 50 test đơn vị, `check:k6`, `check:docs`, máy kiểm đích (host lạ, cổng khác bị chặn), smoke nháp thoát 0, kiểm âm làm chậm canary 2 s: k6 thoát 99, kết cục `canary-abort`, script thoát 1 | Review intake (agent con độc lập) có 2 phát hiện Lớn: tài liệu trỏ về kit riêng tư; đề xuất kết luận stress, spike, soak từ một lần chạy lệch PF-04. Đã sửa, lượt 2 đóng | Chủ đồ án ủy quyền HITL #0 → #3 và pre-flight cho orchestrator; PM + QA xác nhận sau đợt (bảng Cổng ủy quyền) |
| 2 | 2026-12-23 | Khám phá bằng request đơn lẻ ở bước 0 | 14 request trên ngân sách 50: sẵn sàng, đăng ký, đăng nhập, dạng header, `/metrics` | Lần đầu ghi số request bằng biến đếm trong shell con nên in sai "1"; đếm lại theo danh sách lệnh là 14. `GET /api/quotes` lúc khám phá chậm 2 s vì container còn biến làm chậm của lần kiểm âm (lần nháp dùng lại môi trường) | Mọi lần chạy chính thức dựng lại môi trường (`--official`), nên biến của lần nháp không sót sang |
| 3 | 2026-12-23 | Bước 1: số nghiệp vụ, NFR, mô hình tải, kế hoạch test | Đề xuất 180 000 lượt/ngày, 20 % giờ cao điểm, ngưỡng 1 s / 10 s theo mốc Nielsen, tỉ lệ lỗi 1 %, hệ số stress 5, spike 10; tính VU theo định luật Little | Bản đầu gộp mọi loại test vào một NFR nên `build-slo` trộn stress, spike, soak vào kết luận ở tải mong đợi (PM-1, Nghiêm trọng); `maxVUs` không đo được tới ngưỡng 10 s; baseline từ cơ sở dữ liệu gần rỗng chưa được hỏi; priority gắn 1:1 với severity (C-16) | Ba agent con độc lập (qa-reviewer bước 1, qa-reviewer kế hoạch, project-manager) phát hiện; NFR tách theo loại test, Q14, Q15 thêm; ngưỡng chốt trước lần chạy, commit trước lần chạy chính thức; PM + QA xác nhận sau đợt |
| 4 | 2026-12-23 | Bước 3, 4: script, lần nháp, 14 lần chạy chính thức, phân loại | Thêm tag `phase` và `scripts/host-snapshot.mjs`; 6 lần nháp (5 ca đối chứng đỏ đúng); chạy chính thức theo thứ tự smoke → đối chứng → baseline ×3 → stress → spike → soak; lặp spike 2 lần; phân tích hai phía cho spike | Spike ra `load-not-delivered` ở cả 3 lần nên NFR-6, NFR-7 không chấm được; không tăng `preAllocatedVUs` rồi chạy lại cho "hợp lệ" (đổi kịch bản sau khi thấy kết quả, PF-08); số request trên 1 s ở bản nháp triage ghi sai, sửa theo histogram trước commit | Quyết định HITL #3 theo Q15 (đã duyệt trước khi chạy); review executor, defects (agent con độc lập) |
| 5 | 2026-12-23 | Đóng đồ án: báo cáo, README, quét bí mật | Viết báo cáo hoàn tất, README, chạy CI cục bộ, Gitleaks chế độ `git` và `dir` bằng ảnh ghim digest | Gitleaks lần đầu báo 2 dòng `generic-api-key` ở test đơn vị của code mẫu (token demo công khai `default` của QuickPizza dùng làm dữ liệu test); ghi `.gitleaksignore` theo dấu vân tay kèm lý do, quét lại `git` và `dir`: không còn phát hiện | Review cuối, review hoàn tất, PM cuối đợt (agent con độc lập) |
| 6 | 2026-12-23 | Review cuối, review báo cáo hoàn tất, review PM đóng đợt | qa-reviewer, project-manager (agent con độc lập) đọc lại 14 file kết quả bằng script riêng, đối chiếu báo cáo, README | Báo cáo và README viết spike thành "hệ thống không giữ được nhịp" trong khi `triage.md` ghi hai nguyên nhân chưa tách được; báo cáo trỏ mục "Cần người duyệt quyết" không có; lệch số nhỏ (số dòng cổng, p95 canary) | Sửa câu chữ, thêm mục quyết định cho chủ đồ án; không đổi ngưỡng, `nfr.csv` hay kết quả; chủ đồ án xác nhận cổng trước 2026-12-30 |
| 7 | 2026-12-23 | Xác nhận cổng, quyết ngoại lệ Q15, Q17, duyệt báo cáo | project-manager và qa-reviewer (agent con, chủ đồ án giao) xem lại 5 cổng, đối chiếu `git log` của `nfr.csv`, `scenarios.csv`, số đo spike; áp đường ba lựa chọn cho NFR stress / spike chỉ có kết cục không chấm (kit bản sau f6bfd6e) ở mức tài liệu | Ghi "không đạt" cho NFR-6, NFR-7 là kết luận vượt bằng chứng (nguyên nhân bỏ iteration chưa tách được); đổi thành quan sát buộc sửa `nfr.csv`, `scenarios.csv` sau lần chạy chính thức và che khả năng NFR-7 hỏng (check ở đỉnh 0,979, 0,987) | Chọn chạy lại sau khi sửa cấu hình VU (Q17), hoãn sang báo cáo mục 9; không chạy tải mới, không sửa testware; quyết định do agent đưa ra theo giao việc của chủ đồ án, ghi rõ ở `q-and-a.md` |

## Chi tiết

### #1: Tài liệu tiếp nhận trỏ về kit
- **Chuyện xảy ra**: bản đầu của `intake.md` ghi nguồn là "kit f6bfd6e", "`AGENTS.md` của kit", "lần so registry của kit".
- **Phát hiện**: qa-reviewer, review intake D-01 (Lớn).
- **Xử lý**: nguồn trỏ `docs/qa-kit/…` của đồ án hay nêu thẳng lý do.
- **Bài học**: đồ án tự chứa đủ (CK-KICKOFF-10) áp cả cho nguồn trích ở bước `[0a]`, trước khi copy kit.
- **Phạm vi**: chung

### #3: Một NFR cho mọi loại test trộn kết luận
- **Chuyện xảy ra**: bản đầu của `nfr.csv` cho NFR-2 → NFR-4 `load_type` gồm nhiều hình; `build-slo` gộp mọi lần chạy hợp lệ theo NFR, nên một lần stress hỏng làm kết luận ở tải mong đợi thành "chưa kết luận", trái PF-04 (≥ 3 lần cùng kịch bản).
- **Phát hiện**: project-manager (PM-20261223-1) và qa-reviewer kế hoạch (A-02), đọc `build-slo.mjs`.
- **Xử lý**: mỗi loại test một nhóm dòng NFR (NFR-1 → NFR-9); ca đối chứng theo hình của từng nhóm.
- **Bài học**: khi kết luận theo NFR, `load_type` của mỗi dòng nên chỉ một hình tải chấm điểm; khung `nfr.csv` của kit cho ví dụ nhiều hình (`load;soak`) dễ dẫn tới gộp.
- **Phạm vi**: riêng topic

### #4: Spike không giữ được nhịp, không chỉnh kịch bản cho "hợp lệ"
- **Chuyện xảy ra**: ba lần spike bỏ 150–229 iteration (trần an toàn 99), kết cục `load-not-delivered`, nên NFR-6, NFR-7 không có lần chấm hợp lệ.
- **Phát hiện**: dòng tóm tắt của `run-k6.mjs`; `slo.md`.
- **Xử lý**: theo Q15 đã duyệt trước khi chạy, kết cục này là câu trả lời cho RQ-3; không tăng VU cấp trước, không loại lần chạy, không đổi ngưỡng; đưa đo lại với cấu hình mới vào "Cải tiến trong tương lai".
- **Bài học**: quyết định trước cách đọc kết cục không chấm (`canary-abort`, `load-not-delivered`) giúp không chỉnh kịch bản sau khi thấy kết quả.
- **Phạm vi**: riêng topic

### #7: Quyết định thay chủ đồ án cho NFR spike N/A
- **Chuyện xảy ra**: NFR-6, NFR-7 đã duyệt nhưng ba lần spike đều `load-not-delivered`, nên ở lại N/A; kit bản sau f6bfd6e cho ba đường (đổi thành quan sát, chạy lại sau khi sửa cấu hình VU, ghi "không đạt").
- **Phát hiện**: review cuối B1, review PM đóng đợt; kit thêm đường HITL #3 sau đồ án.
- **Xử lý**: chọn chạy lại (Q17), hoãn; `build-slo` của đồ án không có lệnh ghi quyết định "không đạt", không chép code kit vì không dùng tới.
- **Bài học**: khi kết cục không chấm do cấu hình VU của testware, đường đúng là sửa testware rồi chạy lại, không đổi oracle hay kết luận thay cho số đo.
- **Phạm vi**: riêng topic

## Ghi chú
- Mục đích: AI được dùng có kiểm soát. Mọi kết quả AI đều được kiểm chứng trước khi chấp nhận.
