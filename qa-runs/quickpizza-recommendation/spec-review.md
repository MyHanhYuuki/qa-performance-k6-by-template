# Spec review: quickpizza-recommendation

Phân tích của bước 1: giao dịch, hành trình, quan sát và bảng phủ của luồng gợi ý pizza QuickPizza.

- **Nguồn**: `requirement/requirement.md`, `intake.md`, `docs/he-thong-duoc-test.md` mục "Quan sát khi dựng dự án", đặc tả API tại tag v0.15.32
- **Request khám phá**: 14 trên ngân sách 50 (bước 0); bước 1 không gửi thêm request
- **Đầu ra kèm**: `nfr.csv` (nháp, cột `approved` trống), `workload-model.md` mục 1 → 5, câu hỏi Q6 → Q13 ở `q-and-a.md`

## 1. Giao dịch

| Mã | Giao dịch | Endpoint | Ghi dữ liệu | Xác thực | Vai trò | Tag `journey` |
|---|---|---|---|---|---|---|
| TX-01 | Gợi ý pizza theo ràng buộc | `POST /api/pizza` | Có: 1 dòng `pizzas`, khoảng 7 dòng `pizza_to_ingredients`; máy chủ tự xoá giữ 5 000 pizza | Token | Chấm điểm (NFR-1 → NFR-9) | `pizza` |
| TX-02 | Đọc lại pizza vừa gợi ý | `GET /api/pizza/{id}` | Không | Token | Tải nền, không chấm điểm | `background` |
| TX-03 | Đọc danh sách nguyên liệu theo loại | `GET /api/ingredients/{type}` | Không | Token | Tải nền, không chấm điểm | `background` |
| TX-04 | Đọc câu trích dẫn | `GET /api/quotes` | Không | Không | Canary: dừng khẩn, không chấm điểm | `canary` |
| TX-05 | Đăng ký, đăng nhập | `POST /api/users`, `POST /api/users/token/login` | Có (1 người dùng mỗi lần chạy) | Không | `setup()` của k6, một lần mỗi lần chạy | `setup` |

## 2. Hành trình (một iteration)

1. `POST /api/pizza` với một trong bốn bộ ràng buộc (`k6/data/restrictions.json`: không ràng buộc; tối đa 1 000 calo mỗi miếng; chay; loại Pepperoni, 2–5 topping), chọn xoay vòng theo số iteration và VU.
2. Có `pizza.id` thì `GET /api/pizza/{id}`.
3. `GET /api/ingredients/{type}`, `type` xoay vòng `olive_oil`, `tomato`, `mozzarella`, `topping`.

- Mô hình mở (`constant-arrival-rate`, `ramping-arrival-rate`): nhịp đến quyết định tải, không có think time trong iteration (PF-15). Smoke dùng mô hình đóng 1 VU, nghỉ 1 giây mỗi iteration.
- Check đọc nội dung: phản hồi 200, có `pizza.id`, `pizza.name`, danh sách nguyên liệu không rỗng; bộ ràng buộc chay thì phản hồi `vegetarian` đúng (PF-05). Chỉ ràng buộc chay có trường trả về để kiểm trực tiếp; calo, nguyên liệu loại trừ, số topping không kiểm trong tải (kiểm chức năng, ngoài phạm vi).

## 3. Quan sát thực tế

| Mã | Quan sát | Nguồn | Hệ quả |
|---|---|---|---|
| O-01 | `/ready`, `/healthz` trả 200; `/metrics` có histogram `quickpizza_server_http_request_duration_seconds` theo `path` | bước 0 | Bằng chứng phía máy chủ (PF-09) |
| O-02 | Header `Authorization: Token <token>` trả 200; token trần trả 401 | bước 0 | Script theo đặc tả API |
| O-03 | Chuỗi 16 ký tự bất kỳ sau `Token ` trả 200 | bước 0 | Ngoài phạm vi hiệu năng; script vẫn đăng nhập thật |
| O-04 | `POST /api/pizza` sinh request nội bộ `/api/internal/recommendations` | `/metrics` ở bước 0 | Một request ngoài = nhiều request ở máy chủ |
| O-05 | Một request lẻ `POST /api/pizza`: 41–110 ms (3 request `curl`, 2026-12-23); `GET` 3 ms | `docs/he-thong-duoc-test.md` mục "Quan sát khi dựng dự án" | Gợi ý điểm bắt đầu, không phải ngưỡng |
| O-06 | Dữ liệu chạm trần 5 000 pizza sau khoảng 5 000 gợi ý; từ đó mỗi lần ghi kèm một câu xoá | `docs/qa-kit/setup-env-performance-k6.md` mục 1 | Soak, stress chạy qua mốc này: đáng quan sát độ trễ trước và sau |

## 4. Bảng phủ: endpoint × loại test

| Endpoint | smoke | average-load | stress | spike | soak | breakpoint |
|---|---|---|---|---|---|---|
| `POST /api/pizza` | chạy (không chấm) | chấm NFR-1 → NFR-3 | chấm NFR-4, NFR-5 | chấm NFR-6, NFR-7 | chấm NFR-8, NFR-9 | ngoài phạm vi: yêu cầu không hỏi năng lực tối đa (PF-02) |
| `GET /api/pizza/{id}` | chạy | tải nền, không chấm (RN-02) | tải nền | tải nền | tải nền | ngoài phạm vi |
| `GET /api/ingredients/{type}` | chạy | tải nền, không chấm | tải nền | tải nền | tải nền | ngoài phạm vi |
| `GET /api/quotes` | canary | canary | canary | canary | canary | ngoài phạm vi |
| Đăng ký, đăng nhập | `setup()` | `setup()` | `setup()` | `setup()` | `setup()` | ngoài phạm vi |
| Chấm sao (`/api/ratings`), hành trình đầy đủ, giao diện | chưa phủ | chưa phủ | chưa phủ | chưa phủ | chưa phủ | ngoài phạm vi |

- Ô "chưa phủ" và breakpoint vào mục "Cải tiến trong tương lai" của báo cáo hoàn tất (PF-06).

## 5. Rủi ro sản phẩm và độ sâu

| Rủi ro | Khả năng | Ảnh hưởng | Cách đo |
|---|---|---|---|
| Độ trễ gợi ý vượt giới hạn người dùng chịu được ở tải mong đợi | Thấp (O-05) | Cao: hành trình chính | NFR-1, average-load ×3 |
| Lỗi hay phản hồi sai nội dung khi tải tăng | Trung bình | Cao | NFR-2, NFR-3, NFR-5, NFR-7, NFR-9 |
| Hàng đợi tăng khi vượt năng lực CPU (2 CPU), độ trễ đuôi bùng ở stress, spike | Trung bình | Trung bình | NFR-4, NFR-6, `dropped_iterations`, CPU `qp-app` |
| Độ trễ tăng dần khi bảng chạm trần 5 000 và câu xoá chạy mỗi lần ghi; bộ nhớ tăng dần | Trung bình (O-06) | Trung bình | soak 30 phút: p95 đầu, giữa, cuối lần chạy, RAM container |

## 6. Câu hỏi

Q6 → Q15 ở `q-and-a.md` mục "Bước 1".
