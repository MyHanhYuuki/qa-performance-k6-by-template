# Q&A sheet: quickpizza-recommendation

Phiếu câu hỏi duy nhất của feature: mục "Tiếp nhận" trả lời ở HITL #0, mục "Bước 1" ở HITL #1.

- **Chốt HITL #0**: ủy quyền cho orchestrator, xem bảng Cổng ủy quyền; Q1 chuyển HITL #1
- **Chốt HITL #1**: <chờ>
- **Tổng hợp**: 5 câu (blocking: Q1, Q2, Q5) · Answered 4 · Open 1 (Q1, chuyển HITL #1)

## Tiếp nhận (HITL #0)

### Câu hỏi blocking
| # | Câu hỏi | Context | Đề xuất | Trả lời | Trạng thái | Ảnh hưởng tới test |
|---|---|---|---|---|---|---|
| Q1 | Không có số nghiệp vụ và NFR: ai đặt số lượt, giờ cao điểm, hệ số stress, spike và ngưỡng? | intake.md mục 4, 9; PF-01 | Người duyệt đặt ở HITL #1 dưới dạng giả định có trích dẫn (ngưỡng thời gian phản hồi theo mốc 0,1 / 1 / 10 giây của Nielsen; tỉ lệ lỗi theo ngân sách lỗi); test-design đề xuất, không tự chốt | Người có quyền đặt số: người duyệt HITL #1 (ủy quyền cho orchestrator); giá trị chốt ở HITL #1 | Open | oracle, kịch bản |
| Q2 | Đích được phép chỉ `http://qp-app:3333` (trong mạng Docker) và `http://127.0.0.1:3333` (từ máy); `localhost`, `::1` cùng cổng tính là một đích với `127.0.0.1`? | intake.md mục 6 | Có; mọi host, cổng khác bị chặn; bản demo công khai và registry không phải đích | Đồng ý đề xuất | Answered | đích |
| Q5 | Cho phép tải, từng ý: (a) người cho phép: chủ đồ án; (b) môi trường riêng trên máy của chủ đồ án; (c) khung giờ 2026-12-23 → 2026-12-30; (d) tải tối đa 100 iteration/s; (e) soak 30 phút một lần; (f) ngân sách phút máy 75–130 phút; (g) dừng khi canary hỏng, Docker lỗi, máy tạo tải bão hoà; (h) không dừng, không sửa hai container ngoài đồ án đang chạy trên máy, ghi chúng vào pre-flight và `triage.md`; (i) kết luận theo NFR ở tải mong đợi lấy từ average-load ×3 cùng kịch bản, cùng dấu vân tay (PF-04); stress, spike, soak chạy một lần mỗi loại theo ngân sách, kết quả là quan sát so với cùng ngưỡng; loại nào vượt ngưỡng (gồm soak) thì chạy thêm tới ≥ 3 lần trước HITL #3 | intake.md mục 6, 12; `docs/qa-kit/setup-env-performance-k6.md` mục 2, 4; PF-04, PF-10 | Đồng ý (a) → (i) | (a) đồng ý; (b) đồng ý; (c) đồng ý, quá hạn thì HITL #0 bổ sung; (d) đồng ý, xem lại ở HITL #2; (e) đồng ý; (f) đồng ý, vượt thì dừng và hỏi; (g) đồng ý; (h) đồng ý; (i) đồng ý: báo cáo ghi rõ câu hỏi "chịu tải căng, đột biến ra sao", "chạy lâu có suy giảm không" được trả lời bằng quan sát của một lần chạy; `slo.md` gộp mọi lần hợp lệ theo NFR (cách tính của `build-slo`), báo cáo tách cột theo loại test | Answered | lịch chạy, kịch bản, cách kết luận |

### Câu hỏi non-blocking
| # | Câu hỏi | Context | Đề xuất | Trả lời | Trạng thái | Ảnh hưởng tới test |
|---|---|---|---|---|---|---|
| Q3 | Ngân sách request khám phá 50 request đơn lẻ (kiểm cách xác thực, dạng phản hồi, `/metrics`)? | intake.md mục 6 | 50 | Đồng ý đề xuất | Answered | khám phá |
| Q4 | Tài khoản: mỗi lần chạy `setup()` đăng ký người dùng mới rồi đăng nhập lấy token, không dùng tài khoản có sẵn `default`, không lưu bí mật? | intake.md mục 3; `docs/qa-kit/setup-env-performance-k6.md` mục 5 | Đồng ý; token xoá khỏi tóm tắt (PF-14) | Đồng ý đề xuất | Answered | dữ liệu test |

## Bước 1 (HITL #1)

### Câu hỏi blocking
| # | Câu hỏi | Context | Đề xuất | Trả lời | Trạng thái | Ảnh hưởng tới test |
|---|---|---|---|---|---|---|

### Câu hỏi non-blocking
| # | Câu hỏi | Context | Đề xuất | Trả lời | Trạng thái | Ảnh hưởng tới test |
|---|---|---|---|---|---|---|

## Sau HITL #1

### Câu hỏi blocking
| # | Câu hỏi | Context | Đề xuất | Trả lời | Trạng thái | Ảnh hưởng tới test |
|---|---|---|---|---|---|---|

### Câu hỏi non-blocking
| # | Câu hỏi | Context | Đề xuất | Trả lời | Trạng thái | Ảnh hưởng tới test |
|---|---|---|---|---|---|---|

## Cổng ủy quyền
| Cổng | Người được ủy quyền | Phạm vi | Ngày ủy quyền | Hạn xác nhận | Ngày xác nhận của chủ đồ án |
|---|---|---|---|---|---|
| HITL #0 | orchestrator (agent AI) | Phạm vi, đích (`http://qp-app:3333`, `http://127.0.0.1:3333`, bí danh loopback), cho phép tải (Q5 ý a → i), ngân sách khám phá 50 request; trả lời Q2 → Q5; Q1 chuyển HITL #1 | 2026-12-23 | 2026-12-30 | |

Chủ đồ án ủy quyền các cổng HITL #0 → #3 và cổng pre-flight của đợt này cho orchestrator; mỗi cổng thêm một dòng ở bảng trên khi quyết định; PM và QA xem lại, chủ đồ án điền cột "Ngày xác nhận của chủ đồ án" sau đợt chạy.

## Lịch sử thay đổi
| Ngày | Thay đổi | Lý do |
|---|---|---|
| 2026-12-23 | Tạo phiếu, mục "Tiếp nhận" Q1 → Q5 | Bước `[0a]` |
| 2026-12-23 | Q5 tách ý (a) → (i) theo review intake C-01, C-02, D-07, B-01; trả lời Q2 → Q5 theo ủy quyền; thêm dòng HITL #0 vào bảng Cổng ủy quyền | Review intake, HITL #0 |
| 2026-12-23 | Q5 ý (i) viết lại theo lượt 2 của review intake (C-01): kết luận ở tải mong đợi từ average-load ×3 | Review intake lượt 2 |
