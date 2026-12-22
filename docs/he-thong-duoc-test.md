# Hệ thống được test: QuickPizza

Mô tả hệ thống được test, nguồn tham khảo, môi trường chạy test, cách dựng lại và giấy phép của QuickPizza.

- **Hệ thống**: QuickPizza 0.15.32 cùng PostgreSQL 18.7
- **Phạm vi**: một feature, luồng gợi ý pizza `POST /api/pizza` (`quickpizza-recommendation`)
- **Môi trường chạy test**: container Docker cục bộ, `http://127.0.0.1:3333` từ máy, `http://qp-app:3333` trong mạng Docker riêng
- **Đích được phép**: `qa-targets.json`; cho phép tải: `qa-runs/quickpizza-recommendation/intake.md` mục 12
- **Cập nhật**: 2026-12-23

## Nguồn

| Mục | Link |
|---|---|
| Mã nguồn, tài liệu (GitHub, giấy phép Apache-2.0) | https://github.com/grafana/quickpizza |
| Đặc tả API tại bản 0.15.32 | https://github.com/grafana/quickpizza/blob/v0.15.32/quickpizza-openapi.yaml |
| Làm chậm, làm lỗi có chủ đích | https://github.com/grafana/quickpizza/blob/v0.15.32/docs/inject-errors.md |
| k6 (giấy phép AGPL-3.0) | https://github.com/grafana/k6 |

- QuickPizza là ứng dụng web mẫu của Grafana: gợi ý một chiếc pizza ngẫu nhiên theo ràng buộc của người dùng (calo, chay, nguyên liệu loại trừ), dùng để học và trình diễn kiểm thử hiệu năng.
- Đồ án chỉ đọc README, đặc tả API và tài liệu trong `docs/` của repo; không đọc hay chép script k6 mẫu của repo (oracle độc lập, C-09).

## Bản công khai và bản chạy test

| | Bản công khai | Bản chạy test |
|---|---|---|
| Địa chỉ | Repo nguồn ở trên (có bản demo công khai do Grafana vận hành) | `http://127.0.0.1:3333`, `http://qp-app:3333` |
| Người dựng và vận hành | Grafana Labs | Người chạy đồ án, từ ảnh Docker chính thức |
| Phiên bản | Bản phát hành mới nhất | 0.15.32, `ghcr.io/grafana/quickpizza-local@sha256:43c33138705e78ec26a0f057e0e6144663ddb7a82a66bb7a0083245965a70244` |
| Cơ sở dữ liệu | Không công bố | PostgreSQL 18.7, `postgres@sha256:5bf055c7e002b432aea71501b03b09c53097f68e4456a87529efb48637fae579`, không mở cổng ra máy |
| Vai trò trong đồ án | Để người đọc tìm hiểu và tự dựng | Nơi chạy toàn bộ lần chạy tải |

Lý do không chạy tải trên bản demo công khai:

1. Tải lớn vào hệ thống không phải của mình là tấn công từ chối dịch vụ; máy kiểm đích chặn mọi host ngoài `qa-targets.json` (PF-02).
2. Mỗi gợi ý ghi dữ liệu; bản riêng dựng lại về trạng thái gốc trước mỗi lần chạy chính thức (PF-12).
3. Số đo qua Internet lẫn độ trễ mạng, không so được giữa các lần.

## Phiên bản

- Ảnh không có nhãn phiên bản (`docker image inspect` trả `Labels` = `null`); ngày tạo ảnh 2026-11-24T10:50:57Z khớp ngày phát hành 0.15.32.
- Digest ở máy trùng digest của tag `0.15.32` ghi ở `docs/qa-kit/setup-env-performance-k6.md` mục 1; đồ án không gửi request tới registry hay tới ứng dụng để đọc phiên bản.

## Dựng và dựng lại

`scripts/run-k6.mjs --official` tự xoá và dựng lại ứng dụng, cơ sở dữ liệu kèm volume trước mỗi lần chạy chính thức. Làm tay:

```bash
export DOCKER_CONTEXT=default
docker compose down -v --remove-orphans
docker compose up -d --wait db app
curl -s -o /dev/null -w "%{http_code}\n" http://127.0.0.1:3333/ready
```

- Giới hạn: ứng dụng 2 CPU, 512 MiB; cơ sở dữ liệu 1 CPU, 512 MiB; k6 không giới hạn.
- Dữ liệu gốc lúc dựng: `pizzas` 3, `users` 103 (đếm bằng `docker exec qp-db psql`); máy chủ tự xoá giữ tối đa 5 000 pizza.

## Quan sát khi dựng dự án (request đơn lẻ, 14 trên ngân sách 50)

| Mã | Quan sát | Ảnh hưởng tới test |
|---|---|---|
| O-01 | `/ready`, `/healthz` trả 200 khi sẵn sàng; `/metrics` có histogram `quickpizza_server_http_request_duration_seconds` theo `path` (`/api/pizza`, `/api/internal/recommendations`, `/api/pizza/{id:\d+}`…) | Kiểm sẵn sàng, bằng chứng phía máy chủ |
| O-02 | `Authorization: Token <16 ký tự>` trả 200; chuỗi token trần (không có `Token `) trả 401; không header trả 401 | Script gửi header theo đặc tả API |
| O-03 | Chuỗi 16 ký tự bất kỳ sau `Token ` trả 200: máy chủ chỉ kiểm độ dài, không kiểm token có thật | Quan sát hành vi xác thực, không thuộc phạm vi hiệu năng, không ghi bug |
| O-04 | Một `POST /api/pizza` sinh thêm request nội bộ `/api/internal/recommendations` (thấy ở `/metrics`) | Bảng tra điểm nghẽn |

## Giấy phép

QuickPizza phát hành theo Apache-2.0, k6 theo AGPL-3.0, PostgreSQL theo PostgreSQL License. Repo này không chứa mã nguồn hay ảnh Docker của các dự án đó; người chạy kéo ảnh chính thức theo digest ở `docker-compose.yml`.
