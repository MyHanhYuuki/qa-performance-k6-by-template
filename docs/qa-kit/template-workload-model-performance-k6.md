# Khung mô hình tải (template-workload-model-performance-k6)

Khung `qa-runs/<feature>/workload-model.md` của đồ án hiệu năng: từ số nghiệp vụ tới nhịp đến, số VU và kịch bản `SCN-xx`, duyệt ở HITL #1 (số) và HITL #2 (kịch bản).

- **Quy tắc**: PF-01, PF-03, PF-15 ([rules-performance-k6.md](rules-performance-k6.md))
- **Ai viết**: test-design (mục 1 → 5 của khung), test-impl (mục 6 và `scenarios.csv`)
- **Máy đọc**: dòng `Chốt HITL #2`; bảng máy đọc là `nfr.csv`, `scenarios.csv` ([tooling-performance-k6.md](tooling-performance-k6.md) mục 5)
- **Giọng văn**: [doc-standard-core.md](doc-standard-core.md) mục 15

## 1. Cách dùng

- Chép phần trong khối khung (mục 2) vào `qa-runs/<feature>/workload-model.md`, thay mọi `<…>`; giá trị lấy từ requirement, `intake.md`, phiếu setup-env mục 4.
- Mỗi con số có nguồn (log, số liệu kinh doanh, dự báo) hay nhãn `Giả định` kèm người đặt và lý do; giả định cũng là một câu ở `q-and-a.md`.
- Phép quy đổi ở mục 4 của khung chạy bằng công thức (bảng tính có công thức hay script), không tính nhẩm; qa-reviewer tính lại (CK-PF-15).
- Không chép con số, tỉ lệ hay ngưỡng của tài liệu tham khảo.

## 2. Khung

````markdown
# Mô hình tải của feature <feature>

Tải mục tiêu của hành trình <tên hành trình> trên <hệ thống>: nguồn số liệu, nhịp cao điểm, tỉ trọng, dữ liệu và kịch bản.

- **Trạng thái**: <nháp | Chốt HITL #1: YYYY-MM-DD, người duyệt>
- **Chốt HITL #2**: <YYYY-MM-DD, người duyệt, vai>
- **NFR**: `nfr.csv` (<NFR-1 → NFR-n>)
- **Kịch bản**: `scenarios.csv` (<SCN-01 → SCN-nn>)

## 1. Nguồn số liệu

| Số liệu | Giá trị | Nguồn | Trạng thái |
|---|---|---|---|
| Lượt hành trình mỗi ngày | <số> | <log, báo cáo, dự báo> | <Đã có nguồn \| Giả định: người đặt, lý do> |
| Tỉ lệ lưu lượng ở giờ cao điểm | <%> | <…> | <…> |
| Hệ số đột biến (spike) | <lần> | <…> | <…> |

## 2. Hành trình và tỉ trọng

| Hành trình | Endpoint | Tỉ trọng | Chấm điểm | Ghi chú |
|---|---|---|---|---|
| <gợi ý pizza> | <POST /api/pizza> | <%> | <có: NFR-n> | <ghi dữ liệu> |
| <tải nền đọc> | <GET …> | <%> | <không> | <không chấm điểm> |

## 3. Think time và dữ liệu

- Think time: <giá trị hay phân bố, nguồn>.
- Dữ liệu: <số người dùng, số giá trị khác nhau của tham số, phân bố>; nạp bằng `SharedArray` (PF-03).
- Trạng thái dữ liệu lúc bắt đầu: <môi trường dựng lại; số dòng các bảng chính> (PF-12).

## 4. Quy đổi nhịp đến và số VU

| Đại lượng | Công thức | Giá trị |
|---|---|---|
| Nhịp giờ cao điểm (lượt / giờ) | lượt mỗi ngày × tỉ lệ giờ cao điểm | <…> |
| Nhịp đến (iteration / giây) | nhịp giờ cao điểm ÷ 3600 | <…> |
| Thời gian một iteration W (giây) | thời gian xử lý (theo ngưỡng NFR) + think time | <…> |
| Số VU đồng thời trung bình L | nhịp đến × W (định luật Little) | <…> |
| `preAllocatedVUs`, `maxVUs` | <cách chọn và lý do> | <…> |

## 5. Loại test trong phạm vi

| Loại | Có chạy | Lý do | NFR áp |
|---|---|---|---|
| smoke | có | bắt buộc trước mọi loại | <…> |
| average-load | <có \| không> | <…> | <…> |
| stress, spike, soak, breakpoint | <…> | <…> | <…> |

## 6. Kịch bản

| SCN | Loại | Executor | Nhịp hay VU | Thời lượng | NFR | Cách tính |
|---|---|---|---|---|---|---|
| <SCN-01> | <smoke> | <constant-vus> | <1 VU> | <…> | <…> | <…> |

- Giá trị máy đọc nằm ở `scenarios.csv`; bảng này giữ lý do của từng con số.
- Ngân sách phút máy: <tổng phút theo loại, khớp pre-flight>.
````

## 3. Ví dụ dựng lại (không phải số liệu thật)

| Đại lượng | Ví dụ |
|---|---|
| Lượt mỗi ngày | 72 000 (giả định của người duyệt) |
| Tỉ lệ giờ cao điểm | 15 % → 10 800 lượt / giờ |
| Nhịp đến | 10 800 ÷ 3600 = 3 iteration / giây |
| W | 0,3 giây xử lý (ngưỡng p95) + 1 giây think time = 1,3 giây |
| L | 3 × 1,3 = 3,9 VU trung bình |

- Ví dụ chỉ để minh họa cách tính; đồ án thay bằng số của mình.

## 4. Công thức quy đổi

- Định luật Little: L = λW, với L là số đơn vị trung bình trong hệ thống, λ là nhịp đến trung bình, W là thời gian trung bình một đơn vị ở trong hệ thống; đúng khi quá trình dừng và ba giá trị trung bình hữu hạn. Với tải k6: L là số VU bận, λ là nhịp iteration, W là thời gian một iteration gồm think time.
- Dạng của ISTQB CT-PT v1.0 mục 4.2.5: thông lượng = số VU ÷ (thời gian xử lý + think time); thời gian xử lý tăng thì thông lượng giảm. Số người dùng không phải thước đo tải nếu không kèm hồ sơ vận hành (mỗi người gửi bao nhiêu lần).
- Executor arrival-rate giữ nhịp đến và thêm VU tới `maxVUs` khi iteration chậm; `preAllocatedVUs` thấp quá thì k6 phải cấp VU giữa chừng và có thể bỏ iteration (`dropped_iterations`). Cấp trước theo W ở ngưỡng NFR, `maxVUs` dư cho lúc hệ thống chậm hơn ngưỡng. (Khuyến nghị; K, theo O k6 constant-arrival-rate)

## Nguồn

- Khung theo hướng dẫn PM v0.2 mục 2.2 (e) và hướng dẫn QA v0.2 mục 4.2.1 (bản lưu ở `reviews/`, chỉ ở kit).
- Mục 4: J. D. C. Little 1961 (L = λW); ISTQB CT-PT v1.0 mục 4.2.5; tài liệu k6 executor `constant-arrival-rate` (đọc 2026-12-23, [sources-core.md](sources-core.md) mục 2.11), diễn giải.
- Mục 3: ví dụ do kit dựng, không lấy từ nguồn nào.
