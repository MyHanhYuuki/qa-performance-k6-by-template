# Bug report: quickpizza-recommendation

Bug hiệu năng của luồng gợi ý pizza đã duyệt ở HITL #3.

- **Số bug**: 0
- **Căn cứ**: `triage.md` mục 3 "Quyết định HITL #3"; `slo.md`
- **Số `BUG-xx` trống tiếp theo**: BUG-01

## Bug

Không có. Không NFR nào vượt ngưỡng ở ≥ 3 lần chạy hợp lệ (PF-04, PF-11).

## Quan sát không thành bug

| Mã | Quan sát | Vì sao không là bug | Theo dõi ở |
|---|---|---|---|
| O-07 | Spike đỉnh 100 iteration/s: ba lần `load-not-delivered` (bỏ 150–229 iteration), p95 gợi ý ở đỉnh 2,1–2,9 s, check 0,979–0,998, cơ sở dữ liệu chạm trần 1 CPU, lỗi `context canceled` ở máy chủ | Lần chạy không giữ được nhịp kế hoạch nên không chấm NFR (Q15); check dưới ngưỡng ở 2 / 3 lần trên lần chạy không hợp lệ | Báo cáo hoàn tất mục 9 |
