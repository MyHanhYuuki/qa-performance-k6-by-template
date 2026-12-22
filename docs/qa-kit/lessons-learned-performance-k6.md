# Bài học riêng kiểm thử hiệu năng (lessons-learned-performance-k6)

Các sự cố đã xảy ra ở đồ án thật mà bài học chỉ đúng với kiểm thử hiệu năng và đo thời gian chạy dài, mỗi sự cố một mã `LPF-nn`.

- **Số mục**: 2 (`LPF-01` → `LPF-02`), theo ngày xảy ra
- **Bài học chung**: [lessons-learned-core.md](lessons-learned-core.md) (quy ước, vòng đưa bài học về kit)
- **Topic nền**: không có
- **Dùng khi**: qa-reviewer, test-design, script-gen-k6, executor-k6 đọc trước khi làm

## Quy ước

- Cùng quy ước với [lessons-learned-core.md](lessons-learned-core.md) mục "Quy ước"; mã `LPF-nn` theo ngày xảy ra, cấp lúc đưa bài học về kit (luật số ở [doc-standard-core.md](doc-standard-core.md) mục 9).
- Dòng **Quy tắc liên quan** trích quy tắc bằng mã (`C-nn`, `PF-nn` ở [rules-performance-k6.md](rules-performance-k6.md)); "chưa" là bài học chưa thành quy tắc.
- Sự cố thật đã có mã ở core không cấp mã mới; mục 2 trỏ mã cũ.
- Topic chưa có đồ án đóng; hai mục dưới là sự cố đo độ trễ của đồ án chatbot (nguồn B), đúng với mọi lần đo hiệu năng.

## 1. Tổng hợp

| Mã | Ngày | Việc | AI đóng góp | Sai sót / rủi ro phát hiện | Kiểm soát của người | Lần sau soi chỗ nào |
|---|---|---|---|---|---|---|
| LPF-01 | 2026-12-08 | Bật GPU tích hợp cho runtime của model (đồ án chatbot) | Đề xuất đổi cấu hình runtime | Cùng model, p50 đổi từ 68,5–76,4 giây xuống 12,3–18,2 giây: cấu hình runtime là một phần của môi trường | Ghi cấu hình vào thiết kế; kiểm cấu hình trước mỗi lần đo | Mỗi lần chạy ghi cấu hình runtime; chỉ so hai lần khi dấu vân tay môi trường khớp (PF-07) |
| LPF-02 | 2026-12-09 | Chạy đo dài ở chế độ nền (đồ án chatbot) | Khởi động lần chạy baseline | Lệnh chạy nền bị dừng 2 lần vì máy thiếu RAM | Chỉ giữ các model cần trong bộ nhớ; runner chạy tiếp được | Năng lực máy chạy đo (RAM, CPU) là điều kiện vào của lần chạy dài; runner có chạy tiếp được không (PF-09, PF-10) |

## 2. Bài học đã có mã, áp cho topic này

| Mã | Nội dung | Áp ở topic này |
|---|---|---|
| LC-02 | Kết luận "nhanh 18 lần" từ một lần đo | ≥ 3 lần mỗi kết luận (PF-04) |
| LC-05 | Đo thời gian cả test thay vì đúng bước mà ngưỡng áp vào | Threshold theo tag của từng request (PF-05) |
| LC-15 | Lần chạy thử đè kết quả thật | `--draft` ra thư mục nháp, chỉ executor-k6 chạy `--official` |
| LC-19 | Severity bị hạ vì là hệ thống demo | Severity theo khung PF-11, không hạ vì hệ thống mẫu |
| LC-22 | Đo độ trễ với đầu vào không đại diện | Payload cỡ thật, dữ liệu theo phân bố (PF-03) |
| LC-23 | Bộ nhớ đệm làm số đo độ trễ lạc quan | Đầu vào khác nhau, số chứng minh (PF-03) |

## 3. Chi tiết

### LPF-01. Cấu hình runtime đổi số đo nhiều lần

- **Chuyện xảy ra**: trong lúc đo độ trễ, bật GPU tích hợp cho runtime của model (một biến môi trường) đưa p50 của cùng model từ 68,5–76,4 giây xuống 12,3–18,2 giây. Không có thay đổi nào ở sản phẩm.
- **Phát hiện**: so số đo trước và sau khi đổi cấu hình.
- **Xử lý**: cấu hình runtime ghi vào thiết kế đo; kiểm cấu hình trước mỗi lần đo.
- **Bài học**: biến môi trường, cấu hình runtime, giới hạn container là một phần của môi trường; hai lần chạy khác cấu hình là hai môi trường, không so trực tiếp.
- **Quy tắc liên quan**: PF-07; C-07
- **Nguồn**: B ai-log #9

### LPF-02. Lần chạy dài bị dừng vì máy chạy đo thiếu RAM

- **Chuyện xảy ra**: lệnh chạy baseline dài ở chế độ nền bị hệ điều hành dừng 2 lần vì máy thiếu RAM.
- **Phát hiện**: lần chạy không ra kết quả, log dừng giữa chừng.
- **Xử lý**: giảm thứ giữ trong bộ nhớ (chỉ các model cần); runner có chế độ chạy tiếp.
- **Bài học**: năng lực của máy chạy đo là điều kiện vào của lần chạy dài, kiểm ở pre-flight; số đo khi máy chạy đo thiếu tài nguyên là `generator-saturated` hay `env-issue`, không phải số đo của hệ thống.
- **Quy tắc liên quan**: PF-09, PF-10
- **Nguồn**: B `docs/quy-trinh-du-an.md` mục 8

## Nguồn

- Mục 1, 3: nguồn B ([sources-core.md](sources-core.md) mục 1), viết gọn; hai sự cố đề xuất thứ ba và thứ tư của hướng dẫn QA v0.2 mục 4.4 (bản lưu ở `reviews/`, chỉ ở kit) nhận mã chính thức LPF-01, LPF-02; hai sự cố đề xuất đầu đã ở core (LC-22, LC-23, theo G-08).
- Mục 2: [lessons-learned-core.md](lessons-learned-core.md), chọn theo hướng dẫn QA v0.2 mục 4.4.
