# CLAUDE.md: qa-performance-k6-by-template

Đồ án kiểm thử hiệu năng phía máy chủ của luồng gợi ý pizza QuickPizza chạy cục bộ, bằng k6 trong Docker, với pipeline AI agent.

- **Phiên bản kit**: v0.2.0-dev+f6bfd6e
- **Topic**: performance-k6 (không có topic nền)
- **Bản công khai để tham khảo**: QuickPizza, repo nguồn https://github.com/grafana/quickpizza (Apache-2.0), bản 0.15.32; bản demo công khai không phải đích
- **Môi trường chạy test**: `http://127.0.0.1:3333` (từ máy), `http://qp-app:3333` (trong mạng Docker riêng); container riêng dựng bằng `docker-compose.yml`, ảnh ghim digest; lý do: tải chỉ vào môi trường riêng, dữ liệu dựng lại được (`docs/he-thong-duoc-test.md`)
- **Người duyệt**: chủ đồ án ở mọi cổng HITL, pre-flight và quyết priority; đợt 2026-12-23 ủy quyền HITL #0 → #3 và pre-flight cho orchestrator (bảng "Cổng ủy quyền" của `q-and-a.md`)

## Đọc trước
1. `CLAUDE.md` này.
2. `docs/qa-kit/rules-core.md`, rồi `docs/qa-kit/rules-performance-k6.md`.
3. `docs/qa-kit/pipeline-principles-core.md`, rồi `docs/qa-kit/pipeline-performance-k6.md`.
4. `docs/qa-kit/lessons-learned-core.md`, rồi `docs/qa-kit/lessons-learned-performance-k6.md`.
5. `docs/qa-kit/doc-standard-core.md`.
6. Khi cần: `tooling-performance-k6.md`, `glossary-*`, `template-*`, `sources-core.md` trong `docs/qa-kit/`; bản đồ `docs/qa-kit/README.md`, rồi `readme-*.md`.

Hai file nói khác nhau: theo thứ tự hiệu lực ở `docs/qa-kit/rules-core.md` mục 1 (rules, rồi pipeline, rồi orchestrator, rồi agent).

## Cấu trúc
- Tài liệu kit: `docs/qa-kit/` (bản đồ: `docs/qa-kit/README.md`); phiếu môi trường đã điền: `docs/qa-kit/setup-env-performance-k6.md`
- Agent: `.claude/agents/`; lệnh: `.claude/commands/qa-orchestrator.md`
- Hệ thống được test: `docker-compose.yml`, `qa-targets.json`, `docs/he-thong-duoc-test.md`; kế hoạch test: `docs/ke-hoach-kiem-thu.md`; nhật ký AI: `docs/ai-log.md`
- Hành trình k6: `k6/journeys/pizza.js`; thư viện: `k6/lib/`; dữ liệu: `k6/data/`; script: `scripts/`; test đơn vị: `tests/unit/`
- Kết quả feature: `qa-runs/<feature>/` (`intake.md`, `q-and-a.md`, `requirement/`, `spec-review.md`, `nfr.csv`, `workload-model.md`, `scenarios.csv`, `test-data.md`, `pre-flight.md`, `triage.md`, `defects.md`, `slo.md`, `run-results/`, `reviews/`, `session-notes.md` khi chuyển phiên)
- Review cấp repo: `reviews/` (kế hoạch, hoàn tất), `reviews/pm/` (project-manager)

## Lệnh
- Docker: đặt `DOCKER_CONTEXT=default`; lệnh Docker gõ tay trong Git Bash thêm `MSYS_NO_PATHCONV=1`.
- `npm ci`, `npm run lint`, `npm test`, `npm run check:k6`, `npm run check:docs`
- Kiểm đích trước mọi request ngoài k6: `node scripts/check-target.mjs <url>`
- Lần chạy nháp: `npm run k6 -- <feature> --scn=SCN-xx --draft` (ghi `test-results/k6-draft/`)
- Lần chạy chính thức: `npm run k6 -- <feature> --scn=SCN-xx --official`; baseline thêm `--role=baseline`; ca đối chứng thêm `--control=NFR-n`. Cần nhãn `Chốt HITL #1`, `Chốt HITL #2`, `Duyệt pre-flight` (hình khác smoke) và file quyết định lần chạy đã commit.
- Bảng SLO: `npm run slo -- <feature>`; loại một lần chạy: `npm run slo -- <feature> --exclude=run-<UTC> --label=<nhãn> --reason="<lý do>"`
- Dọn môi trường sau đợt: `docker compose down -v --remove-orphans`, `docker rm -f qp-k6` (giữ ảnh).

## Bắt đầu chức năng mới
- Yêu cầu test mới: chạy tiếp nhận `[0a]` trước; không gửi request tới hệ thống khi `intake.md` chưa có `Chốt HITL #0` (`docs/qa-kit/pipeline-principles-core.md` mục 3.2).
- Đặt tên `<feature>` theo `docs/qa-kit/pipeline-performance-k6.md` mục 7 (`<hệ thống>-<hành trình>`).
- Số `BUG-xx` trống tiếp theo: BUG-01; câu hỏi `Qn` chạy tiếp số giữa các feature.
- Ngưỡng chỉ từ dòng `nfr.csv` đã duyệt; không đặt, nới hay xoá threshold trong script (PF-01, PF-08).

## Xử lý phát hiện review, báo tiến độ, tài liệu
Theo `docs/qa-kit/rules-core.md` C-24 đến C-34 (ngôn ngữ tài liệu: tiếng Việt).

## Git
- Hỏi chủ đồ án trước mỗi push (C-35); commit cục bộ ở các mốc.
- Tác giả commit: `MyHanhYuuki <87911349+MyHanhYuuki@users.noreply.github.com>` (git config của repo); không thêm dòng `Co-Authored-By` (C-37).
- Nhánh chính: main; CI `.github/workflows/checks.yml` không tạo tải (lint, test đơn vị, `check:k6`, `check:docs`, `slo.md` khớp bản đã commit).
