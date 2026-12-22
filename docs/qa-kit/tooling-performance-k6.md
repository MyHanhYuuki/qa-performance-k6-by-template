# Công cụ và cấu trúc của đồ án kiểm thử hiệu năng bằng k6 (tooling-performance-k6)

Công nghệ ghim bản, cây thư mục, cách dựng môi trường, lệnh, hợp đồng script, khuôn file, bảng tra điểm nghẽn và việc cần chỉnh của code mẫu topic `performance-k6`.

- **Topic nền**: không có; code mẫu tự đủ, không có Playwright
- **Công cụ**: k6 2.4.0 trong Docker, Node ≥ 22 không có gói, Docker Compose
- **Hệ thống mẫu**: QuickPizza 0.15.32 + PostgreSQL 18.7 chạy cục bộ (phiếu [setup-env-performance-k6.md](setup-env-performance-k6.md))
- **Lần chạy thử**: 2026-12-23, smoke, ca đối chứng, load, kiểm âm (mục 4)

## Quy ước

- Lệnh, đường dẫn là của code mẫu; giá trị chỉ đúng với hệ thống mẫu ghi "Ví dụ (QuickPizza)".
- Đổi hợp đồng ở mục 4, 5 (tên file đầu ra, cột CSV, khoá JSON) là đổi số phụ của kit: sửa script, agent và máy kiểm cùng lúc.
- Số đo ở mục 4, 6 là của lần chạy thử của topic trên một máy; chúng minh họa cách đọc, không phải ngưỡng.

## 1. Công nghệ ghim bản

| Thành phần | Bản ghim | Giấy phép | Ghi chú |
|---|---|---|---|
| k6 | `grafana/k6:2.4.0`, digest `sha256:d41bb79cd8de5a7ad619b53570e3712633e8bff0937010a5c6c57a4747e7a276` | AGPL-3.0 | Chạy bằng Docker, không cài binary; mã thoát 99 khi threshold hỏng (mã nguồn v2.4.0, `errext/exitcodes`) |
| Hệ thống mẫu | `ghcr.io/grafana/quickpizza-local:0.15.32`, digest `sha256:43c33138705e78ec26a0f057e0e6144663ddb7a82a66bb7a0083245965a70244` | Apache-2.0 | Ảnh không có nhãn phiên bản; phiên bản xác nhận bằng digest của tag trên registry |
| Cơ sở dữ liệu | `postgres:18.7`, digest `sha256:5bf055c7e002b432aea71501b03b09c53097f68e4456a87529efb48637fae579` | PostgreSQL License (phần mềm PostgreSQL, trang giấy phép của postgresql.org, đọc 2026-12-23) | Cùng bản với compose của QuickPizza 0.15.32 |
| Node | ≥ 22 (CI dùng 24) | MIT | Script, máy kiểm, `node --test`; không có gói npm |
| Docker, Docker Compose | Docker Desktop hay Docker Engine có Docker Compose | | `env_file` dạng dài có `required: false` và mạng `internal: true` đã chạy với Docker Desktop 4.72.0 (Engine 29.4.2, Compose v5.1.3); bản Compose cũ hơn chưa thử |

- Không bundle hệ thống được test hay k6 vào đồ án: chỉ ghi tên ảnh, digest và link.
- Không dùng thư viện k6 tải lúc chạy (jslib): tóm tắt cuối lần chạy tự viết ở `k6/lib/summary.js`, để lần chạy không gửi request ra ngoài đích được phép.
- Output InfluxDB, Prometheus remote-write của k6 không dùng (bị đánh dấu bỏ dần ở 2.4.0); kết quả là file JSON trong repo.

## 2. Cấu trúc thư mục

- **Thư mục bỏ qua**: `node_modules`, `test-results` (lần chạy nháp, file tạm của k6, biến làm chậm của lần chạy)

```
docker-compose.yml        hệ thống được test, cơ sở dữ liệu, k6; ảnh ghim digest, giới hạn CPU / RAM
qa-targets.json           đích được phép (trong mạng Docker và từ máy chủ)
k6/
  journeys/<hành trình>.js  một file mỗi hành trình, mọi hình tải (vd pizza.js)
  lib/config.js           chặn đích, hình tải, kịch bản, threshold từ nfr.csv đã duyệt, canary
  lib/checks.js           check đọc nội dung trả về
  lib/data.js             dữ liệu dùng chung (SharedArray)
  lib/summary.js          tóm tắt JSON + Markdown, xoá setup_data
  lib/csv.js              đọc CSV
  data/                   dữ liệu của hành trình (không bí mật)
scripts/
  run-k6.mjs  check-k6.mjs  build-slo.mjs  check-docs.mjs  check-target.mjs  lint.mjs
  lib/stack.mjs           giá trị riêng của hệ thống được test
  lib/docker.mjs  lib/run-record.mjs
tests/unit/*.test.mjs     test đơn vị (node --test)
qa-runs/step0-smoke/       feature khung của bước 0: nfr.csv chỉ dòng tiêu đề, một kịch bản smoke không chấm điểm
qa-runs/<feature>/
  nfr.csv  scenarios.csv  workload-model.md  pre-flight.md  slo.md (sinh)
  run-results/run-<UTC>.json  run-<UTC>.md  run-<UTC>.log
test-results/k6-draft/<feature>/run-<UTC>.*   lần chạy nháp (không commit)
```

File chép từ topic khác (topic này không có topic nền nên chép phần chung nhỏ, ghi nguồn ở dòng đầu file):

| File của code mẫu | Chép từ | Sửa gì |
|---|---|---|
| `k6/lib/csv.js` | `web-api-playwright` `starter/scripts/lib/csv.mjs` | Đuôi `.js` để k6 và Node cùng nạp |
| `scripts/check-target.mjs` | `security-web-api` `starter/scripts/check-target.mjs` | Chú thích đầu file, mã quy tắc chỉ còn C-47 |

## 3. Dựng môi trường

Môi trường gồm ba container do `docker-compose.yml` khai: `qp-app` (hệ thống được test, `--cpus 2`, 512 MiB, cổng chỉ `127.0.0.1:3333`), `qp-db` (PostgreSQL, 1 CPU, 512 MiB, không mở cổng), `qp-k6` (k6, chỉ khởi động khi chạy). Ví dụ (QuickPizza).

- Hai mạng: `default` (ứng dụng, cơ sở dữ liệu, cổng ra máy chủ) và `sut` có `internal: true` (chỉ ứng dụng và k6). k6 chỉ nối `sut`, nên request của hành trình tới host khác hỏng ngay lúc chạy (lần thử: `qp-app` trả 200, `host.docker.internal` không phân giải được) (PF-02).

- `scripts/run-k6.mjs` tự dựng môi trường; không cần gõ lệnh Docker tay khi chạy.
- Cơ sở dữ liệu tin mọi kết nối trong mạng riêng (`POSTGRES_HOST_AUTH_METHOD=trust`), không mở cổng ra máy chủ, nên đồ án không lưu mật khẩu nào.
- Lần chạy chính thức bắt đầu từ môi trường dựng lại: mỗi `POST /api/pizza` ghi thêm dữ liệu, máy chủ tự xoá giữ 5 000 pizza bằng một câu xoá chạy sau mỗi lần ghi, nên lượng dữ liệu tích lại đổi độ trễ (PF-12).
- Docker có nhiều context: đặt biến `DOCKER_CONTEXT` của Docker CLI trước lệnh (vd `DOCKER_CONTEXT=default`), không sửa script.
- Git Bash trên Windows đổi đường dẫn trong tham số của container (`/work/...` thành đường dẫn Windows, k6 thoát 255): script gọi Docker từ Node không qua shell; lệnh Docker gõ tay trong Git Bash đặt `MSYS_NO_PATHCONV=1`.

Dựng lại môi trường bằng tay (cùng việc `run-k6.mjs --official` làm trước mỗi lần chạy chính thức):

```bash
docker compose down -v --remove-orphans     # xoá container và volume của app, db (dữ liệu về gốc)
docker compose up -d --wait db app          # dựng lại, chờ healthcheck của db
curl -s -o /dev/null -w "%{http_code}\n" http://127.0.0.1:3333/ready   # 200 khi sẵn sàng (lần thử: khoảng 6 s)
docker exec qp-db psql -U postgres -d quickpizza_db -tAc "select count(*) from pizzas"   # 3 dòng gốc
```

- Dọn sau đợt chạy: `docker compose down -v --remove-orphans` và `docker rm -f qp-k6`; ảnh giữ lại.
- Phiên bản hệ thống mẫu không đọc được từ nhãn ảnh: so digest đã ghim với `docker buildx imagetools inspect ghcr.io/grafana/quickpizza-local:0.15.32` (đọc registry, không gửi request tới đích).

## 4. Lệnh và hợp đồng script

| Việc | Lệnh | Ai chạy |
|---|---|---|
| Cài, kiểm cú pháp, test đơn vị | `npm ci`, `npm run lint`, `npm test` | mọi agent sửa code |
| Máy kiểm script và bảng tải | `npm run check:k6 [-- <feature>]` | script-gen-k6, qa-reviewer; `run-k6.mjs` tự gọi |
| Máy kiểm tài liệu | `npm run check:docs [-- <feature>]` (không tham số: mọi feature và tài liệu cấp repo) | mọi agent viết tài liệu, qa-reviewer |
| Kiểm đích trước request ngoài k6 | `node scripts/check-target.mjs <url> [...]` | mọi agent, trước `curl` |
| Lần chạy nháp | `npm run k6 -- <feature> --scn=SCN-xx --draft` | script-gen-k6 |
| Lần chạy chính thức | `npm run k6 -- <feature> --scn=SCN-xx --official [--role=baseline]` | chỉ executor-k6, sau `Duyệt pre-flight` |
| Ca đối chứng | `npm run k6 -- <feature> --scn=<SCN đối chứng> --official --control=NFR-n` | chỉ executor-k6 |
| Bảng SLO | `npm run slo -- <feature>` | orchestrator, sau mỗi lần chạy chính thức |

**`k6/lib/config.js`** (hành trình gọi `loadRun()`; máy kiểm và script chạy dùng cùng hàm):

- Đích `BASE_URL` phải có trong `qa-targets.json` (cùng luật với `check-target.mjs`, test đơn vị so hai bản); ngoài danh sách thì k6 dừng trước request đầu.
- Hình tải `SHAPE` chọn executor; số liệu lấy từ dòng `SCN-xx` của `scenarios.csv`; cột `executor` phải trùng executor của hình:

| `shape` | Executor | Số liệu dùng |
|---|---|---|
| `smoke` | `constant-vus` | `vus`, `duration`; nghỉ 1 s mỗi iteration |
| `load`, `soak` | `constant-arrival-rate` | `rate` iteration mỗi giây, `duration`, `vus` = cấp trước / tối đa |
| `ci` | `constant-arrival-rate` | như `load`, tối đa 60 s |
| `stress` | `ramping-arrival-rate` | tăng tới `rate` trong 20 % thời lượng, giữ 60 %, giảm 20 % |
| `spike` | `ramping-arrival-rate` | nền `rate / 10` 30 %, vọt lên `rate` trong 5 %, giữ 30 %, về nền 5 %, giữ 30 % |

- Threshold chỉ sinh từ dòng `nfr.csv` có `approved` = `yes` mà cột `nfr_ids` của kịch bản trỏ tới, và `load_type` của dòng đó chứa hình tải (hay `*`); dòng chưa duyệt, mã không có, hình không khớp thì dừng (PF-01, PF-08).
- Hai dòng NFR cùng metric và tag gộp vào một khoá, vì k6 bỏ qua khoá lặp mà không báo.
- Canary: scenario `canary` 1 VU gọi một endpoint rẻ (ví dụ (QuickPizza): `GET /api/quotes`) suốt lần chạy, threshold an toàn riêng `http_req_failed{scenario:canary}` `rate<0.1` và `http_req_duration{scenario:canary}` `p(95)<1000`, cả hai `abortOnFail` kèm `delayAbortEval: 10s` (PF-10); ngưỡng canary nằm trong code, không trong `nfr.csv`.
- Metric báo cáo không có NFR (vd `http_req_duration{journey:background}`, số iteration của kịch bản chính không tính canary) nhận danh sách threshold rỗng, không bao giờ hỏng.
- Tải thật: hình arrival-rate có threshold an toàn `dropped_iterations{scenario:<hình>}` `count<=<1 % số iteration kế hoạch>` (mã vết `load-delivery`, không phải NFR); vượt thì k6 thoát 99, kết cục `load-not-delivered`.
- Metric thời gian luôn ghi `count` (số mẫu) trong tóm tắt: threshold trên metric con theo tag không có mẫu nào vẫn đạt ở k6 (p95 của tập rỗng là 0), nên kết quả ghi số mẫu của từng threshold.
- `journey` của `nfr.csv`: tag `journey` của request; `dropped_iterations`, `iterations` chỉ mang tag `scenario`, nên dòng của hai metric này ghi `journey` = `*`.

**`k6/lib/checks.js`, `k6/lib/summary.js`**:

- Check đọc nội dung trả về (có `id`, `name`, danh sách không rỗng), không chỉ mã HTTP; check hỏng không đổi mã thoát của k6, nên `nfr.csv` có dòng metric `checks` (PF-05).
- `handleSummary` ghi `summary.json`, `summary.md` và một dòng ra màn hình; xoá `setup_data` (token của `setup()`), che chuỗi `Token …` / `Bearer …` (PF-14).

**`scripts/run-k6.mjs`**:

- Cờ bắt buộc, đúng một trong hai: `--official` (ghi `qa-runs/<feature>/run-results/`) hay `--draft` (ghi `test-results/k6-draft/<feature>/`).
- `--role=baseline` đánh dấu lần chạy baseline; mặc định `official`; `--control=NFR-n` là ca đối chứng (vai `control`).
- Lỗi có chủ đích của ca đối chứng: cột `notes` của kịch bản ghi `KHOÁ=GIÁ TRỊ` (ví dụ (QuickPizza): `QUICKPIZZA_DELAY_RECOMMENDATIONS_API_PIZZA_POST=500ms`, `QUICKPIZZA_FAIL_RATE_RECOMMENDATIONS_API_PIZZA_POST=20`); `--app-env=KHOÁ=GIÁ TRỊ` thêm hay ghi đè cho lần nháp. Chỉ nhận biến khớp mẫu ở `scripts/lib/stack.mjs`.
- Lần chạy chính thức có lỗi có chủ đích phải khai `--control`; `--control` không có lỗi có chủ đích thì dừng; NFR khai ở `--control` phải nằm trong `nfr_ids` của kịch bản.
- Kiểm trước Docker, dừng khi không đạt (mã thoát 2): `check-k6`, đích, digest của mọi ảnh trong `docker-compose.yml`, cấu hình k6 dựng được.
- Cổng của `--official` (mã thoát 2): nhãn `Chốt HITL #1` (`q-and-a.md`), `Chốt HITL #2` (`workload-model.md`) đã điền, thêm `Duyệt pre-flight` (`pre-flight.md`) khi hình khác `smoke` (cùng hàm `gateIssues` với `check-docs`); file quyết định lần chạy (`k6/`, `scripts/lib/`, `nfr.csv`, `scenarios.csv`, compose) đã commit.
- Thứ tự: `--official` thì `docker compose down -v` rồi `up --wait`; `--draft` dùng lại môi trường đang chạy (Compose dựng lại khi cấu hình đổi); chờ `/ready`; đếm dòng CSDL; lấy `/metrics`.
- k6 chạy trong container `qp-k6` trên mạng `sut`, project mount chỉ đọc ở `/work`; `docker stats` chế độ luồng suốt lần chạy (chờ k6 bằng `docker wait` không chặn, nên luồng được đọc và gắn giờ lúc nhận dòng); lấy `/metrics` lần nữa.
- Ra: `run-<UTC>.json` (khuôn ở mục 5), `run-<UTC>.md` (tóm tắt của k6), `run-<UTC>.log` (đầu ra của k6, có dòng `thresholds on metrics '…' have been crossed` khi hỏng); một dòng tóm tắt.
- Kết cục (`outcome`), xét theo thứ tự:

| Kết cục | Khi nào | Chấm NFR |
|---|---|---|
| `run-error` | Không có `summary.json`, hay k6 thoát khác 0 / 99 (lỗi script 107, đường dẫn 255, dừng tay 105…) | Không |
| `empty-metric` | Threshold của một NFR đo trên 0 mẫu (tag `journey` không có request nào) | Không |
| `canary-abort` | Threshold canary hỏng: hệ thống ngừng trả lời, lần chạy bị cắt | Không |
| `control-red-on-target` | Ca đối chứng thoát 99 và hỏng đúng threshold của NFR đã khai | Là ca đối chứng đỏ |
| `control-red-elsewhere`, `control-not-red` | Ca đối chứng không chứng minh được oracle của NFR đã khai | Không |
| `load-not-delivered` | Threshold an toàn của tải thật hỏng (bỏ quá 1 % iteration) | Không |
| `thresholds-ok`, `thresholds-failed` | Thoát 0, mọi threshold đạt; thoát 99 vì threshold của NFR | Có, khi lần chạy hợp lệ (`build-slo`) |

- Mã thoát của script: 0 khi kết cục `thresholds-ok` hay `control-red-on-target`; 1 khi `thresholds-failed`, ca đối chứng không đỏ đúng chỗ, `canary-abort`, `load-not-delivered`; 2 đầu vào sai hay cổng chưa mở; 3 lỗi chạy (Docker, hệ thống không sẵn sàng, `run-error`, `empty-metric`).
- `stats.coverage`: mỗi container có số mẫu, mẫu đầu, mẫu cuối và phần trăm thời gian lần chạy được phủ; dòng tóm tắt in số mẫu và độ phủ.

**`scripts/check-k6.mjs`** (mỗi luật có ca đỏ trong `tests/unit/checkers.test.mjs`; mã thoát 1 khi có lỗi):

- `K6-1` khoá lặp trong object threshold; `K6-2` threshold viết tay trong hành trình; `K6-3` kịch bản có ngưỡng không từ dòng `nfr.csv` đã duyệt (mã thiếu, chưa duyệt, `load_type` không khớp, đơn vị sai) hay hình tải, executor không khớp; `K6-4` hành trình gọi `check()` mà kịch bản không có threshold trên `checks`.
- `K6-5` URL trong code k6 hay `stack.mjs` ngoài `qa-targets.json` (URL có `${…}` kiểm phần trước `${` đầu tiên, host phải viết rõ; request có URL bắt đầu bằng biểu thức chỉ nhận biến đích `${BASE}`, `${run.baseUrl}`); `K6-6` `journey` của `nfr.csv` (khác `*`) không phải tag `journey` của hành trình nào.
- Cảnh báo: NFR đã duyệt mà không kịch bản nào chấm; kịch bản `nfr_ids` trống (tải nền không chấm điểm, chỉ ngưỡng canary).

**`scripts/build-slo.mjs`**: đọc `nfr.csv`, `scenarios.csv`, các `run-*.json` có `mode` `official`; ghi `slo.md` (không ghi khi `nfr.csv` chưa có dòng NFR). Lần chạy chỉ được tính khi hợp lệ, lần không tính ghi lý do ở bảng "Lần chạy":

- Kết cục `thresholds-ok` hay `thresholds-failed`; ca đối chứng chỉ khi `control-red-on-target`.
- Hình khác `smoke`, `ci` (hai hình này chứng minh script và cổng, không chấm NFR).
- Kịch bản chính chạy ≥ 95 % số iteration kế hoạch, bỏ ≤ 1 %, k6 chạy đủ thời lượng kế hoạch.
- `dirty` khác `true`; không bị loại bằng `--exclude`.
- Cùng dấu vân tay (`code_hash`, ảnh và digest, giới hạn container) với lần baseline hợp lệ mới nhất (PF-07).
- Threshold đo trên 0 mẫu không tính.

Loại một lần chạy có nhãn môi trường hay testware: `npm run slo -- <feature> --exclude=run-<UTC> --label=<generator-saturated | env-issue | script-issue | data-issue> --reason="<lý do kèm số đo>"` ghi trường `excluded` vào file kết quả; `threshold-breach`, `spec-gap` không loại được. Kết luận mỗi NFR, chỉ trên lần chạy hợp lệ:

- `N/A`: chưa lần chạy baseline hay chính thức hợp lệ nào chấm; không tính là đạt, bảng không in phần trăm.
- `đạt`: ≥ 3 lần chạy, mọi lần đạt, và có ca đối chứng hợp lệ đã làm đỏ threshold của NFR đó; một ca đối chứng tính cho mọi NFR đỏ trong lần đó (PF-04, PF-05).
- `chưa đủ bằng chứng`: mọi lần đạt nhưng dưới 3 lần hay chưa có ca đối chứng đỏ.
- `chưa kết luận`: hỏng ở 1–2 lần (chạy lại trước khi gọi là bug); `không đạt`: hỏng ở ≥ 3 lần.
- Dòng đầu `slo.md` ghi số lần tính, số lần không tính và các NFR đã duyệt chưa có ca đối chứng đỏ.

**`scripts/check-docs.mjs`** (kiểm của máy, không thay người soát):

- LF; link tương đối; email, đường dẫn máy; chữ hẹn theo bước (chỉ cảnh báo).
- Dòng tiêu đề và số cột của `nfr.csv`, `scenarios.csv`; mã `NFR-n`, `SCN-xx` đúng dạng, không lặp; `nfr_ids` trỏ mã có thật; `approved` là `yes`, `no` hay trống.
- Kết quả lần chạy không có `setup_data` hay token, `mode` là `official`.
- Cổng (nhãn đã điền, không còn `<…>`): `approved` = `yes` cần `- **Chốt HITL #1**:` ở `q-and-a.md`; lần chạy chính thức cần `- **Chốt HITL #2**:` của `workload-model.md`; lần chạy chính thức hình khác smoke cần `- **Duyệt pre-flight**:` của `pre-flight.md`.

**Lần chạy thử của topic** (2026-12-23, một máy Windows 11, Docker Desktop, 18 CPU; ví dụ (QuickPizza)):

| Lần chạy | Kịch bản | Kết quả |
|---|---|---|
| Smoke chính thức | `smoke`, 1 VU, 30 s | k6 thoát 0; 29 iteration kịch bản chính; p95 `POST /api/pizza` 100 ms; lúc đầu `pizzas` 3, `users` 103 |
| Ca đối chứng | `ci`, 10 iteration/s, 30 s, làm chậm `POST /api/pizza` 500 ms | k6 thoát **99**; hỏng đúng `http_req_duration{journey:pizza}` `p(95)<300` (đo 612 ms); kết cục `control-red-on-target` |
| Load (baseline) | `load`, 20 iteration/s, 1 phút, VU 10 / 50 | k6 thoát 0; 1 201 / 1 200 iteration, 0 bị bỏ; p95 113 ms; trung bình phía máy chủ 67 ms; CPU app 21–38 %, db 9–25 %, k6 0–9 % |
| Làm lỗi 20 % (nháp) | `ci`, `QUICKPIZZA_FAIL_RATE_RECOMMENDATIONS_API_PIZZA_POST=20` | k6 thoát 99; `checks{journey:pizza}` 0,89, `http_req_failed` 0,065 |
| Smoke bước 0 (nháp, vòng sửa) | `qa-runs/step0-smoke/` `SCN-01` | k6 thoát 0; 29 iteration; 180 mẫu `docker stats`, phủ 92 % lần chạy |
| Kiểm âm bước 0 (nháp, vòng sửa) | như trên, `--app-env=QUICKPIZZA_DELAY_COPY_API_QUOTES=2s` | k6 thoát 99 sau khoảng 10 s; canary p95 2 003 ms; kết cục `canary-abort`, script thoát 1 |
| Load (nháp, vòng sửa) | `load`, 20 iteration/s, 150 s, VU 10 / 50 | k6 thoát 0; 3 001 / 3 000 iteration, 0 bị bỏ; p95 108 ms trên 3 001 mẫu; trung bình phía máy chủ 61 ms; 299 mẫu `docker stats` mỗi container từ giây 2 tới giây 151 (phủ 98,6 %); CPU app trung vị 20 %, db 10 %, k6 4 % (tối đa 6,5 %) |
| Hai ca đối chứng (nháp, vòng sửa) | `load` 10 iteration/s, 30 s: VU 2 / 2 + làm chậm 500 ms; VU 5 / 20 + làm lỗi 20 % | Cả hai `control-red-on-target`: lần 1 hỏng NFR độ trễ (614 ms) và `dropped_iterations` (203 bị bỏ); lần 2 hỏng `checks{journey:pizza}` (0,88) |

## 5. Khuôn file

**`nfr.csv`** (PF-01; mỗi dòng một yêu cầu phi chức năng, người duyệt điền `approved` ở HITL #1):

```
id,journey,metric,stat,threshold,unit,load_type,source,approved
NFR-1,pizza,http_req_duration,p(95),<300,ms,load;soak,"giả định của người duyệt, Q3",yes
NFR-2,pizza,checks,rate,>99,%,*,"giả định của người duyệt, Q3",yes
NFR-3,*,dropped_iterations,count,<1,count,load,"ngân sách lỗi, Q4",yes
```

- `journey`: giá trị tag `journey` của request được chấm (`*` = mọi request); khoá threshold là `<metric>{journey:<journey>}`.
- `metric`, `stat`: Trend (`http_req_duration`, `http_req_waiting`, `iteration_duration`…) dùng `avg`, `min`, `med`, `max`, `p(N)`; Rate (`http_req_failed`, `checks`) dùng `rate`; Counter (`dropped_iterations`, `http_reqs`, `iterations`) dùng `count` hay `rate`.
- `threshold`: phép so và số (`<300`, `>99`); `unit`: `ms`, `s` cho thời gian, `%` hay `ratio` cho tỉ lệ, `count` cho đếm.
- `load_type`: hình tải áp dụng, nhiều hình cách bằng `;`, `*` = mọi hình; `source`: nguồn của số hay "giả định của người duyệt" kèm câu hỏi `Qn`; `approved`: `yes`, `no` hay trống (chưa duyệt).

**`scenarios.csv`** (mỗi dòng một kịch bản tải `SCN-xx`):

```
id,shape,executor,rate,duration,vus,nfr_ids,notes
SCN-01,smoke,constant-vus,,30s,1,NFR-2,smoke trước mọi lần chạy khác
SCN-02,load,constant-arrival-rate,20,5m,10/50,NFR-1;NFR-2;NFR-3,baseline (3 lần)
SCN-03,load,constant-arrival-rate,10,30s,2/2,NFR-1;NFR-2;NFR-3,ca đối chứng: QUICKPIZZA_DELAY_RECOMMENDATIONS_API_PIZZA_POST=500ms làm hỏng NFR-1 và NFR-3
SCN-04,load,constant-arrival-rate,10,30s,5/20,NFR-1;NFR-2;NFR-3,ca đối chứng: QUICKPIZZA_FAIL_RATE_RECOMMENDATIONS_API_PIZZA_POST=20 làm hỏng NFR-2
```

- `shape`: `smoke`, `load`, `stress`, `spike`, `soak`, `ci`; `executor` theo bảng ở mục 4; `rate`: iteration mỗi giây (trống với `smoke`); `duration`: `30s`, `5m`, `1h30m`.
- `vus`: `n` (cấp trước = tối đa) hay `cấp trước/tối đa`; `nfr_ids`: mã NFR cách bằng `;`, trống khi kịch bản là tải nền không chấm điểm.
- `notes`: mục đích; ca đối chứng ghi biến lỗi có chủ đích dạng `KHOÁ=GIÁ TRỊ` và NFR dự kiến đỏ.
- Ca đối chứng dùng hình có trong `load_type` của mọi NFR nó chấm (khuôn trên: `load`); mỗi NFR đã duyệt cần ≥ 1 ca đối chứng làm đỏ threshold của nó: độ trễ bằng biến làm chậm, `checks` và `http_req_failed` bằng biến làm lỗi, `dropped_iterations` bằng làm chậm kèm ít VU (khuôn trên: `SCN-03` làm đỏ NFR-1, NFR-3; `SCN-04` làm đỏ NFR-2; đã chạy thật, mục 4).

**`pre-flight.md`** (PF-10; người duyệt điền dòng cuối; `run-k6 --official` hình khác smoke dừng khi dòng đó chưa điền):

```
# Pre-flight của feature <feature>

Phiếu duyệt trước lần chạy chính thức lớn hơn smoke.

- **Mục tiêu**: <câu hỏi cần trả lời, NFR>
- **Kịch bản**: <SCN-xx, hình tải, số lần>
- **Khung giờ**: <ngày, giờ bắt đầu → kết thúc>
- **Ngân sách phút máy**: <số phút>
- **Tiêu chí dừng**: <canary tự dừng; dừng tay khi …>
- **Người liên hệ**: <tên, kênh>
- **Duyệt pre-flight**: <ngày, người duyệt, vai>
```

**`run-results/run-<UTC>.json`** (do `run-k6.mjs` ghi; rút gọn; số đo của lần load 150 s ở vòng sửa, `mode`, `role` ghi như lần baseline chính thức):

```
{
  "run_id": "run-20261222T190523Z", "mode": "official", "role": "baseline", "control_nfr": null,
  "feature": "pizza-recommend", "scenario": { "id": "SCN-02", "shape": "load", "executor_options": { "rate": 20, "duration": "150s", "preAllocatedVUs": 10, "maxVUs": 50 } },
  "started_at": "…", "finished_at": "…", "commit": "016072a", "dirty": false, "code_hash": "…",
  "images": { "app": { "ref": "ghcr.io/grafana/quickpizza-local@sha256:…", "local_digests": ["…"] }, "db": {}, "k6": {} },
  "env": { "k6": { "FEATURE": "…", "SCN": "SCN-02", "SHAPE": "load", "BASE_URL": "http://qp-app:3333", "RUN_ID": "…" }, "app": {} },
  "limits": { "qp-app": { "cpus": 2, "memory_mib": 512 }, "qp-db": { "cpus": 1, "memory_mib": 512 }, "qp-k6": { "cpus": null, "memory_mib": null } },
  "db_start": { "pizzas": 3, "pizza_to_ingredients": 12, "users": 103 },
  "stats": { "mode": "docker stats stream", "per_container": { "qp-app": { "samples": 299, "cpu_pct": { "min": 0, "median": 20.23, "max": 21.99 }, "mem_mib_max": 14.04 } },
             "coverage": { "qp-app": { "samples": 299, "first_ms": 2054, "last_ms": 151054, "coverage_pct": 98.6 } }, "samples": [["qp-app", 2054, 20.1, 11.6]] },
  "planned": { "vus_pre": 10, "vus_max": 50, "iterations": 3000, "seconds": 150 },
  "actual": { "iterations": 3151, "http_reqs": 9155, "dropped_iterations": 0, "main_iterations": 3001, "main_http_reqs": 9003, "main_dropped_iterations": 0, "vus_max": 11 },
  "thresholds": [{ "key": "http_req_duration{journey:pizza}", "expr": "p(95)<300", "ok": true, "nfr": "NFR-1", "value": 107.5951, "samples": 3001 },
                 { "key": "dropped_iterations{scenario:load}", "expr": "count<=30", "ok": true, "nfr": "load-delivery", "value": 0, "samples": null }],
  "metrics": { "http_req_duration{journey:pizza}": { "count": 3001, "med": 60.24, "p(95)": 107.6, "max": 114.81 } },
  "server": { "metric": "quickpizza_server_http_request_duration_seconds", "paths": { "/api/pizza": { "count": 3001, "mean_ms": 60.63, "buckets": {} } } },
  "k6_exit_code": 0, "k6_exit_meaning": "ok", "outcome": "thresholds-ok"
}
```

- `actual`: số của cả lần chạy và của kịch bản chính (`main_*`, không tính canary); `dropped_iterations` vắng trong tóm tắt của k6 thì ghi 0.
- `stats.samples`: `[container, mili giây từ lúc bắt đầu, CPU %, RAM MiB]`; CPU % tính theo một lõi (container 2 CPU có trần 200 %); `stats.coverage` cho biết mẫu có phủ cả lần chạy không.
- `thresholds[].samples`: số mẫu của metric (Trend: `count`, Rate: đạt + hỏng; Counter: `null`); 0 thì kết cục `empty-metric`.
- `excluded`: chỉ có khi lần chạy bị loại bằng `npm run slo -- … --exclude` (`label`, `reason`).
- `server`: hiệu histogram phía máy chủ trước / sau lần chạy theo đường dẫn; bucket thô nên phân vị phía máy chủ chỉ là khoảng.
- Không có khoá `setup_data`, không có token; `check-docs` báo lỗi khi gặp.

## 6. Bảng tra điểm nghẽn

Dùng khi một NFR hỏng hay số đo lệch baseline: mỗi giả thuyết cần dấu hiệu ở cả hai phía trước khi ghi (PF-09). Phía máy chủ ví dụ (QuickPizza): histogram `quickpizza_server_http_request_duration_seconds` theo nhãn `path` ở `/metrics` (hiệu trước / sau trong `run-<UTC>.json` mục `server`) và mẫu `docker stats` (mục `stats`).

| Giả thuyết | Dấu hiệu phía k6 | Dấu hiệu phía máy chủ | Cách xác nhận |
|---|---|---|---|
| Máy tạo tải bão hoà (`generator-saturated`) | `dropped_iterations` từ đầu lần chạy, `vus_max` chạm tối đa, `http_req_blocked` tăng | Thời gian phía máy chủ không đổi so với baseline | CPU của `qp-k6` gần trần; chạy lại với VU cấp trước nhiều hơn hay nhịp thấp hơn, độ trễ k6 trở về baseline |
| Hệ thống được test chậm đi | `dropped_iterations` giữa / cuối lần chạy, p95 và `iteration_duration` tăng | Trung bình phía máy chủ của cùng `path` tăng tương ứng | Hai phía tăng cùng lúc; CPU `qp-k6` thấp |
| Thiếu CPU của ứng dụng | p95 tăng theo nhịp | CPU `qp-app` gần trần giới hạn (`--cpus 2` = 200 %) | Nâng giới hạn CPU ở lần nháp, độ trễ giảm |
| Cơ sở dữ liệu chậm (dữ liệu tích lại, câu xoá giữ trần) | p95 tăng dần theo thời gian chạy | CPU `qp-db` tăng; thời gian `path` ghi dữ liệu (ví dụ (QuickPizza): `/api/internal/recommendations`) tăng | So `db_start`; chạy lại từ môi trường dựng lại; soak trước / sau khi bảng chạm trần |
| Lời gọi nội bộ nhiều tầng | Độ trễ của một request ngoài lớn hơn tổng hợp lý | Một request ngoài sinh nhiều request nội bộ (ví dụ (QuickPizza): `POST /api/pizza` gọi `token/authenticate` và `internal/recommendations`) | Đếm `count` theo `path` trong `server`; so tỉ lệ với số request phía k6 |
| Lỗi thay vì chậm | `http_req_failed`, `checks` hỏng; độ trễ có thể thấp bất thường | Nhãn `status` 5xx tăng ở histogram | Đọc `run-<UTC>.log`, đếm theo `status` |
| Môi trường không như ghi (`env-issue`) | Lần chạy lệch xa các lần cùng kịch bản | `limits`, `images`, `env.app` khác lần trước | So dấu vân tay hai lần chạy; dựng lại và chạy lại |

- Bảng chỉ gợi giả thuyết; kết luận "bug" theo luật lặp lại ≥ 3 lần (PF-04) và nhãn phân loại của pipeline.

## 7. Bảng công cụ của agent

Topic không có `mcp-performance-k6.md`: không agent nào dùng công cụ MCP; agent làm việc bằng công cụ tệp và lệnh `npm run …` ở mục 4.

| Agent | Công cụ MCP | Dùng để |
|---|---|---|
| test-design | Không có | Mô hình tải, `nfr.csv` từ tài liệu và câu trả lời |
| test-impl | Không có | `scenarios.csv`, dữ liệu test |
| script-gen-k6 | Không có | Viết hành trình, `npm run check:k6`, lần chạy nháp `--draft` |
| executor-k6 | Không có | Lần chạy chính thức `--official`, ca đối chứng, dựng lại môi trường |
| bug-reporter | Không có | Bug hiệu năng từ `run-<UTC>.json`, `slo.md` |
| qa-reviewer | Không có | Soát theo `CK-PF`, chạy máy kiểm |
| project-manager | Không có | Theo dõi giờ máy, tiến độ, báo cáo |

- Dòng `tools:` của agent không đổi lúc copy (lớp công cụ của topic rỗng); kiểm bằng `node tools/check-kit.mjs --project=<đồ án>` ở kit.

## 8. Code mẫu: việc cần chỉnh khi dùng hệ thống khác

- **Tên hệ thống cũ**: không có (hệ thống mẫu QuickPizza là hệ thống của topic, giá trị riêng gom ở các file dưới)

| File | Chỉnh gì | Vì sao |
|---|---|---|
| `qa-targets.json` | Đích đã duyệt ở HITL #0: địa chỉ trong mạng Docker (tên container) và từ máy chủ (`127.0.0.1:<cổng>`) | Mọi công cụ đọc cùng danh sách (C-47, PF-02) |
| `docker-compose.yml` | Dịch vụ, ảnh và digest (`docker image inspect`), biến, giới hạn CPU / RAM, healthcheck, cổng chỉ `127.0.0.1` | Môi trường lặp lại được, ghi vào bảng tương đương môi trường (PF-07) |
| `scripts/lib/stack.mjs` | Tên dịch vụ, container, URL, đường dẫn sẵn sàng, metric phía máy chủ và đường dẫn, bảng đếm dòng, mẫu biến lỗi có chủ đích, file hành trình | Giá trị riêng của hệ thống ở một chỗ |
| `k6/journeys/pizza.js` | Viết hành trình của hệ thống mới (đổi tên file, sửa `journey` ở `stack.mjs`): `setup()` lấy tài khoản thật, tag `journey`, endpoint canary rẻ | Hành trình từ mô hình tải đã duyệt (PF-01) |
| `k6/lib/checks.js`, `k6/data/` | Trường của API mới, dữ liệu theo phân bố | Check đọc nội dung (PF-05), dữ liệu đại diện (PF-03) |
| `k6/lib/config.js` | Chỉ khi cần metric chưa hỗ trợ hay đổi ngưỡng an toàn của canary | Ngưỡng của NFR vẫn chỉ từ `nfr.csv` |
| Còn lại (`run-k6.mjs`, máy kiểm, `summary.js`, test đơn vị) | Không chỉnh | Máy kiểm của quy tắc |

- Phải tự tạo: `qa-runs/<feature>/nfr.csv`, `scenarios.csv`, `workload-model.md`, `pre-flight.md`; ca đối chứng là một kịch bản riêng.
- `qa-runs/step0-smoke/` là feature khung của bước 0 (smoke nháp không chấm điểm, kiểm âm bằng làm chậm canary); với hệ thống khác, đổi biến làm chậm canary ở lệnh kiểm âm theo hệ thống, xoá thư mục khi feature thật có kịch bản smoke.
- Hệ thống không có biến làm chậm, làm lỗi sẵn: ca đối chứng dùng proxy làm chậm đặt giữa k6 và hệ thống (dịch vụ thêm vào `docker-compose.yml`, ngoài code mẫu), biến của proxy khai ở `appEnvAllowed` của `stack.mjs`; ghi cách đã dùng ở `pre-flight.md`. Ngưỡng không bao giờ được hạ để có ca đỏ (PF-08).

## 9. Nâng k6

- Đọc ghi chú phát hành từ bản đang ghim tới bản mới (thay đổi phá vỡ, executor, tùy chọn tóm tắt, mã thoát); k6 v2 đã bỏ `--no-summary` (dùng `--summary-mode=disabled`) và executor `externally-controlled`.
- Kéo ảnh mới, ghi digest mới vào `docker-compose.yml` và bảng ở mục 1.
- Chạy lại `npm test`, smoke nháp và ca đối chứng: ca đối chứng phải vẫn thoát 99 đúng threshold trước khi lần chạy chính thức dùng bản mới; số đo trước / sau nâng không so trực tiếp, baseline chạy lại.

## Nguồn

- k6: O tài liệu `latest` (thresholds, checks, executors, metrics, custom summary, test types; đọc 2026-12-23), mã nguồn v2.4.0 `errext/exitcodes/codes.go`, ghi chú phát hành v2.0.0 → v2.4.0 ([sources-core.md](sources-core.md) mục 2).
- QuickPizza: O README, `docs/inject-errors.md`, `docs/metrics.md`, `docs/configure-database.md`, `quickpizza-openapi.yaml` tại tag v0.15.32.
- Số đo, lệnh, bẫy đường dẫn Git Bash, hành vi `docker stats`, mạng `internal`: lần thăm dò môi trường, lần chạy thử và lần chạy của vòng sửa sau soát (2026-12-23), chưa qua đồ án thật (Khuyến nghị).
- Giấy phép PostgreSQL: O trang giấy phép của postgresql.org (đọc 2026-12-23).
