# Phiếu môi trường của đồ án kiểm thử hiệu năng bằng k6 (setup-env-performance-k6)

Phiếu người dùng điền trước khi mở đồ án kiểm thử hiệu năng, và việc AI làm sau đó.

- **Ai điền**: AI điền trước từ `intake.md`, chủ đồ án xác nhận trước bước 0
- **Ô bắt buộc**: cột "Bắt buộc" ghi Có; ô trống thì AI hỏi, gom một lần (C-19)
- **Bí mật**: chỉ ghi tên biến, giá trị ở `.env` (C-39), không bắt buộc
- **Danh sách kiểm**: CK-KICKOFF-01 → 06 ([kickoff-checklist-core.md](kickoff-checklist-core.md) mục 1); cho phép tải theo PF-02, PF-10

## Cách điền

- Giá trị đọc được từ tài liệu đã có ở mục "Nháp setup-env" của `qa-runs/<feature>/intake.md`; chỉ hỏi ô còn `Thiếu`.
- Cột **Ví dụ (QuickPizza)** là giá trị của hệ thống dùng khi viết topic: QuickPizza 0.15.32 cùng PostgreSQL 18.7 chạy cục bộ bằng Docker, k6 2.4.0 bằng Docker (lần thử môi trường 2026-12-23); không chép sang đồ án mới nếu hệ thống khác.
- Topic tạo tải: đích mặc định chỉ là địa chỉ cục bộ (`127.0.0.1`, `localhost`, tên dịch vụ Docker); đích khác cần văn bản cho phép của chủ hệ thống ở phiếu HITL #0 (C-47, PF-02).
- QuickPizza, PostgreSQL, k6 không đi kèm kit hay đồ án: chỉ ghi tên ảnh, digest và link.

## 1. Hệ thống được test

| Ô | Giá trị | Bắt buộc | Ví dụ (QuickPizza) | Dùng ở đâu |
|---|---|---|---|---|
| Tên, phiên bản của hệ thống được test; phiên bản lấy không qua request: so digest đã ghim với digest của tag phiên bản trên registry (`docker buildx imagetools inspect <ảnh>:<tag>`) | QuickPizza 0.15.32: ảnh không có nhãn phiên bản, binary ghi `(devel)`; digest đã ghim trùng tag `0.15.32` | Có | QuickPizza 0.15.32: ảnh không có nhãn phiên bản, binary ghi `(devel)`; digest đã ghim trùng tag `0.15.32` | kế hoạch test, `run-results/` (PF-07) |
| Bản công khai để tham khảo: repo nguồn, giấy phép, cho người đọc tài liệu | Repo nguồn https://github.com/grafana/quickpizza (giấy phép Apache-2.0); bản demo công khai không dùng (PF-02) | Có | Repo nguồn https://github.com/grafana/quickpizza (giấy phép Apache-2.0); bản demo công khai không dùng (PF-02) | README, kế hoạch test, báo cáo ([doc-standard-core.md](doc-standard-core.md) mục 15 quy tắc 6) |
| Môi trường chạy test: đích cục bộ `scheme://host:cổng` và lý do khác bản công khai | `http://127.0.0.1:3333` từ máy; `http://qp-app:3333` trong mạng Docker (tên container của `docker-compose.yml` trong code mẫu); lý do: tải chỉ vào môi trường riêng, dữ liệu dựng lại được, số đo không qua Internet | Có | `http://127.0.0.1:3333` từ máy; `http://qp-app:3333` trong mạng Docker (tên container của `docker-compose.yml` trong code mẫu); lý do: tải chỉ vào môi trường riêng, dữ liệu dựng lại được, số đo không qua Internet | `qa-targets.json`, phiếu HITL #0 |
| Danh sách đích được phép: mỗi đích `scheme://host:cổng`, kèm vai trò; bên thứ ba, bản demo công khai ghi "không" | `http://127.0.0.1:3333` (từ máy chủ), `http://qp-app:3333` (trong mạng Docker, đích của k6); bên thứ ba: không | Có | `http://127.0.0.1:3333` (từ máy chủ), `http://qp-app:3333` (trong mạng Docker, đích của k6); bên thứ ba: không | `qa-targets.json` (có commit); máy kiểm đích ([tooling-performance-k6.md](tooling-performance-k6.md) mục 4) |
| Ảnh và digest của hệ thống được test, cơ sở dữ liệu | `ghcr.io/grafana/quickpizza-local@sha256:43c33138705e78ec26a0f057e0e6144663ddb7a82a66bb7a0083245965a70244`; `postgres@sha256:5bf055c7e002b432aea71501b03b09c53097f68e4456a87529efb48637fae579` (`postgres:18.7`, bản mà compose của QuickPizza 0.15.32 dùng) | Có | `ghcr.io/grafana/quickpizza-local@sha256:43c33138705e78ec26a0f057e0e6144663ddb7a82a66bb7a0083245965a70244`; `postgres@sha256:5bf055c7e002b432aea71501b03b09c53097f68e4456a87529efb48637fae579` (`postgres:18.7`, bản mà compose của QuickPizza 0.15.32 dùng) | `docker-compose.yml`, `run-results/` (PF-07) |
| Cơ sở dữ liệu thật hay trong bộ nhớ | PostgreSQL qua biến `QUICKPIZZA_DB`; ảnh mặc định dùng SQLite trong bộ nhớ, đường ghi không giống thật | Có | PostgreSQL qua biến `QUICKPIZZA_DB`; ảnh mặc định dùng SQLite trong bộ nhớ, đường ghi không giống thật | bảng tương đương môi trường của báo cáo |
| Giới hạn CPU / RAM của từng container; cổng chỉ mở trên `127.0.0.1` | Ứng dụng `--cpus 2 --memory 512m`; cơ sở dữ liệu `--cpus 1 --memory 512m`; cơ sở dữ liệu không mở cổng ra máy | Có | Ứng dụng `--cpus 2 --memory 512m`; cơ sở dữ liệu `--cpus 1 --memory 512m`; cơ sở dữ liệu không mở cổng ra máy | `docker-compose.yml`, PF-07 |
| Endpoint sức khoẻ cho canary và kiểm sẵn sàng | `GET /ready`, `GET /healthz` (không cần token) | Có | `GET /ready`, `GET /healthz` (không cần token) | canary (PF-10), dựng lại môi trường |
| Số đo phía máy chủ có sẵn | `GET /metrics` (Prometheus): `quickpizza_server_http_request_duration_seconds` theo `method`, `path`, `status`; metric OpenTelemetry chỉ có khi có collector | Có | `GET /metrics` (Prometheus): `quickpizza_server_http_request_duration_seconds` theo `method`, `path`, `status`; metric OpenTelemetry chỉ có khi có collector | bằng chứng hai phía (PF-09) |
| Cơ chế làm chậm, làm lỗi có chủ đích | Biến môi trường `QUICKPIZZA_DELAY_RECOMMENDATIONS_API_PIZZA_POST` (đã thử: thoát 99), `QUICKPIZZA_FAIL_RATE_RECOMMENDATIONS_API_PIZZA_POST`; đổi biến là dựng lại container ứng dụng | Có | Biến môi trường `QUICKPIZZA_DELAY_RECOMMENDATIONS_API_PIZZA_POST` (đã thử: thoát 99), `QUICKPIZZA_FAIL_RATE_RECOMMENDATIONS_API_PIZZA_POST`; đổi biến là dựng lại container ứng dụng | ca đối chứng (PF-05) |
| Hành vi dữ liệu khi tải: trần dung lượng, tự xoá | Mỗi gợi ý ghi 1 dòng `pizzas` và khoảng 7 dòng nguyên liệu; máy chủ tự xoá giữ khoảng 5 000 pizza | Có | Mỗi gợi ý ghi 1 dòng `pizzas` và khoảng 7 dòng nguyên liệu; máy chủ tự xoá giữ khoảng 5 000 pizza | dựng lại môi trường mỗi lần chạy chính thức (PF-12) |

## 2. Cho phép và phạm vi

| Ô | Giá trị | Bắt buộc | Ví dụ (QuickPizza) | Dùng ở đâu |
|---|---|---|---|---|
| Người cho phép chạy tải (chủ hệ thống); môi trường riêng hay dùng chung | Chủ đồ án (ủy quyền cho orchestrator, 2026-12-23); môi trường riêng trên máy của chủ đồ án | Có | Chủ đồ án; môi trường riêng trên máy của chủ đồ án | phiếu HITL #0 |
| Khung giờ được chạy tải; khung giờ cho soak | 2026-12-23 → 2026-12-30; soak 30 phút một lần, giờ ghi ở `pre-flight.md` | Có | Giờ làm việc; soak 30 phút trong khung giờ ghi ở pre-flight | `pre-flight.md` (PF-10) |
| Tải tối đa được phép và điều kiện dừng khẩn | Theo kịch bản đã duyệt ở HITL #2, trần 100 iteration/s; dừng khi canary hỏng, Docker lỗi, máy tạo tải bão hoà, hết khung giờ | Có | Tối đa theo kịch bản đã duyệt; dừng khi tỉ lệ lỗi > ngưỡng hay canary hỏng | `pre-flight.md`, threshold `abortOnFail` |
| Tắt cảnh báo giám sát, thông báo người dùng chung (khi môi trường dùng chung) | Không áp dụng (môi trường riêng) | Không | Không áp dụng (môi trường riêng) | phiếu HITL #0 |
| Feature đầu tiên → tên `<hệ thống>-<hành trình>`; endpoint chấm điểm, tải nền | `quickpizza-recommendation`: `POST /api/pizza` chấm điểm; tải nền đọc `GET /api/pizza/{id}`, `GET /api/ingredients/{type}` không chấm điểm; canary `GET /api/quotes` | Có | `quickpizza-recommendation`: `POST /api/pizza` chấm điểm; tải nền đọc `GET /api/pizza/{id}`, `/api/ingredients/{type}`, `/api/quotes` | [pipeline-performance-k6.md](pipeline-performance-k6.md) mục 7 |
| Ngoài phạm vi và lý do | Chấm sao, hành trình đầy đủ (chưa phủ); hiệu năng trình duyệt; bản demo công khai | Có | Chấm sao, hành trình đầy đủ (chưa phủ); hiệu năng trình duyệt; bản demo công khai | bảng phủ, báo cáo hoàn tất |
| Ngân sách request khám phá (request đơn lẻ, trước khi có tải) | 50 (đã dùng 14 ở bước 0) | Có | 50 | phiếu HITL #0; bước 1 |

## 3. Máy tạo tải và môi trường

| Ô | Giá trị | Bắt buộc | Ví dụ (QuickPizza) | Dùng ở đâu |
|---|---|---|---|---|
| Máy tạo tải: CPU, RAM, cùng máy với hệ thống được test hay không | Cùng máy với hệ thống được test; Docker báo 18 CPU, RAM máy ảo Docker 7,5 GiB; trên máy có hai container khác không thuộc đồ án | Có | Cùng máy; Docker báo 18 CPU, RAM của máy ảo Docker khoảng 7,5 GiB | bảng tương đương môi trường; PF-09 |
| Ảnh và digest của k6 | `grafana/k6@sha256:d41bb79cd8de5a7ad619b53570e3712633e8bff0937010a5c6c57a4747e7a276` (k6 2.4.0, giấy phép AGPL-3.0) | Có | `grafana/k6@sha256:d41bb79cd8de5a7ad619b53570e3712633e8bff0937010a5c6c57a4747e7a276` (k6 2.4.0, giấy phép AGPL-3.0) | `run-k6.mjs`, `run-results/` |
| Hệ điều hành, Docker, shell | Windows 11, Docker Desktop (Engine 29.4.2, Compose v5.1.3), Git Bash; Docker gọi từ Node hay `MSYS_NO_PATHCONV=1`; `DOCKER_CONTEXT=default` | Có | Windows, Docker Desktop, Git Bash (cần `MSYS_NO_PATHCONV=1` hay gọi Docker từ Node) | [tooling-performance-k6.md](tooling-performance-k6.md) mục 3 |
| Cách lấy mẫu tài nguyên container | `docker stats` dạng luồng hay mỗi ≥ 2 giây (mỗi lần `--no-stream` mất khoảng 1,8 giây); CPU % tính theo lõi | Có | `docker stats` dạng luồng hay mỗi ≥ 2 giây (mỗi lần `--no-stream` mất khoảng 1,8 giây); CPU % tính theo lõi | `run-results/` (PF-07, PF-09) |

## 4. Số liệu nghiệp vụ và NFR

| Ô | Giá trị | Bắt buộc | Ví dụ (QuickPizza) | Dùng ở đâu |
|---|---|---|---|---|
| Số liệu nghiệp vụ (lượt mỗi ngày, giờ cao điểm, tỉ trọng hành trình) và nguồn | Không có số thật: người duyệt đặt ở HITL #1, ghi là giả định (`qa-runs/quickpizza-recommendation/workload-model.md`) | Có | Không có số thật (hệ thống mẫu): người duyệt đặt, ghi là giả định | `workload-model.md` mục 1 (PF-01) |
| NFR đã có hay cần chốt; nguồn của ngưỡng | Chưa có: test-design đề xuất từ mốc 0,1 / 1 / 10 giây của Nielsen và ngân sách lỗi, người duyệt chốt ở HITL #1 (`nfr.csv`) | Có | Chưa có: đề xuất từ mốc thời gian phản hồi người dùng cảm nhận (0,1 / 1 / 10 giây), ghi là giả định của người duyệt | `nfr.csv` cột `source` |
| Ngân sách phút máy của đợt | 75–130 phút (Q5 ý f của `q-and-a.md`) | Có | Khoảng 75–130 phút (smoke, đối chứng, baseline ×3, stress, spike, soak, dựng lại) | `pre-flight.md`; kế hoạch test |

## 5. Tài khoản, bí mật, dữ liệu

| Ô | Giá trị | Bắt buộc | Ví dụ (QuickPizza) | Dùng ở đâu |
|---|---|---|---|---|
| Cách lấy token cho hành trình | `setup()` đăng ký người dùng mới rồi đăng nhập lấy token; header `Authorization: Token <16 ký tự>` | Có | `setup()` đăng ký người dùng mới rồi đăng nhập lấy token; header `Authorization: Token <16 ký tự>` | script hành trình; `summary.js` xoá token khỏi tóm tắt (PF-14) |
| Tên biến môi trường chứa mật khẩu / token (khi có tài khoản cố định) | Không có (tài khoản tự tạo, không bí mật) | Không | Không có (tài khoản tự tạo, không bí mật) | `.env.example`, `.env` |
| Cách đưa dữ liệu về gốc giữa các lần chạy | Xoá và dựng lại container ứng dụng, cơ sở dữ liệu kèm volume (khoảng 6 giây tới `/ready`) | Có | Xoá và dựng lại container ứng dụng, cơ sở dữ liệu kèm volume (khoảng 6 giây tới `/ready`) | PF-12 |

## 6. Người, repo, công cụ

| Ô | Giá trị | Bắt buộc | Ví dụ (QuickPizza) | Dùng ở đâu |
|---|---|---|---|---|
| Chủ đồ án; người duyệt HITL #0 → #3, pre-flight, commit / push | Chủ đồ án; đợt 2026-12-23 ủy quyền HITL #0 → #3 và pre-flight cho orchestrator, PM + QA xác nhận sau đợt | Có | Chủ đồ án | [pipeline-performance-k6.md](pipeline-performance-k6.md) mục 5.1 |
| Repo đích; công khai hay riêng tư | Công khai được (hệ thống mẫu, không dữ liệu thật) | Có | Công khai được (hệ thống mẫu, không dữ liệu thật) | C-41 |
| Tác giả commit | `MyHanhYuuki <87911349+MyHanhYuuki@users.noreply.github.com>` (git config của repo) | Có | Một tác giả cố định, email noreply của GitHub | `CLAUDE.md` của đồ án (C-37) |
| Công cụ quét bí mật trước commit (cài thêm phải hỏi, C-44) | Gitleaks bằng ảnh Docker ghim digest, trước commit cuối | Không | Gitleaks, hoặc chưa cài: ghi rủi ro | C-39 |

## 7. Sau khi phiếu điền xong

AI làm theo thứ tự, báo tiến độ sau mỗi mốc (C-27). Trước mục này: tiếp nhận `[0a]` và HITL #0 (gồm cho phép tải) đã chốt.

1. Kiểm phiếu: mọi ô Bắt buộc có giá trị, không chứa mật khẩu hay token (CK-KICKOFF-02, 03).
2. Copy kit (`kickoff-copy.mjs --topic=performance-k6`), kiểm bản copy (CK-KICKOFF-07 → 10).
3. Bước 0 theo [pipeline-performance-k6.md](pipeline-performance-k6.md) mục 4 (thẻ "Bước 0") và [tooling-performance-k6.md](tooling-performance-k6.md) mục 8.
4. `CLAUDE.md`, `docs/ai-log.md`, kế hoạch test (hai dòng hệ thống được test, ngân sách phút máy), requirement của feature đầu (CK-KICKOFF-12 → 17). NFR và mô hình tải không viết ở đây: test-design viết nháp ở bước 1, duyệt ở HITL #1.

## Nguồn

- Khung theo `setup-env-security-web-api.md` của kit; mục "Cho phép và phạm vi", máy tạo tải, số nghiệp vụ theo hướng dẫn PM v0.2 mục 2.2 (e) (bản lưu ở `reviews/`, chỉ ở kit).
- Hai dòng hệ thống được test: [doc-standard-core.md](doc-standard-core.md) mục 15 quy tắc 6.
- Ví dụ QuickPizza, PostgreSQL, k6: README, `docs/inject-errors.md`, `docs/metrics.md`, `docs/configure-database.md`, OpenAPI của QuickPizza tại tag v0.15.32; trang ảnh PostgreSQL; release notes k6 (đọc 2026-12-23, [sources-core.md](sources-core.md) mục 2.11); giá trị quan sát từ lần thử môi trường của topic 2026-12-23.
