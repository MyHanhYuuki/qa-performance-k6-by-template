# Bảng SLO của feature quickpizza-recommendation

Bảng sinh bởi scripts/build-slo.mjs từ nfr.csv, scenarios.csv và các lần chạy chính thức trong run-results/; không sửa tay.

- **Kết quả**: đạt 3, không đạt 0, chưa kết luận 0, chưa đủ bằng chứng 4, N/A 2 (trên 9 NFR)
- **Nguồn**: 14 lần chạy chính thức (run-20261222T202337Z → run-20261222T213113Z), 10 lần tính vào kết luận, 4 lần không tính (lý do ở bảng "Lần chạy")
- **NFR đã duyệt chưa có ca đối chứng đỏ**: không có
- **Cách đọc**: giá trị là số đo của chính biểu thức ngưỡng (ms cho thời gian, tỉ lệ 0–1 cho rate); ô "n lần; min / trung vị / max"

## Bảng SLO

| NFR | Hành trình | Ngưỡng | Kịch bản | Baseline | Đối chứng | Chính thức khác | Kết luận |
|---|---|---|---|---|---|---|---|
| NFR-1 | pizza | `http_req_duration{journey:pizza} p(95)<1000` | SCN-02, SCN-03, SCN-04 | 3 lần; 109.102 / 109.216 / 109.335 | 1/2 đỏ | - | đạt |
| NFR-2 | pizza | `http_req_failed{journey:pizza} rate<0.01` | SCN-02, SCN-03, SCN-04 | 3 lần; 0 / 0 / 0 | 1/2 đỏ | - | đạt |
| NFR-3 | pizza | `checks{journey:pizza} rate>0.99` | SCN-01, SCN-02, SCN-03, SCN-04 | 3 lần; 1 / 1 / 1 | 1/2 đỏ | - | đạt |
| NFR-4 | pizza | `http_req_duration{journey:pizza} p(95)<10000` | SCN-05, SCN-08 | - | 1/1 đỏ | 1 lần; 114.877 / 114.877 / 114.877 | chưa đủ bằng chứng |
| NFR-5 | pizza | `checks{journey:pizza} rate>0.99` | SCN-05, SCN-08 | - | 1/1 đỏ | 1 lần; 1 / 1 / 1 | chưa đủ bằng chứng |
| NFR-6 | pizza | `http_req_duration{journey:pizza} p(95)<10000` | SCN-06, SCN-09 | - | 1/1 đỏ | - | N/A |
| NFR-7 | pizza | `checks{journey:pizza} rate>0.99` | SCN-06, SCN-09 | - | 1/1 đỏ | - | N/A |
| NFR-8 | pizza | `http_req_duration{journey:pizza} p(95)<1000` | SCN-07, SCN-10 | - | 1/1 đỏ | 1 lần; 127.423 / 127.423 / 127.423 | chưa đủ bằng chứng |
| NFR-9 | pizza | `checks{journey:pizza} rate>0.99` | SCN-07, SCN-10 | - | 1/1 đỏ | 1 lần; 1 / 1 / 1 | chưa đủ bằng chứng |

## Lần chạy

| Lần chạy | Vai | Kịch bản | Hình | Mã thoát k6 | Kết cục | Iteration thật / kế hoạch | Tính vào kết luận |
|---|---|---|---|---|---|---|---|
| run-20261222T202337Z | official | SCN-01 | smoke | 0 | thresholds-ok | - | hình smoke không chấm NFR |
| run-20261222T202418Z | control | SCN-03 | load | 99 | control-red-on-target | 301/300, bỏ 0 | có |
| run-20261222T202502Z | control | SCN-04 | load | 99 | control-red-on-target | 301/300, bỏ 0 | có |
| run-20261222T202543Z | control | SCN-05 | stress | 99 | control-red-on-target | 122/123, bỏ 0 | có |
| run-20261222T202634Z | control | SCN-06 | spike | 99 | control-red-on-target | 129/130, bỏ 0 | có |
| run-20261222T202727Z | control | SCN-07 | soak | 99 | control-red-on-target | 301/300, bỏ 0 | có |
| run-20261222T202810Z | baseline | SCN-02 | load | 0 | thresholds-ok | 3000/3000, bỏ 0 | có |
| run-20261222T203322Z | baseline | SCN-02 | load | 0 | thresholds-ok | 3001/3000, bỏ 0 | có |
| run-20261222T203834Z | baseline | SCN-02 | load | 0 | thresholds-ok | 3001/3000, bỏ 0 | có |
| run-20261222T204345Z | official | SCN-08 | stress | 0 | thresholds-ok | 19440/19440, bỏ 0 | có |
| run-20261222T205159Z | official | SCN-09 | spike | 99 | load-not-delivered | 9809/9960, bỏ 150 | kết cục load-not-delivered |
| run-20261222T205614Z | official | SCN-10 | soak | 0 | thresholds-ok | 18001/18000, bỏ 0 | có |
| run-20261222T212656Z | official | SCN-09 | spike | 99 | load-not-delivered | 9730/9960, bỏ 229 | kết cục load-not-delivered |
| run-20261222T213113Z | official | SCN-09 | spike | 99 | load-not-delivered | 9741/9960, bỏ 218 | kết cục load-not-delivered |
