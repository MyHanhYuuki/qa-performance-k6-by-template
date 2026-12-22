# Checklist riêng của qa-reviewer cho kiểm thử hiệu năng (checklist-performance-k6)

Họ checklist `CK-PF` mà qa-reviewer đọc sau họ chung khi soát một feature hiệu năng; mỗi mục trỏ quy tắc `PF-nn`.

- **Họ**: `CK-PF-01` → `CK-PF-16`
- **Đọc sau**: họ chung ở agent qa-reviewer
- **Dùng ở bước**: `[0a]` (cho phép tải), `[1]`, `[2]`, `[3]`, `[4]`, `[6]`, `[7]`, `[8]`
- **Quy tắc**: [rules-performance-k6.md](rules-performance-k6.md)

## Quy ước

- Mỗi mục một dòng `- [ ] **CK-PF-nn** …`, mã theo luật số ở [doc-standard-core.md](doc-standard-core.md) mục 9; mục bỏ giữ mã, thêm "(đã bỏ ở vX.Y, lý do)".
- Mức phát hiện theo [pipeline-principles-core.md](pipeline-principles-core.md) mục 4.2; mục gắn với quy tắc Bắt buộc mà không đạt là ít nhất Lớn.
- Topic không có topic nền: các dòng trích mã `PW-` trong họ chung của qa-reviewer không áp ở topic này.

## 1. Lệnh của reviewer ở topic này

| Việc | Lệnh | Ghi chú |
|---|---|---|
| Máy kiểm tài liệu, máy kiểm script | `npm run check:docs`, `npm run check:k6` | Chạy trước lượt soát; tham số ở [tooling-performance-k6.md](tooling-performance-k6.md) mục 4 |
| Kiểm một URL có trong danh sách đích | `node scripts/check-target.mjs <url>` | Trước mọi request kiểm chứng (PF-02) |
| Chạy lại một kịch bản để kiểm chứng | `npm run k6 -- <feature> --scn=SCN-xx --draft` | Ra thư mục nháp, không ghi `run-results/`; chỉ smoke hay kịch bản ngắn trong khung giờ đã duyệt |
| Tính lại phép quy đổi nhịp → VU | Công thức ở [template-workload-model-performance-k6.md](template-workload-model-performance-k6.md) mục 4 | CK-PF-15 |

## 2. Mô hình tải và NFR (bước `[1]`, `[2]`)

- [ ] **CK-PF-01** Mô hình tải có nguồn số liệu, nhịp cao điểm (không chia đều cả ngày), tỉ trọng hành trình, dữ liệu, think time; người duyệt đã duyệt ở HITL #1 (PF-01)
- [ ] **CK-PF-02** Mỗi NFR có metric, phân vị, ngưỡng, đơn vị, loại test áp dụng, nguồn; ngưỡng không có nguồn ghi là giả định của người duyệt; từ mơ hồ đã thành câu hỏi (PF-01)
- [ ] **CK-PF-15** Phép quy đổi số nghiệp vụ → nhịp đến → số VU tính lại khớp (đơn vị thời gian thống nhất, định luật Little dùng đúng đại lượng); con số không chép từ tài liệu tham khảo (PF-01)
- [ ] **CK-PF-04** Executor đúng câu hỏi (mở cho NFR theo nhịp, đóng cho số người dùng đồng thời); hình tải đơn giản; smoke và ca đối chứng đứng trước baseline (PF-15)
- [ ] **CK-PF-05** Đầu vào cỡ thật, dữ liệu đa dạng theo phân bố, không mọi VU một người dùng; bộ nhớ đệm có số chứng minh khi cần; khởi động nóng tách riêng (PF-03; LC-22, LC-23)

## 3. Cho phép, môi trường, script (bước `[0a]`, `[3]`)

- [ ] **CK-PF-03** Đích trong `qa-targets.json`, test đơn vị của máy kiểm đích có ca host lạ đỏ; dịch vụ bên thứ ba đã giả lập hay tắt; không đích nào là bản công khai (PF-02)
- [ ] **CK-PF-06** Mỗi NFR có threshold sinh từ `nfr.csv` theo tag `journey` có trong hành trình, mỗi check quan trọng có dòng NFR trên `checks`, check đọc nội dung; không khoá threshold lặp; mỗi NFR đã duyệt có ca đối chứng kết cục `control-red-on-target` đỏ đúng threshold của nó, không phải mã lỗi script (PF-05)
- [ ] **CK-PF-10** `pre-flight.md` theo khung (tooling mục 5) có `Duyệt pre-flight` đã điền trước lần chạy đầu tiên lớn hơn smoke; dừng tự động bằng canary (`abortOnFail` kèm `delayAbortEval`); có cách dừng tay (PF-10)

## 4. Chạy và kết quả (bước `[4]`, `[7]`)

- [ ] **CK-PF-07** Mỗi lần chạy có dấu vân tay môi trường (digest, biến môi trường, giới hạn container, số dòng dữ liệu lúc đầu), số VU / iteration / request thật so kế hoạch, `dropped_iterations`; tóm tắt không chứa token; không đầu ra gửi ra ngoài khi chưa duyệt (PF-07, PF-14)
- [ ] **CK-PF-08** ≥ 3 lần chạy hợp lệ mỗi kết luận (cột "Tính vào kết luận" của `slo.md`; lần bị loại có nhãn và lý do kèm số đo), báo min / trung vị / max; hồi quy chỉ khi vượt dải dao động của baseline; không chọn lần đẹp nhất (PF-04)
- [ ] **CK-PF-09** Có mẫu CPU, RAM của máy tạo tải; `dropped_iterations` đọc theo thời điểm rơi; giả thuyết điểm nghẽn có bằng chứng hai phía (PF-09)
- [ ] **CK-PF-14** Dữ liệu do lần chạy tạo được dọn đúng mã lần chạy, hoặc môi trường dựng lại trước mỗi lần chạy chính thức; dọn sót 0 (PF-12)
- [ ] **CK-PF-11** Không threshold nào bị nới hay xoá mà không có quyết định kèm ngày, người duyệt ở `q-and-a.md` và dòng `nfr.csv` mới (PF-08)
- [ ] **CK-PF-12** Báo cáo theo từng NFR, không "thoát 0 là đạt"; NFR chưa đo ghi N/A; bảng tương đương môi trường và giới hạn đứng đầu báo cáo (PF-06)
- [ ] **CK-PF-16** Bảng phủ endpoint × loại test có mặt; hành trình, endpoint không chọn ghi "chưa phủ" và vào mục "Cải tiến trong tương lai" của báo cáo hoàn tất (PF-06)

## 5. Bug (bước `[6]`)

- [ ] **CK-PF-13** Bug hiệu năng lặp lại ở ≥ 3 lần, tái hiện ≥ 2 lần từ môi trường dựng lại; severity theo khung PF-11, priority chấm riêng (PF-11, C-16)

## Nguồn

- Họ `CK-PF` theo hướng dẫn QA v0.2 mục 4.5 (14 mục, giữ số tạm làm số chính thức); CK-PF-15 từ rủi ro "số học sai trong mô hình tải" của hướng dẫn PM v0.2 mục 2.2 (j), CK-PF-16 từ quyết định chủ kit 36 (bảng phủ); tên họ theo G-13 ([doc-standard-core.md](doc-standard-core.md) mục 9).
- Hướng dẫn PM v0.2 mục 2.2 (e) đề xuất ba họ `CK-WLM`, `CK-PFSG`, `CK-PFEX`; kit dùng một họ `CK-PF` chia theo mục (như họ `CK-SEC`).
