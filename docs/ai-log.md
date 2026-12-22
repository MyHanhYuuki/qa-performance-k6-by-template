# Nhật ký dùng AI (AI usage log)

Nhật ký dùng AI của đồ án: AI đã làm gì, sai ở đâu, người kiểm soát thế nào.

- **Công cụ**: Claude Code (orchestrator và agent theo bước trong một phiên; qa-reviewer, project-manager chạy là agent con độc lập); k6, QuickPizza, PostgreSQL trong Docker; không dùng MCP
- **Số mục**: 2 (#1 → #2)
- **Cách ghi**: mỗi mục một dòng ở "Tổng hợp"; mục quan trọng có thêm phần "Chi tiết"

## Tổng hợp
| # | Ngày | Việc | AI đóng góp | Sai sót / rủi ro phát hiện | Kiểm soát của người |
|---|---|---|---|---|---|
| 1 | 2026-12-23 | Mở đồ án từ qa-agent-kit `v0.2.0-dev+f6bfd6e`, topic performance-k6 | Tiếp nhận `[0a]`, copy kit bằng `kickoff-copy.mjs`, điền phiếu setup-env, dựng bước 0: lint, 50 test đơn vị, `check:k6`, `check:docs`, máy kiểm đích (host lạ, cổng khác bị chặn), smoke nháp thoát 0, kiểm âm làm chậm canary 2 s: k6 thoát 99, kết cục `canary-abort`, script thoát 1 | Review intake (agent con độc lập) có 2 phát hiện Lớn: tài liệu trỏ về kit riêng tư; đề xuất kết luận stress, spike, soak từ một lần chạy lệch PF-04. Đã sửa, lượt 2 đóng | Chủ đồ án ủy quyền HITL #0 → #3 và pre-flight cho orchestrator; PM + QA xác nhận sau đợt (bảng Cổng ủy quyền) |
| 2 | 2026-12-23 | Khám phá bằng request đơn lẻ ở bước 0 | 14 request trên ngân sách 50: sẵn sàng, đăng ký, đăng nhập, dạng header, `/metrics` | Lần đầu ghi số request bằng biến đếm trong shell con nên in sai "1"; đếm lại theo danh sách lệnh là 14. `GET /api/quotes` lúc khám phá chậm 2 s vì container còn biến làm chậm của lần kiểm âm (lần nháp dùng lại môi trường) | Mọi lần chạy chính thức dựng lại môi trường (`--official`), nên biến của lần nháp không sót sang |

## Chi tiết

### #1: Tài liệu tiếp nhận trỏ về kit
- **Chuyện xảy ra**: bản đầu của `intake.md` ghi nguồn là "kit f6bfd6e", "`AGENTS.md` của kit", "lần so registry của kit".
- **Phát hiện**: qa-reviewer, review intake D-01 (Lớn).
- **Xử lý**: nguồn trỏ `docs/qa-kit/…` của đồ án hay nêu thẳng lý do.
- **Bài học**: đồ án tự chứa đủ (CK-KICKOFF-10) áp cả cho nguồn trích ở bước `[0a]`, trước khi copy kit.
- **Phạm vi**: chung

## Ghi chú
- Mục đích: AI được dùng có kiểm soát. Mọi kết quả AI đều được kiểm chứng trước khi chấp nhận.
