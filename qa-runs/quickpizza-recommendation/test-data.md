# Dữ liệu test: quickpizza-recommendation

Dữ liệu, tài khoản và trạng thái ban đầu của các lần chạy tải luồng gợi ý pizza.

- **Nguồn**: `workload-model.md` mục 3; Q4, Q13, Q14 của `q-and-a.md`
- **Bí mật**: không có; mật khẩu sinh ngẫu nhiên trong `setup()`, token chỉ trong bộ nhớ của k6 và bị xoá khỏi tóm tắt (PF-14)

## 1. Tài khoản

| Dữ liệu | Cách tạo | Số lượng | Dọn |
|---|---|---|---|
| Người dùng `perf-<chuỗi ngẫu nhiên>` | `setup()` gọi `POST /api/users` rồi `POST /api/users/token/login`, lấy token 16 ký tự | 1 mỗi lần chạy | Dựng lại cơ sở dữ liệu kèm volume trước lần chạy chính thức kế tiếp (PF-12) |

- Không dùng tài khoản có sẵn `default` (Q4). Giả định của test-design: một người dùng đủ vì gợi ý không đọc dữ liệu theo người dùng (O-03, `workload-model.md` mục 3).

## 2. Thân request và tham số

| Tham số | Giá trị | Phân bố | Nguồn |
|---|---|---|---|
| Ràng buộc gợi ý (`k6/data/restrictions.json`) | `{}`; `{"maxCaloriesPerSlice": 1000}`; `{"mustBeVegetarian": true}`; `{"excludedIngredients": ["Pepperoni"], "maxNumberOfToppings": 5, "minNumberOfToppings": 2}` | Xoay vòng theo `__ITER + __VU`, khoảng 25 % mỗi bộ | Trường của đặc tả API `POST /api/pizza` |
| Loại nguyên liệu của tải nền | `olive_oil`, `tomato`, `mozzarella`, `topping` | Xoay vòng theo `__ITER` | Đặc tả API `GET /api/ingredients/{type}` |
| `id` của `GET /api/pizza/{id}` | `pizza.id` vừa nhận | Mỗi gợi ý thành công một lần đọc | Phản hồi của `POST /api/pizza` |

- Dữ liệu dùng chung nạp bằng `SharedArray` (`k6/lib/data.js`); phản hồi là pizza ngẫu nhiên do máy chủ sinh, không có bộ nhớ đệm cho kết quả gợi ý (PF-03).

## 3. Trạng thái ban đầu và dữ liệu tăng

- Mỗi lần chạy chính thức: `docker compose down -v`, `up --wait`; `run-<UTC>.json` mục `db_start` ghi `pizzas`, `pizza_to_ingredients`, `users` lúc bắt đầu (dự kiến `pizzas` 3, `users` 103).
- Mỗi gợi ý thêm 1 dòng `pizzas` và khoảng 7 dòng `pizza_to_ingredients`; máy chủ giữ tối đa 5 000 pizza. Baseline 5 phút ở dưới trần; soak chạm trần sau khoảng 500 giây (Q14); stress khoảng giây 143, spike khoảng giây 120 (Q16).
- Lần nháp dùng lại môi trường đang chạy, không vào `qa-runs/`.
