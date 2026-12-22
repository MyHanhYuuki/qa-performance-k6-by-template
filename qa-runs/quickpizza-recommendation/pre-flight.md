# Pre-flight của feature quickpizza-recommendation

Phiếu duyệt trước lần chạy chính thức lớn hơn smoke.

- **Mục tiêu**: trả lời RQ-1 → RQ-4 (`requirement/requirement.md`); chấm NFR-1 → NFR-9 (`nfr.csv`, commit `0031c78`)
- **Kịch bản**: SCN-01 smoke ×1; ca đối chứng SCN-03, SCN-04, SCN-05, SCN-06, SCN-07 ×1; SCN-02 average-load ×3 (baseline); SCN-08 stress ×1, SCN-09 spike ×1 (tới 3 khi vượt, Q15); SCN-10 soak 30 phút ×1
- **Khung giờ**: 2026-12-23 (giờ máy, UTC+7) từ khi duyệt, tối đa tới 2026-12-30; soak 30 phút liền, chạy sau stress, spike trong cùng phiên
- **Ngân sách phút máy**: 66 phút lần chính thức khi không lặp, tối đa 92 phút khi lặp stress, spike; lần nháp bước 3 đã dùng khoảng 5 phút; trần 130 phút (Q5 ý f)
- **Tiêu chí dừng**: canary tự dừng (`http_req_failed{scenario:canary}` ≥ 10 % hay p95 ≥ 1 000 ms, `abortOnFail` kèm `delayAbortEval: 10s`); dừng tay khi Docker lỗi, CPU hay RAM của `qp-k6` gần trần, phút đã dùng vượt 100 phút còn loại chưa chạy, soak vượt ngưỡng (Q15)
- **Máy lúc duyệt**: Docker 18 CPU, RAM máy ảo 7,5 GiB; ngoài đồ án có `pst-cron-1`, `portainer` chạy, CPU 0 % lúc chụp (`node scripts/host-snapshot.mjs`, 2026-12-23); mỗi lần chạy chính thức chụp trước và sau, ghi ở `triage.md`
- **Người liên hệ**: chủ đồ án (môi trường riêng trên máy của chủ đồ án)
- **Duyệt pre-flight**: 2026-12-23, orchestrator theo ủy quyền của chủ đồ án (bảng Cổng ủy quyền của q-and-a.md)
