# Triage: quickpizza-recommendation

Phân loại kết quả các lần chạy của luồng gợi ý pizza: lần nháp của bước 3, lần chạy chính thức của bước 4, nhãn và bằng chứng.

- **Nhãn**: `docs/qa-kit/pipeline-performance-k6.md` mục 6.1
- **Bảng SLO**: `slo.md` (sinh bằng `npm run slo -- quickpizza-recommendation`)
- **Kết quả chính thức**: `run-results/run-<UTC>.json`, `.md`, `.log`

## 1. Lần nháp của bước 3 (không vào `qa-runs/`, không chấm NFR)

Chạy 2026-12-23 trên môi trường đang chạy (`--draft`), file ở `test-results/k6-draft/` (không commit).

| Lần nháp | Kịch bản | Mã thoát k6 | Kết cục | Threshold hỏng (đo) | CPU tối đa `qp-k6` | RAM tối đa `qp-k6` |
|---|---|---|---|---|---|---|
| run-20261222T200605Z | SCN-01 smoke | 0 | `thresholds-ok` | – | 11,4 % | 17 MiB |
| run-20261222T200640Z | SCN-03 làm chậm 1,5 s (không khai `--control`) | 99 | `thresholds-failed` | NFR-1 p95 1 613 ms | 7,5 % | 34 MiB |
| run-20261222T200717Z | SCN-04 làm lỗi 20 % (không khai `--control`) | 99 | `thresholds-failed` | NFR-2 0,203; NFR-3 0,874 | 25,4 % | 28 MiB |
| run-20261222T200805Z | SCN-05 `--control=NFR-4` | 99 | `control-red-on-target` | NFR-4 p95 11 106 ms; NFR-5 0,873 | 94,2 % | 60 MiB |
| run-20261222T200850Z | SCN-06 `--control=NFR-6` | 99 | `control-red-on-target` | NFR-6 p95 11 110 ms; NFR-7 0,884 | 166,4 % | 91 MiB |
| run-20261222T200935Z | SCN-07 `--control=NFR-8` | 99 | `control-red-on-target` | NFR-8 p95 1 609 ms; NFR-9 0,872 | 6,0 % | 34 MiB |

- Mỗi NFR đã duyệt có ca đối chứng nháp đỏ đúng threshold (luật trước lần chạy chính thức, `docs/qa-kit/pipeline-performance-k6.md` mục 5.2). Ngoài ra lần smoke nháp trên feature khung (trước khi bỏ `qa-runs/step0-smoke/`) với tag `phase`: p95 theo ba phần đọc được (10, 9, 9 mẫu).
- RAM của k6 khoảng 0,75 MiB mỗi VU ở SCN-06 (120 VU, 91 MiB): 1 020 VU ước khoảng 0,8 GiB, xa RAM máy ảo Docker 7,5 GiB.
- CPU `qp-k6` 166 % ở SCN-06 là lúc khởi tạo 120 VU đầu lần chạy.

## 2. Lần chạy chính thức

Chưa có lần chạy chính thức.
