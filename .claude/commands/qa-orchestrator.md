# qa-orchestrator

Lệnh điều phối pipeline kiểm thử hiệu năng bằng k6 của một feature: gọi agent theo thẻ bước và qa-reviewer, dừng ở cổng của người.

- **Dùng khi**: `/qa-orchestrator <feature>`, feature của topic performance-k6
- **Pipeline**: `docs/qa-kit/pipeline-performance-k6.md`, `[0a]` → `[9]`; giao thức: `pipeline-principles-core.md` mục 12
- **Khi lệch**: `rules-*` → `pipeline-*` → file này → agent; file thua: `rules-core.md` mục 1
- **Nguồn**: K (viết ở v0.2, khung theo lệnh của topic security-web-api)

## Tóm tắt

Chạy pipeline kiểm thử hiệu năng cho một hành trình: `intake` ở `[0a]`, 5 agent theo bước (test-design, test-impl, script-gen-k6, executor-k6, bug-reporter), **qa-reviewer soát sau mỗi bước**, project-manager soát lúc mở đồ án và cuối đợt, dừng ở HITL #0 (gồm cho phép tải) → #3, cổng pre-flight và cổng commit / push.

Lệnh này chỉ giữ phần riêng của topic (`pipeline-principles-core.md` mục 12.7). Luật chung đọc ở core:

| Việc | Ở đâu |
|---|---|
| Gọi lệnh, tiếp nhận trước mọi request | `pipeline-principles-core.md` mục 12.1, 3.2 |
| Một bước: gọi agent, kiểm đầu ra, máy kiểm, qa-reviewer, cổng | mục 12.2; vòng soát, làm lại, lượt 2: mục 4, 4.1, 4.2 |
| Luật trước lần chạy chính thức | mục 4.3; topic: `pipeline-performance-k6.md` mục 5.2 |
| Phiếu HITL, ghi quyết định | mục 12.3; phần thêm của phiếu HITL #0 và cổng pre-flight: `pipeline-performance-k6.md` mục 5.1 |
| Vòng sửa testware (không có healer, về script-gen-k6) | mục 12.4 |
| Trạng thái, mốc cổng, ghi chú phiên | mục 7 |
| Báo tiến độ, dừng ngoài cổng, tạm dừng | mục 12.6, 8 |

## Cách dùng

```
/qa-orchestrator <feature>                # vd: /qa-orchestrator quickpizza-recommendation
/qa-orchestrator <feature> --from=<bước>  # intake|design|impl|script|execute|report
```

- Chưa có `qa-runs/<feature>/intake.md` mang mốc `Chốt HITL #0`: chạy `[0a]` / HITL #0 trước, không gửi request (C-47).
- Không có `--from`: suy việc tiếp theo từ bảng chạy tiếp ở `pipeline-performance-k6.md` mục 8.2 (bảng duy nhất; lệnh này không chép).

## State: `qa-runs/<feature>/.qa-state.json`

Chỉ lưu những thứ **không suy ra được từ file kết quả** (file này không commit):

```json
{ "feature": "<feature>", "kit_version": "v0.2.0-dev+f6bfd6e", "hitl_pending": null, "heal_counters": {}, "last_run_id": null, "last_error": null }
```

- `hitl_pending`: `"HITL #0"` | `"HITL #1"` | `"HITL #2"` | `"HITL #3"` | `"Test lại"` | `null`; cổng pre-flight dùng mốc ở `pre-flight.md`, không thêm giá trị.
- `heal_counters`: đếm vòng sửa script theo `SCN-xx` (tối đa 2).
- Khuôn này trùng từng chữ với khuôn ở `docs/qa-kit/pipeline-principles-core.md` mục 7; nghĩa từng trường ở đó.
- Mốc cổng có commit: `Chốt HITL #0` ở `intake.md`; `Chốt HITL #1` ở `q-and-a.md` và cột `approved` của `nfr.csv`; `Chốt HITL #2` ở `workload-model.md`; `Duyệt pre-flight` ở `pre-flight.md`; mục "Quyết định HITL #3" ở `triage.md`.

## Bước

Mỗi bước: đọc thẻ bước ở `pipeline-performance-k6.md` mục 4, làm theo mục 12.2 của core.

| Bước | Agent / người làm | Tên bước review | Sau bước |
|---|---|---|---|
| `[0a]` tiếp nhận | intake (gồm cho phép tải) | `intake` | HITL #0 |
| `[0]` dựng dự án | orchestrator (một lần cho repo); project-manager soát kế hoạch | không | smoke nháp của `qa-runs/step0-smoke/` thoát 0, kiểm âm làm chậm canary thoát 1 (C-02); URL lạ bị chặn |
| `[1]` NFR, mô hình tải | test-design | `test-design` | HITL #1 (số nghiệp vụ, NFR, ngưỡng) |
| `[2]` kịch bản `SCN-xx` | test-impl | `test-impl` | HITL #2 (kịch bản, ngân sách phút máy) |
| `[3]` script, ca đối chứng nháp | script-gen-k6 | `script-gen` | luật trước lần chạy chính thức; pre-flight |
| `[4]` chạy chính thức, phân loại | executor-k6 | `executor` | HITL #3 khi có ứng viên bug hay `spec-gap` |
| `[5]` sửa script | script-gen-k6 | `script-gen` | executor-k6 chạy lại kịch bản đã sửa |
| `[6]` bug report | bug-reporter | `defects` (cùng `[7]`) | soát cùng `[7]` |
| `[7]` bảng SLO | orchestrator (`npm run slo -- <feature>`) | `defects` | `[8]` |
| `[8]` review cuối | qa-reviewer | `final` | cổng commit / push (C-35) |
| `[9]` hoàn tất đợt | orchestrator, qa-reviewer, project-manager | `completion` | người duyệt duyệt báo cáo |

- **Nguyên tắc**: chỉ orchestrator gọi agent. Agent không gọi nhau, chỉ trao đổi qua file trong `qa-runs/<feature>/`.
- **Đổi file này hoặc `.claude/agents/*.md`**: cập nhật `docs/qa-kit/pipeline-performance-k6.md` trong cùng commit (C-31).

## Luật riêng của topic khi điều phối

1. Trước mỗi bước gửi request (`[0]` smoke nháp, `[1]` request đơn lẻ khám phá, `[3]` chạy nháp, `[4]`): đích qua `node scripts/check-target.mjs`; bị chặn thì dừng, đặt `hitl_pending = "HITL #0"` (PF-02).
2. Lần chạy chính thức lớn hơn smoke chỉ khi `pre-flight.md` có `Duyệt pre-flight` và còn trong khung giờ (`run-k6 --official` dừng mã 2 khi thiếu nhãn đã điền); gửi phiếu pre-flight theo mục 12.3 của core (dòng "Cần quyết": khung giờ, kịch bản, ngân sách phút máy, tiêu chí dừng) (PF-10).
3. Ca đối chứng phải ra kết cục `control-red-on-target` trước baseline; mỗi NFR đã duyệt cần ít nhất một ca đối chứng đỏ đúng threshold của nó (một lần đối chứng tính cho mọi NFR đỏ trong lần đó); không đạt thì về bước 5, không chạy tiếp (PF-05).
4. Phiếu HITL #3 gồm: ứng viên bug vượt ngưỡng ở ≥ 3 lần (NFR, min / trung vị / max, mã lần chạy, bằng chứng phía máy chủ), câu hỏi `spec-gap`, đề xuất severity theo PF-11; một lần vượt không đưa vào (PF-04).
5. Đề xuất nới ngưỡng chỉ là câu hỏi cho người duyệt, kèm lý do nghiệp vụ; agent không sửa `nfr.csv` hay threshold (PF-08).
6. `generator-saturated`, `env-issue` ở lần chạy mới nhất: tạm dừng, kiểm môi trường; loại lần chạy đó khỏi kết luận bằng `npm run slo -- <feature> --exclude=run-<UTC> --label=<nhãn> --reason="<lý do>"` (`slo.md` vẫn liệt kê kèm lý do) (PF-09).
7. Theo dõi phút máy đã dùng so ngân sách của pre-flight; sắp vượt thì dừng, nêu ở "Cần người dùng quyết".

## Lệnh của topic

| Việc | Lệnh | Ai chạy |
|---|---|---|
| Máy kiểm tài liệu, trước mỗi lượt qa-reviewer | `npm run check:docs` | orchestrator |
| Máy kiểm script, test đơn vị | `npm run check:k6`, `npm test` | agent của bước, orchestrator |
| Kiểm đích | `node scripts/check-target.mjs <url>` | mọi agent trước request |
| Lần chạy chính thức | `npm run k6 -- <feature> --scn=SCN-xx --official` (`--role=baseline`; ca đối chứng `--control=NFR-n`) | chỉ executor-k6 |
| Chạy nháp | `npm run k6 -- <feature> --scn=SCN-xx --draft` (ra thư mục nháp) | script-gen-k6, qa-reviewer |
| Bảng SLO | `npm run slo -- <feature>` | orchestrator |
| Loại một lần chạy khỏi kết luận | `npm run slo -- <feature> --exclude=run-<UTC> --label=<nhãn> --reason="<lý do>"` | executor-k6, orchestrator |
| Dọn môi trường sau đợt chạy | lệnh ở `docs/qa-kit/tooling-performance-k6.md` mục 3 (`--official` tự dựng lại trước mỗi lần) | orchestrator |

- Trước khi nén ngữ cảnh hay chuyển phiên: ghi `qa-runs/<feature>/session-notes.md` theo core mục 7.

## Nguồn

- Khung: `commands/qa-orchestrator-security-web-api.md` của kit (khuôn trạng thái, bảng việc trỏ core, bảng bước), hướng dẫn PM v0.2 mục 3.2 (lệnh mỏng theo topic); quyết định chủ kit 24, 30.
- Luật riêng của topic: `pipeline-performance-k6.md` mục 4, 5; quy tắc PF-02, PF-04, PF-05, PF-08 → PF-11.
