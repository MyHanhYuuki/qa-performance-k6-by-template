# Tiếp nhận yêu cầu test: quickpizza-recommendation

Kiểm thử hiệu năng phía máy chủ của luồng gợi ý pizza (`POST /api/pizza`) của QuickPizza chạy cục bộ bằng Docker, theo topic `performance-k6`.

- **Người yêu cầu**: chủ đồ án, 2026-12-23
- **Topic**: `performance-k6` (lý do ở mục 3)
- **Trạng thái**: đã chốt
- **Chốt HITL #0**: ủy quyền cho orchestrator, xem bảng Cổng ủy quyền của q-and-a.md; Q1 chuyển HITL #1

## 1. Yêu cầu nguyên văn
> Kiểm thử hiệu năng luồng gợi ý pizza của QuickPizza (POST /api/pizza) chạy cục bộ bằng Docker, kèm tải nền đọc không chấm điểm; mục tiêu: biết hệ thống có đạt ngưỡng thời gian phản hồi và tỉ lệ lỗi ở tải mong đợi, chịu tải căng và đột biến ra sao, chạy lâu có suy giảm không.

## 2. Nguồn đã kiểm kê
| File / link | Loại | Ngày sửa | Liên quan | Mức đọc | Lý do |
|---|---|---|---|---|---|
| Lời yêu cầu (mục 1) | yêu cầu | 2026-12-23 | `POST /api/pizza`, tải nền đọc, bốn câu hỏi hiệu năng | đọc | Test basis duy nhất có chữ của người yêu cầu |
| https://github.com/grafana/quickpizza/blob/v0.15.32/README.md | README | tag v0.15.32 (2026-11-24) | Cách chạy cục bộ bằng Docker, cổng 3333, giấy phép Apache-2.0 | đọc | Cách dựng hệ thống, bản công khai |
| https://github.com/grafana/quickpizza/blob/v0.15.32/quickpizza-openapi.yaml | OpenAPI | tag v0.15.32 | `POST /api/pizza`, `GET /api/pizza/{id}`, `GET /api/ingredients/{type}`, `GET /api/quotes`, đăng ký, đăng nhập, header `Authorization: Token <16 ký tự>` | đọc | Đặc tả API của hành trình và tải nền |
| https://github.com/grafana/quickpizza/blob/v0.15.32/docs/inject-errors.md | tài liệu | tag v0.15.32 | Biến `QUICKPIZZA_DELAY_*`, `QUICKPIZZA_FAIL_RATE_*` làm chậm, làm lỗi có chủ đích | đọc | Cơ chế cho ca đối chứng (PF-05) |
| https://github.com/grafana/quickpizza/blob/v0.15.32/docs/metrics.md | tài liệu | tag v0.15.32 | Metric Prometheus ở `/metrics` | lướt | Số đo phía máy chủ (PF-09) |
| https://github.com/grafana/quickpizza/blob/v0.15.32/docs/configure-database.md | tài liệu | tag v0.15.32 | `QUICKPIZZA_DB` chọn PostgreSQL | lướt | Cơ sở dữ liệu thật thay SQLite trong bộ nhớ |
| `docs/qa-kit/setup-env-performance-k6.md` mục 1 → 5, cột "Ví dụ (QuickPizza)" | phiếu môi trường của topic | 2026-12-23 | Digest ảnh, giới hạn CPU / RAM, endpoint sức khoẻ, hành vi dữ liệu (trần 5 000 pizza) | đọc | Giá trị đã thử trên cùng phiên bản 0.15.32, ngày 2026-12-23 |
| Lệnh `docker image inspect` trên ảnh đã có ở máy | lệnh quản lý container | 2026-12-23 | Digest, ngày tạo, nhãn ảnh | đọc | Phiên bản không qua request tới đích (`docs/qa-kit/template-intake-core.md` mục "Cách dùng" ý 9) |
| Script k6 mẫu trong repo QuickPizza (thư mục `k6/` ở tag v0.15.32) | test cũ | tag v0.15.32 | Kịch bản tải mẫu của chính hệ thống | bỏ | Oracle và script độc lập với hệ thống (C-09); script mẫu không viết cho API của k6 2.x đã ghim |

## 3. Tóm tắt
| Ô | Giá trị | Nguồn | Trạng thái |
|---|---|---|---|
| Feature | `quickpizza-recommendation` | `docs/qa-kit/pipeline-performance-k6.md` mục 7 (`<hệ thống>-<hành trình>`, ví dụ trùng) | Giả định (AI đặt theo quy ước) |
| Topic | `performance-k6`; lý do: yêu cầu hỏi ngưỡng thời gian phản hồi, tỉ lệ lỗi, tải căng, đột biến, chạy lâu của một API HTTP chạy cục bộ bằng Docker; công cụ k6 trong Docker | lời yêu cầu; bảng loại test ở `docs/qa-kit/pipeline-performance-k6.md` mục 1, 2.4 | Xác nhận |
| Công cụ | k6 2.4.0 trong Docker (ảnh ghim digest), Node ≥ 22 cho script, Docker Compose | `docs/qa-kit/setup-env-performance-k6.md` mục 3; `docs/qa-kit/tooling-performance-k6.md` mục 1 | Xác nhận |
| Bản công khai để tham khảo | Repo nguồn https://github.com/grafana/quickpizza (Apache-2.0), bản phát hành 0.15.32; bản demo công khai không dùng làm đích | README của QuickPizza; PF-02 | Xác nhận |
| Môi trường chạy test | `http://127.0.0.1:3333` từ máy, `http://qp-app:3333` trong mạng Docker; loại test; riêng; lý do: tải chỉ vào môi trường riêng, dữ liệu dựng lại được, số đo không qua Internet | lời yêu cầu ("chạy cục bộ bằng Docker"); PF-02 | Xác nhận |
| Phiên bản hệ thống | QuickPizza 0.15.32: ảnh `ghcr.io/grafana/quickpizza-local@sha256:43c33138…0244` không có nhãn (`Labels` = `null`), tạo 2026-11-24T10:50:57Z khớp ngày phát hành 0.15.32; digest ở máy trùng digest của tag `0.15.32` ghi ở `docs/qa-kit/setup-env-performance-k6.md` mục 1 | `docker image inspect` (2026-12-23, chạy lại khi lập phiếu HITL #0) | Xác nhận (gián tiếp: đồ án không đọc registry, không gửi request tới đích) |
| Tài khoản | Không có tài khoản cố định: `setup()` đăng ký người dùng mới mỗi lần chạy rồi đăng nhập lấy token; không biến bí mật | `docs/qa-kit/setup-env-performance-k6.md` mục 5 | Giả định: đề xuất ở Q4 |

## 4. Nguồn spec
| Spec | Ở đâu | Định dạng, hệ thống | Cách đọc đề xuất | Người dùng đồng ý |
|---|---|---|---|---|
| Không có requirement hiệu năng, không có số nghiệp vụ | | | Ngưỡng và số nghiệp vụ là giả định của người duyệt có trích dẫn, chốt ở HITL #1 (PF-01) | có, 2026-12-23 (ủy quyền) |
| Đặc tả API | Repo công khai QuickPizza, tag v0.15.32 | OpenAPI YAML, Markdown | Đọc file công khai, không đăng nhập | có, 2026-12-23 (ủy quyền) |

## 5. Phạm vi
| Trong / ngoài | Mục | Nguồn |
|---|---|---|
| Trong | `POST /api/pizza` (gợi ý pizza, ghi cơ sở dữ liệu, cần token): thời gian phản hồi, tỉ lệ lỗi, check nội dung, chấm điểm theo NFR | lời yêu cầu |
| Trong | Tải nền đọc không chấm điểm: `GET /api/pizza/{id}`, `GET /api/ingredients/{type}`; `GET /api/quotes` làm canary. Giả định: tải nền chạy trong cùng iteration sau mỗi gợi ý (hai lần đọc mỗi gợi ý); tỉ trọng chốt ở HITL #1 | lời yêu cầu ("tải nền đọc không chấm điểm"); `docs/qa-kit/setup-env-performance-k6.md` mục 2 |
| Trong | Loại test: smoke, ca đối chứng, average-load (baseline ×3), stress, spike, soak (Giả định: 30 phút theo ngân sách phút máy, Q5 ý e) | lời yêu cầu (bốn câu hỏi); `docs/qa-kit/pipeline-performance-k6.md` mục 2.4 |
| Ngoài | Breakpoint (tìm giới hạn): yêu cầu không hỏi năng lực tối đa; chạy sau khi các loại khác có kết luận và chỉ khi người duyệt quyết (PF-02) | `docs/qa-kit/pipeline-performance-k6.md` mục 2.4 |
| Ngoài | Chấm sao, đăng ký và đăng nhập ngoài `setup()`, hành trình người dùng đầy đủ: ghi "chưa phủ" | `docs/qa-kit/setup-env-performance-k6.md` mục 2 |
| Ngoài | Hiệu năng trình duyệt, giao diện; bản demo công khai; tối ưu mã của QuickPizza | `docs/qa-kit/pipeline-performance-k6.md` mục 1 |

## 6. Đích được phép
| Đích (scheme://host:cổng) | Vai trò | Được tác động | Bằng chứng cho phép |
|---|---|---|---|
| `http://qp-app:3333` | đích test trong mạng Docker riêng (k6 gọi) | có (tạo tải) | chủ đồ án, ủy quyền HITL #0 cho orchestrator, 2026-12-23 |
| `http://127.0.0.1:3333` | cùng hệ thống từ máy chủ (`/ready`, `/metrics`, request đơn lẻ khám phá) | có (request đơn lẻ, không tạo tải từ máy chủ) | như trên |
| Bản demo công khai của QuickPizza | bên thứ ba | không | PF-02 |
| Registry ảnh, mọi host khác | bên thứ ba | không | C-47; dùng ảnh đã có ở máy |

- Bí danh loopback (khi có đích cục bộ): `localhost`, `127.0.0.1`, `::1` cùng cổng 3333 là một đích: có (đề xuất ở Q2)
- Ngân sách request khám phá: 50 request đơn lẻ (đề xuất ở Q3; API đã có đặc tả, chỉ cần kiểm cách xác thực và dạng phản hồi)
- Giới hạn request của lần chạy chính thức: không giới hạn số request cho đích loopback riêng; tải tối đa theo kịch bản đã duyệt ở HITL #2, Giả định: trần 100 iteration/s (Q5 ý d), vì lần thử 20 iteration/s trên cùng phiên bản dùng 21–38 % CPU của ứng dụng trên trần 200 % (`docs/qa-kit/tooling-performance-k6.md` mục 4), nên 100 iteration/s là ước tính ngoại suy, có thể sát trần CPU; xem lại ở HITL #2 nếu mô hình tải cần cao hơn

## 7. Ghi chú của người yêu cầu
| Mã | Nguyên văn | Loại | Kiểm ở đâu |
|---|---|---|---|
| RN-01 | "chạy cục bộ bằng Docker" | ràng buộc | Trước mỗi lần chạy: `check-target`, `qa-targets.json`, compose ghim digest |
| RN-02 | "kèm tải nền đọc không chấm điểm" | phạm vi | `scenarios.csv` (kịch bản có tải nền, không NFR trỏ tag `journey:background`) |
| RN-03 | "biết hệ thống có đạt ngưỡng thời gian phản hồi và tỉ lệ lỗi ở tải mong đợi" | trọng tâm | NFR độ trễ, tỉ lệ lỗi; average-load ×3 |
| RN-04 | "chịu tải căng và đột biến ra sao" | trọng tâm | stress, spike |
| RN-05 | "chạy lâu có suy giảm không" | trọng tâm | soak |

## 8. Xung đột
| Chủ đề | Nguồn 1 (file + mục, ngày) | Nguồn 2 (file + mục, ngày) | Giá trị tạm chọn | Câu hỏi | Blocking |
|---|---|---|---|---|---|
| Dạng header xác thực | `quickpizza-openapi.yaml` tag v0.15.32, mục `components.securitySchemes`: `Authorization: Token <16 ký tự>` | `docs/inject-errors.md` tag v0.15.32, các ví dụ `curl`: gửi chuỗi trần không có `Token ` | Theo OpenAPI (đặc tả API thắng README, ví dụ: `docs/qa-kit/pipeline-principles-core.md` mục 3.2); bước 0 thử cả hai bằng request đơn lẻ | – | không |

## 9. Giả định, rủi ro sơ bộ
- **Giả định**: không có số nghiệp vụ, không có NFR: số lượt mỗi ngày, giờ cao điểm, hệ số stress, spike và ngưỡng là giả định của người duyệt có nguồn trích dẫn (Q1, chốt ở HITL #1, PF-01).
- **Rủi ro sản phẩm**: `POST /api/pizza` ghi cơ sở dữ liệu và máy chủ tự xoá giữ 5 000 pizza bằng một câu xoá sau mỗi lần ghi, nên độ trễ có thể tăng theo lượng dữ liệu tích lại (soak, stress); một request ngoài sinh ít nhất hai request nội bộ (`docs/qa-kit/setup-env-performance-k6.md` mục 1; `docs/qa-kit/tooling-performance-k6.md` mục 6).
- **Rủi ro dự án**: k6 và hệ thống chạy cùng máy, tranh CPU (PF-09); máy có container khác không thuộc đồ án đang chạy (`docker ps` 2026-12-23: hai container), làm số đo dao động: không dừng hay sửa hai container đó khi chủ đồ án chưa đồng ý; pre-flight và `triage.md` ghi danh sách container đang chạy và CPU của chúng lúc chạy (Q5 ý h); ngưỡng do AI đề xuất dễ thành ngưỡng cho xanh (PF-01, PF-08). Không thấy câu ra lệnh lạ trong tài liệu (C-50).

## 10. Câu hỏi mở
- Q1 → Q5 ở `q-and-a.md` mục "Tiếp nhận" (blocking: Q1, Q2, Q5; Q1 là câu về oracle, chuyển HITL #1).

## 11. Nháp setup-env
| Ô của `setup-env-performance-k6.md` | Giá trị | Nguồn |
|---|---|---|
| Tên, phiên bản | QuickPizza 0.15.32 (ảnh không nhãn, digest trùng tag `0.15.32`) | mục 3 |
| Bản công khai để tham khảo | https://github.com/grafana/quickpizza (Apache-2.0); demo công khai không dùng | mục 3 |
| Môi trường chạy test | `http://127.0.0.1:3333`, `http://qp-app:3333`; riêng | mục 3 |
| Danh sách đích được phép | `http://qp-app:3333`, `http://127.0.0.1:3333`; bên thứ ba: không | mục 6 |
| Ảnh và digest | `ghcr.io/grafana/quickpizza-local@sha256:43c33138705e78ec26a0f057e0e6144663ddb7a82a66bb7a0083245965a70244`; `postgres@sha256:5bf055c7e002b432aea71501b03b09c53097f68e4456a87529efb48637fae579` (`postgres:18.7`) | `docker images --digests` 2026-12-23 |
| Cơ sở dữ liệu | Giả định: PostgreSQL qua `QUICKPIZZA_DB` thay SQLite trong bộ nhớ mặc định; lý do: đường ghi giống hệ thống thật | `docs/configure-database.md` của QuickPizza |
| Giới hạn CPU / RAM | Giả định: app `--cpus 2`, 512 MiB; db `--cpus 1`, 512 MiB; cổng chỉ `127.0.0.1`; lý do: giới hạn cố định để các lần chạy so được với nhau, ứng dụng không chiếm cả máy dùng chung với k6 | `docs/qa-kit/setup-env-performance-k6.md` mục 1 |
| Endpoint sức khoẻ, canary | `GET /ready`, `GET /api/quotes` | `docs/qa-kit/setup-env-performance-k6.md` mục 1 (quan sát 2026-12-23); kiểm lại ở bước 0 |
| Số đo phía máy chủ | `quickpizza_server_http_request_duration_seconds` ở `/metrics` | `docs/qa-kit/setup-env-performance-k6.md` mục 1 |
| Làm chậm, làm lỗi | `QUICKPIZZA_DELAY_RECOMMENDATIONS_API_PIZZA_POST`, `QUICKPIZZA_FAIL_RATE_RECOMMENDATIONS_API_PIZZA_POST` | `docs/inject-errors.md` |
| Máy tạo tải | Cùng máy; Docker báo 18 CPU, RAM máy ảo Docker 7,5 GiB (8 100 429 824 B); Docker Desktop, Engine 29.4.2, Compose v5.1.3 | `docker info` 2026-12-23 |
| k6 | `grafana/k6@sha256:d41bb79cd8de5a7ad619b53570e3712633e8bff0937010a5c6c57a4747e7a276` (2.4.0) | `docker images --digests` 2026-12-23 |
| Số nghiệp vụ, NFR | Thiếu (Q1) | lời yêu cầu không có số |
| Ngân sách phút máy | 75–130 phút (Q5 ý f) | `docs/qa-kit/setup-env-performance-k6.md` mục 4 |
| Người duyệt | Chủ đồ án; HITL #0 → #3, pre-flight ủy quyền cho orchestrator, PM + QA xác nhận sau đợt | quyết định của chủ đồ án cho đợt này |

## 12. Mục thêm của topic: cho phép tải
```
Cho phép tải: [chủ đồ án (ủy quyền orchestrator) | môi trường riêng: có | khung giờ: 2026-12-23 → 2026-12-30; soak 30 phút một lần, giờ ghi ở pre-flight; quá hạn thì HITL #0 bổ sung | tải tối đa: theo kịch bản đã duyệt ở HITL #2, trần 100 iteration/s (giả định, mục 6) | điều kiện dừng: canary tự dừng (lỗi ≥ 10 % hay p95 ≥ 1 s trên GET /api/quotes); dừng tay khi Docker lỗi, máy tạo tải bão hoà, hết khung giờ | người liên hệ: chủ đồ án]
Bản công khai để tham khảo: [https://github.com/grafana/quickpizza]; môi trường chạy test: [http://127.0.0.1:3333 và http://qp-app:3333, môi trường riêng dựng lại được, số đo không qua Internet]
Máy tạo tải: [Docker 18 CPU, RAM máy ảo Docker 7,5 GiB, cùng máy với hệ thống được test: có]
```

## Lịch sử thay đổi
| Ngày | Thay đổi | Lý do |
|---|---|---|
| 2026-12-23 | Tạo phiếu tiếp nhận | Bước `[0a]` |
| 2026-12-23 | Bỏ trỏ về kit, thêm nhãn `Giả định`, khung giờ tới 2026-12-30, nguồn cụ thể của xung đột | Review intake D-01 → D-05, B-01 |
| 2026-12-23 | Ghi mốc `Chốt HITL #0` theo ủy quyền | HITL #0 |
