# Thuật ngữ kiểm thử hiệu năng bằng k6 (glossary-performance-k6)

Thuật ngữ riêng của topic `performance-k6`; thuật ngữ chung ở `glossary-core.md`.

- **Dùng khi**: gặp thuật ngữ lạ trong quy tắc, pipeline, checklist của topic
- **Nguồn**: trang chính thức ghi ở [sources-core.md](sources-core.md) mục 2.11; định nghĩa viết lại bằng lời của kit
- **Phiên bản công cụ**: k6 v2 (bản ghim ở [tooling-performance-k6.md](tooling-performance-k6.md) mục 1)

## Thuật ngữ

| Thuật ngữ | Nghĩa trong kit | Ví dụ trong topic |
|---|---|---|
| VU (virtual user) | Người dùng ảo của k6: một vòng lặp chạy hàm hành trình, các VU chạy song song | `preAllocatedVUs` của kịch bản baseline |
| Iteration | Một lần chạy trọn hàm hành trình của một VU | Một lần gợi ý pizza kèm check |
| Scenario | Khối cấu hình của k6 gồm executor và tham số tải; một lần chạy có thể có nhiều scenario song song | Tải chính và canary chạy cùng lúc |
| Executor | Cách k6 lên lịch iteration; k6 v2 có sáu: `shared-iterations`, `per-vu-iterations`, `constant-vus`, `ramping-vus`, `constant-arrival-rate`, `ramping-arrival-rate` | Baseline dùng `constant-arrival-rate` |
| Arrival rate (nhịp đến) | Số iteration bắt đầu mỗi đơn vị thời gian, không phụ thuộc iteration trước đã xong chưa | 20 iteration mỗi giây |
| Mô hình mở, mô hình đóng | Mở: iteration mới bắt đầu theo nhịp đến (hai executor arrival-rate). Đóng: iteration mới chỉ bắt đầu khi iteration trước của VU xong | NFR theo nhịp dùng mô hình mở (PF-15) |
| Coordinated omission | Ở mô hình đóng, hệ thống chậm thì nhịp đến tự giảm theo, số đo độ trễ trông tốt hơn thật | Lý do không đo NFR theo nhịp bằng `constant-vus` |
| `dropped_iterations` | Metric đếm iteration không được bắt đầu vì thiếu VU (arrival-rate) hay hết thời gian; rơi ở đầu thường do cấp ít VU, rơi về sau thường do hệ thống chậm đi; vắng trong kết quả nghĩa là 0 | PF-09 |
| Phân vị (percentile) | Giá trị mà p% số mẫu nhỏ hơn hay bằng; trung bình che độ trễ đuôi | `p(95)<300` |
| Threshold | Tiêu chí đạt / hỏng của k6 trên một metric (có thể theo tag); hỏng thì k6 thoát mã 99; là oracle của topic; code mẫu sinh threshold từ `nfr.csv`, metric con theo tag không có mẫu nào vẫn đạt nên kết quả ghi số mẫu | `http_req_duration{journey:pizza}` `p(95)<300` |
| Check | Phép kiểm từng phản hồi; check hỏng không làm lần chạy thất bại nếu không có threshold trên metric `checks` | `checks{journey:pizza}` `rate>0.99` (PF-05) |
| `abortOnFail`, `delayAbortEval` | Tùy chọn của threshold: dừng lần chạy ngay khi hỏng; hoãn xét để gom đủ mẫu | Dừng khẩn ở canary của code mẫu (PF-10) |
| Canary | Scenario 1 VU gọi đều một endpoint rẻ song song với tải chính, threshold riêng, báo hệ thống còn trả lời | PF-10 |
| Ca đối chứng | Lần chạy làm chậm hay làm lỗi có chủ đích bằng cơ chế của hệ thống để chứng minh threshold đỏ được | Biến làm chậm của QuickPizza (PF-05) |
| Think time | Thời gian người dùng nghỉ giữa hai thao tác; nằm trong thời gian một iteration | `sleep()` trong hành trình |
| Định luật Little | L = λW: số đơn vị trung bình trong hệ thống bằng nhịp đến nhân thời gian trung bình ở trong hệ thống (quá trình dừng); dùng quy đổi nhịp đến ↔ số VU đồng thời | [template-workload-model-performance-k6.md](template-workload-model-performance-k6.md) mục 4 |
| Mô hình tải (workload model) | Mô tả tải mục tiêu: nguồn số liệu, nhịp cao điểm, tỉ trọng hành trình, think time, dữ liệu | `workload-model.md` |
| NFR | Yêu cầu phi chức năng có số (metric, phân vị, ngưỡng, loại test); một dòng `NFR-n` của `nfr.csv` | `NFR-1`: p95 của gợi ý pizza |
| SLI, SLO, SLA | SLI: số đo định lượng của một khía cạnh dịch vụ. SLO: giá trị mục tiêu đo bằng SLI. SLA: hợp đồng với người dùng kèm hệ quả khi trượt SLO | NFR của đồ án đóng vai SLO |
| Ngân sách lỗi | Phần chênh giữa mục tiêu SLO và mức đạt thật đo được; còn ngân sách thì được phát hành tiếp | Threshold trên `dropped_iterations` làm ngân sách lỗi |
| Baseline | Bộ ≥ 3 lần chạy average-load cùng môi trường, làm mốc so cho lần sau | Cột baseline của `slo.md` |
| Smoke, average-load, stress, spike, soak, breakpoint | Sáu loại test của k6: tải tối thiểu; tải mong đợi; trên mong đợi; tăng đột ngột ngắn; chạy dài; tăng tới gãy | [pipeline-performance-k6.md](pipeline-performance-k6.md) mục 2.4 |
| Dấu vân tay môi trường | Bộ thông tin xác định môi trường của một lần chạy: digest, biến môi trường, giới hạn container, số dòng dữ liệu lúc đầu, máy | `run-results/run-<UTC>.json` (PF-07) |
| Máy tạo tải bão hoà | Máy chạy k6 thiếu CPU, RAM nên số đo cộng thời gian chờ của chính nó; nhãn `generator-saturated` | PF-09 |
| Pre-flight | Phiếu và cổng trước lần chạy lớn: mục tiêu, khung giờ, ngân sách phút máy, tiêu chí dừng | `pre-flight.md` (PF-10) |

## Nguồn

- Định nghĩa theo tài liệu k6 (thresholds, checks, executors, open and closed models, metrics reference, dropped iterations, test types), Google SRE Book chương 3, 4, bài của Little (1961), ISTQB CT-PT v1.0 (đọc 2026-12-23; [sources-core.md](sources-core.md) mục 2.11), viết lại bằng lời của kit; danh sách thuật ngữ theo hướng dẫn PM v0.2 mục 2.2 (e).
