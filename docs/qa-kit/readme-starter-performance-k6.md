# Code mẫu của topic performance-k6

Hành trình k6, máy kiểm, script chạy và bảng SLO của topic hiệu năng, đã chạy thử trên QuickPizza cục bộ.

- **Đích khi copy**: gốc repo đồ án; README này thành `docs/qa-kit/readme-starter-performance-k6.md`
- **Gói**: không có; cần Node ≥ 22 và Docker
- **Chạy được ngay**: `npm ci`, `npm run lint`, `npm test`, `npm run check:k6`, `npm run check:docs`
- **Cần chỉnh**: theo `tooling-performance-k6.md` mục 8

## Mục tiêu

- Một file hành trình cho mọi hình tải; số liệu từ `scenarios.csv`, ngưỡng chỉ từ dòng đã duyệt của `nfr.csv`, nên script không tự đặt ngưỡng.
- Mỗi lần chạy chính thức dựng lại môi trường và ghi đủ dấu vân tay để lặp lại được; bảng SLO sinh từ các lần chạy, CI kiểm bảng khớp bản đã commit.
- Quy ước link: README này được copy sang `docs/qa-kit/`, còn code mẫu vào gốc repo, nên mọi tên file ghi trong dấu `…`, không làm link.

## File

| File | Là gì | Dùng khi nào | Ai đọc, ai ghi | Chỉnh cho hệ thống mới |
|---|---|---|---|---|
| `.gitattributes` | Lưu văn bản LF ở mọi máy (`* text=auto eol=lf`) | Copy cùng code mẫu (file ẩn), trước commit đầu | Người dựng dự án | Không |
| `.gitignore` | Không commit gói, `.env`, thư mục `test-results/` (lần chạy nháp, file tạm của k6) | Copy cùng code mẫu, trước commit đầu | Người dựng dự án | Thêm dòng cho thư mục riêng |
| `.github/workflows/checks.yml` | CI không tạo tải: `lint`, test đơn vị, `check:k6`, `check:docs`, bảng SLO dựng lại phải khớp bản đã commit; quyền chỉ đọc, action ghim SHA | Mỗi push lên `main`, mỗi pull request | Người dựng dự án | Nhánh chính khác `main`; SHA của action khi nâng |
| `package.json` | Lệnh npm (`k6`, `slo`, `check:k6`, `check:docs`, `check:target`, `lint`, `test`); `"type": "module"` | Mọi lệnh `npm run …` | Mọi agent chạy lệnh | `name` do `kickoff-copy.mjs --name` đặt |
| `package-lock.json` | Lockfile không có gói, cho `npm ci` | Bước 0, CI | npm | `name` đặt cùng `package.json` |
| `qa-targets.json` | Đích được phép `scheme://host:cổng` (trong mạng Docker và từ máy chủ), bí danh loopback | Sau HITL #0; mọi lần chạy | Người dựng dự án ghi; `config.js`, `check-target.mjs`, `check-k6.mjs`, `run-k6.mjs` đọc | Đích đã duyệt ở phiếu setup-env |
| `docker-compose.yml` | QuickPizza, PostgreSQL (không mật khẩu, không mở cổng), k6; ảnh ghim digest, giới hạn CPU / RAM, cổng chỉ `127.0.0.1`; k6 chỉ nối mạng `sut` (`internal: true`) chung với ứng dụng; file biến làm chậm không bắt buộc | `run-k6.mjs` gọi | executor-k6 | Dịch vụ, ảnh, digest, giới hạn của hệ thống mới |
| `k6/journeys/pizza.js` | Hành trình gợi ý pizza: `setup()` tạo người dùng và đăng nhập, `POST /api/pizza` chấm điểm, đọc nền không chấm, canary `GET /api/quotes`, `handleSummary` | Mọi lần chạy k6 | script-gen-k6 viết; executor-k6 chạy | Viết hành trình của hệ thống mới, giữ khung |
| `k6/lib/config.js` | Chặn đích, hình tải `SHAPE` → executor, kịch bản từ `scenarios.csv`, threshold từ `nfr.csv` đã duyệt, canary có `abortOnFail` + `delayAbortEval` | Hành trình, máy kiểm, script chạy cùng dùng | script-gen-k6 | Metric mới chưa hỗ trợ |
| `k6/lib/checks.js` | Check đọc nội dung trả về (không chỉ mã HTTP) | Hành trình gọi qua `check()` | script-gen-k6 | Trường của API mới |
| `k6/lib/data.js` | Dữ liệu dùng chung mọi VU (`SharedArray`) | Hành trình | script-gen-k6 | Tên file dữ liệu |
| `k6/lib/summary.js` | Tóm tắt cuối lần chạy ra JSON + Markdown tự viết (không tải jslib), xoá `setup_data`, che header xác thực | `handleSummary` của hành trình | Script | Không |
| `k6/lib/csv.js` | Đọc CSV (chép từ code mẫu web, ghi nguồn ở đầu file) | `config.js`, máy kiểm | Script | Không |
| `k6/data/restrictions.json` | Thân request của hành trình mẫu (ràng buộc gợi ý pizza) | `data.js` | script-gen-k6 | Dữ liệu của hệ thống mới |
| `scripts/run-k6.mjs` | Một lần chạy: máy kiểm, chặn đích, digest, cổng của người và cây làm việc sạch (chính thức), dựng lại môi trường (chính thức), k6 trong Docker, mẫu `docker stats` suốt lần chạy kèm độ phủ, số dòng CSDL lúc đầu, histogram phía máy chủ, kết cục; ghi `run-<UTC>.json`, `.md`, `.log` | Smoke, ca đối chứng, baseline, stress, spike, soak | executor-k6 (chính thức), script-gen-k6 (nháp) | Không (giá trị riêng ở `stack.mjs`) |
| `scripts/check-k6.mjs` | Máy kiểm tĩnh: khoá threshold lặp, threshold viết tay, ngưỡng không từ `nfr.csv` đã duyệt, check thiếu threshold, URL ngoài danh sách đích (kể cả URL có `${…}`), `journey` của `nfr.csv` không có trong hành trình | Trước mỗi lần chạy (`run-k6.mjs` gọi), CI | script-gen-k6, qa-reviewer | Không |
| `scripts/build-slo.mjs` | Sinh `slo.md`: NFR → kịch bản → lần chạy hợp lệ (kết cục, tải thật, dấu vân tay) → min / trung vị / max → kết luận; N/A khi chưa đo; `--exclude` loại một lần chạy có nhãn và lý do | Sau mỗi lần chạy chính thức, CI | orchestrator, bug-reporter | Không |
| `scripts/check-docs.mjs` | Máy kiểm tài liệu: LF, link, khuôn CSV, mã `NFR-n` / `SCN-xx`, kết quả không lộ token, nhãn `Chốt HITL #1`, `#2`, `Duyệt pre-flight` đã điền (hàm `gateIssues` dùng chung với `run-k6.mjs`), riêng tư, chữ hẹn theo bước | Trước mỗi lượt soát, CI | Mọi agent viết tài liệu, qa-reviewer | Không |
| `scripts/check-target.mjs` | Máy kiểm đích (chép từ code mẫu bảo mật, ghi nguồn ở đầu file); mã thoát 0 / 1 / 2 | Trước mọi request ngoài k6 (`curl`) | Mọi agent | Không |
| `scripts/lint.mjs` | `node --check` mọi script, module k6, test; file phải LF | `npm run lint`, CI | Script | Không |
| `scripts/lib/stack.mjs` | Giá trị riêng của hệ thống được test: dịch vụ, container, URL, metric phía máy chủ, bảng đếm dòng, biến làm chậm được phép | `run-k6.mjs` đọc | Người dựng dự án | Toàn bộ giá trị |
| `scripts/lib/docker.mjs` | Gọi Docker không qua shell (có bản không chặn cho `docker wait`), đọc ảnh của compose, mẫu `docker stats` chế độ luồng gắn giờ lúc nhận, độ phủ của mẫu, giới hạn container | `run-k6.mjs` | Script | Không |
| `scripts/lib/run-record.mjs` | Mã lần chạy, `code_hash`, nghĩa mã thoát k6, hiệu histogram phía máy chủ, giá trị đo và số mẫu của từng threshold, kết cục lần chạy | `run-k6.mjs`, test | Script | Không |
| `tests/unit/config.test.mjs` | Test chặn đích (cùng luật với `check-target.mjs`), hình tải, threshold từ NFR đã duyệt, canary, threshold an toàn của tải thật | `npm test` | Máy | Không |
| `tests/unit/checks-summary.test.mjs` | Test check đọc nội dung; tóm tắt không chứa token, `dropped_iterations` vắng là 0 | `npm test` | Máy | Không |
| `tests/unit/checkers.test.mjs` | Ca đỏ cho từng luật của `check-k6.mjs`, `check-docs.mjs` (gồm cổng chưa điền, URL có `${…}`, `journey` gõ sai) | `npm test` | Máy | Không |
| `tests/unit/run.test.mjs` | Tham số `run-k6.mjs`, digest của compose, mẫu `docker stats` với tiến trình con giả, kết cục, bảng SLO với ca đỏ của từng loại lần chạy không hợp lệ, máy kiểm đích | `npm test` | Máy | Không |
| `qa-runs/step0-smoke/nfr.csv` | Feature khung của bước 0: chỉ dòng tiêu đề, không NFR | Smoke nháp, kiểm âm ở bước 0 | orchestrator | Xoá thư mục khi feature thật có kịch bản smoke |
| `qa-runs/step0-smoke/scenarios.csv` | Một kịch bản smoke 30 s không chấm điểm (chỉ ngưỡng canary) | `npm run k6 -- step0-smoke --scn=SCN-01 --draft` | orchestrator | Như trên |

## Liên hệ với thư mục khác

- Sau khi copy: file trong bảng nằm ở gốc repo đồ án; README này là `docs/qa-kit/readme-starter-performance-k6.md`; tài liệu nhắc dưới đây nằm ở `docs/qa-kit/`.
- `tooling-performance-k6.md`: dựng môi trường (mục 3), lệnh và hợp đồng script (mục 4), khuôn file (mục 5), bảng tra điểm nghẽn (mục 6), việc cần chỉnh (mục 8).
- `rules-performance-k6.md`: quy tắc mà script thực thi (ngưỡng là oracle, ca đối chứng đỏ được, dấu vân tay môi trường, tóm tắt không chứa bí mật).
- Agent dùng script: script-gen-k6 (hành trình, lần chạy nháp), executor-k6 (lần chạy chính thức), orchestrator (bảng SLO), mọi agent viết tài liệu (máy kiểm).

## Ghi chú

- Hệ thống mẫu không đi kèm: ảnh `ghcr.io/grafana/quickpizza-local` (Apache-2.0, https://github.com/grafana/quickpizza), `postgres` và `grafana/k6` (AGPL-3.0, https://github.com/grafana/k6), ghim digest ở `docker-compose.yml`.
- Hành trình mẫu tự viết từ tài liệu API của hệ thống, không dựa script k6 mẫu của hệ thống đó.
- Hai file chép từ topic khác (`k6/lib/csv.js`, `scripts/check-target.mjs`) ghi nguồn `<topic>@<commit>` ở dòng đầu; topic này không có topic nền nên không nhận code Playwright.
