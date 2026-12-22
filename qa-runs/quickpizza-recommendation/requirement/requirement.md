# Requirement: quickpizza-recommendation

Yêu cầu kiểm thử hiệu năng của luồng gợi ý pizza QuickPizza, viết lại từ lời yêu cầu ở `intake.md` mục 1 thành câu hỏi kiểm được.

- **Nguồn**: `intake.md` mục 1, RN-01 → RN-05; câu trả lời HITL #0 ở `q-and-a.md`
- **Hệ thống**: QuickPizza 0.15.32 chạy cục bộ bằng Docker (`docs/he-thong-duoc-test.md`)
- **Trạng thái**: chốt ở HITL #0; số và ngưỡng ở `nfr.csv`, `workload-model.md` (HITL #1)

## 1. Hành trình

- **Chấm điểm**: người dùng đã đăng nhập gửi ràng buộc và nhận một gợi ý pizza: `POST /api/pizza` (header `Authorization: Token <16 ký tự>`), phản hồi 200 có pizza đủ trường, đúng ràng buộc chay.
- **Tải nền, không chấm điểm** (RN-02): đọc lại pizza vừa gợi ý `GET /api/pizza/{id}`, đọc danh sách nguyên liệu `GET /api/ingredients/{type}`.
- **Canary** (kiểm sức khoẻ, dừng khẩn): `GET /api/quotes`, 1 VU suốt lần chạy.

## 2. Câu hỏi cần trả lời

| Mã | Câu hỏi | Nguồn | Loại test |
|---|---|---|---|
| RQ-1 | Ở tải mong đợi, thời gian phản hồi và tỉ lệ lỗi của `POST /api/pizza` có đạt ngưỡng đã duyệt không? | RN-03 | average-load ×3 (baseline) |
| RQ-2 | Ở tải căng (trên tải mong đợi, giữ vài phút), hệ thống còn trả lời đúng, trong giới hạn nào? | RN-04 | stress |
| RQ-3 | Khi lượng truy cập vọt lên đột ngột rồi hạ, hệ thống có sống sót và hồi phục không? | RN-04 | spike |
| RQ-4 | Chạy liên tục ở tải mong đợi, độ trễ và bộ nhớ có tăng dần không? | RN-05 | soak |

## 3. Ràng buộc

- Chỉ tới đích trong `qa-targets.json`; môi trường dựng lại trước mỗi lần chạy chính thức (RN-01; PF-02, PF-12).
- Cho phép tải, khung giờ, ngân sách phút máy: `q-and-a.md` Q5.
- Không có NFR viết sẵn: ngưỡng là giả định có trích dẫn, người duyệt chốt ở HITL #1 (Q1, PF-01).
