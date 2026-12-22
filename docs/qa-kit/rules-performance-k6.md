# Quy tắc riêng kiểm thử hiệu năng bằng k6 (rules-performance-k6)

Quy tắc riêng của kiểm thử hiệu năng phía máy chủ qua HTTP bằng k6, mỗi quy tắc một mã `PF-nn`; đọc sau `rules-core.md`.

- **Áp dụng cho**: orchestrator, agent của topic `performance-k6`, người làm cùng
- **Mã**: `PF-01` → `PF-15`
- **Hiệu lực**: Bắt buộc hoặc Khuyến nghị (cách đọc ở [rules-core.md](rules-core.md) mục 1)
- **Topic nền**: không có; topic tự đủ
- **Khi trái quy tắc core**: quy tắc này thắng, lý do ghi trong khối

## 1. Cách đọc

- Khối `### PF-nn. <tên>` có 5 nhãn như quy tắc core: **Quy tắc**, **Vì sao**, **Kiểm bằng**, **Hiệu lực**, **Nguồn** ([rules-core.md](rules-core.md) mục 1).
- Mã nguồn P, L, O, K, B ở [sources-core.md](sources-core.md) mục 1; trang chính thức của nguồn O và ngày đọc ở [sources-core.md](sources-core.md) mục 2.11.
- Topic không có topic nền: mã `PW-nn` ở dòng **Nguồn** là mã gốc của topic `web-api-playwright` (không copy sang đồ án này); phần cần dùng đã viết lại trong khối.
- Không lặp quy tắc core: chỗ đã có (C-02 test phải fail được, C-07 đo nhiều lần, C-47 đích được phép, C-48 không nới oracle) thì khối ở đây trỏ mã và chỉ thêm phần riêng của tải.
- Mã theo luật số ở [doc-standard-core.md](doc-standard-core.md) mục 9; quy tắc bỏ thì giữ khối, thêm dòng **Trạng thái**.
- Lệnh, tên file của code mẫu (`npm run k6`, `scripts/check-k6.mjs`, `qa-runs/<feature>/nfr.csv`) theo [tooling-performance-k6.md](tooling-performance-k6.md) mục 3, 4, 5.

## 2. Mô hình tải và ngưỡng

### PF-01. Mô hình tải và bảng NFR viết, có nguồn, được duyệt trước khi viết script
- **Quy tắc**:
  - `workload-model.md` (theo [template-workload-model-performance-k6.md](template-workload-model-performance-k6.md)) ghi nguồn số liệu, nhịp cao điểm, tỉ trọng hành trình, think time, dữ liệu; `nfr.csv` ghi mỗi `NFR-n`: hành trình, metric, phân vị, ngưỡng, đơn vị, loại test áp dụng, nguồn của ngưỡng.
  - Người duyệt duyệt hai file ở HITL #1 (cột `approved` của `nfr.csv`); "nhanh", "chịu được" không có số là câu hỏi ở `q-and-a.md`, không phải NFR.
  - Không có số nghiệp vụ thì người duyệt đặt và ghi là giả định kèm lý do; ngưỡng lấy từ nguồn có thật (requirement, số đo đã có, giới hạn thời gian phản hồi đã trích dẫn), không chép ngưỡng của tài liệu tham khảo.
  - Threshold trong script chỉ lấy từ dòng `nfr.csv` đã duyệt.
- **Vì sao**: SLO cảm tính hay chép từ nơi khác không có căn cứ; ngưỡng do AI tự đặt dễ thành ngưỡng cho xanh; hỏi sớm thì rẻ (lời dặn 3).
- **Kiểm bằng**: máy: `scripts/check-k6.mjs` so threshold của script với `nfr.csv` đã duyệt; qa-reviewer CK-PF-01, CK-PF-02, CK-PF-15.
- **Hiệu lực**: Khuyến nghị
- **Nguồn**: lời dặn 3; hướng dẫn QA v0.2 PF-01; quyết định chủ kit 36 (ngưỡng từ nguồn có thật); O Nielsen "Response Times: The 3 Important Limits" (mốc 0,1 / 1 / 10 giây, dùng làm giả định có trích dẫn)

### PF-08. Không nới threshold để xanh
- **Quy tắc**:
  - Nới threshold hay NFR là đổi oracle (C-48): cần lý do nghiệp vụ, người duyệt quyết ở phiếu cổng, ghi quyết định kèm ngày và người duyệt vào `q-and-a.md`, rồi sửa dòng `nfr.csv` (bảng không có cột ngày; ngày duyệt nằm ở `q-and-a.md`); không nới để che hồi quy hay để lần chạy thoát 0.
  - Threshold chỉ sinh từ `nfr.csv`; không viết, xoá hay đổi threshold trong script; không đổi ngưỡng an toàn của canary hay của tải thật để lần chạy đi tiếp.
- **Vì sao**: threshold bị nới dần qua từng lần sửa thì ứng dụng chậm hơn mà lần chạy vẫn xanh; cùng nguyên tắc với C-48.
- **Kiểm bằng**: máy: `check-k6` K6-2 báo threshold viết tay trong hành trình, K6-3 báo dòng `nfr.csv` chưa duyệt; `git diff` của `nfr.csv`, `k6/lib/config.js` và `q-and-a.md` ở review; qa-reviewer CK-PF-11.
- **Hiệu lực**: Bắt buộc cho phần "nới là đổi oracle, người duyệt quyết" (C-48); Khuyến nghị cho máy kiểm
- **Nguồn**: C-48; P PW-07; hướng dẫn QA v0.2 PF-08

### PF-06. Kết quả theo từng NFR, không theo "lần chạy xanh"
- **Quy tắc**:
  - Bảng SLO (`slo.md`, sinh bằng `npm run slo -- <feature>`) ghi mỗi NFR: kịch bản, các lần chạy, min / trung vị / max, kết luận đạt (≥ 3 lần đạt và ca đối chứng đã đỏ), không đạt (≥ 3 lần hỏng), chưa kết luận (1–2 lần hỏng), chưa đủ bằng chứng (dưới 3 lần), N/A (chưa đo); cột baseline, ca đối chứng, lần chạy chính thức.
  - Chỉ lần chạy hợp lệ được tính: kết cục đúng, đủ tải và thời lượng kế hoạch, không phải smoke hay `ci`, cây làm việc sạch, cùng dấu vân tay, không bị loại có nhãn; threshold không có mẫu nào không tính; lần không tính được liệt kê kèm lý do (luật ở [tooling-performance-k6.md](tooling-performance-k6.md) mục 4, `build-slo`).
  - "k6 thoát 0" không phải kết luận: một lần chạy có nhiều NFR, thoát 0 có thể vì thiếu threshold. NFR chưa đo ghi N/A, không tính vào tỉ lệ đạt (C-15).
  - Báo cáo có bảng phủ endpoint × loại test; phần chưa phủ ghi ở mục "Cải tiến trong tương lai" của báo cáo hoàn tất.
- **Vì sao**: kết quả theo QC (C-13); đồ án một feature dễ bị đọc là phủ hết nếu không ghi phần chưa phủ.
- **Kiểm bằng**: máy: `build-slo` không ghi "đạt" cho NFR không có lần chạy hợp lệ, test đơn vị có ca đỏ cho từng loại lần chạy không hợp lệ; qa-reviewer CK-PF-12, CK-PF-16.
- **Hiệu lực**: Khuyến nghị
- **Nguồn**: P C-13, C-15; quyết định chủ kit 36; hướng dẫn QA v0.2 PF-06

## 3. Cho phép và môi trường

### PF-02. Tải chỉ vào hệ thống được phép; không bao giờ vào bên thứ ba hay bản công khai
- **Quy tắc**:
  - Script đọc đích từ biến môi trường, kiểm với `qa-targets.json` (C-47) trước khi chạy; host ngoài danh sách thì từ chối chạy, không hỏi lại, không đổi danh sách.
  - Dịch vụ bên thứ ba mà hệ thống gọi (thanh toán, email, CDN, API công khai) được thay bằng bản giả lập cục bộ hay tắt; không chạy tải vào máy chủ demo công khai, kể cả bản công khai mà tài liệu của hệ thống cho phép "thử nhỏ".
  - Breakpoint (tăng tải tới khi gãy) chỉ chạy trên môi trường riêng, sau khi các loại test khác đã có kết luận, người duyệt quyết ở pre-flight.
- **Vì sao**: tải lớn vào hệ thống không phải của mình là tấn công từ chối dịch vụ; một ngoại lệ "được phép một chút" là đúng loại lỗ hổng máy kiểm đích sinh ra để chặn; số đo qua Internet không dùng được để kết luận.
- **Kiểm bằng**: máy: `scripts/check-target.mjs` có test đơn vị với host lạ, cổng khác phải bị chặn; `run-k6.mjs` gọi máy kiểm đích trước Docker; qa-reviewer CK-PF-03.
- **Hiệu lực**: Bắt buộc
- **Nguồn**: C-47; quyết định chủ kit 25, 38; P PW-24 (ý: số request là tài nguyên của người khác); O k6 breakpoint testing (chạy sau khi các loại khác đạt); hướng dẫn QA v0.2 PF-02

### PF-10. Cổng pre-flight và tiêu chí dừng khẩn
- **Quy tắc**:
  - Trước lần chạy chính thức đầu tiên lớn hơn smoke, và mỗi khi khung giờ, môi trường hay hình tải đổi, `pre-flight.md` (khung ở [tooling-performance-k6.md](tooling-performance-k6.md) mục 5) ghi: mục tiêu, kịch bản sẽ chạy, khung giờ, ngân sách phút máy, người liên hệ, tiêu chí dừng tự động và dừng tay; người duyệt điền dòng `Duyệt pre-flight`.
  - Dừng tự động bằng kịch bản canary: 1 VU gọi đều một endpoint rẻ của hệ thống (kiểm sức khoẻ) song song với tải chính, threshold riêng theo tag `scenario` có `abortOnFail` kèm `delayAbortEval` (gom đủ mẫu trước khi xét); ngưỡng canary cố định trong code mẫu, không qua `nfr.csv`.
  - Hết khung giờ hay chạm tiêu chí: dừng, lưu kết quả, đưa môi trường về trạng thái gốc (C-45).
- **Vì sao**: tải lớn chặn người khác dùng chung máy hay môi trường; `abortOnFail` dừng ngay khi threshold hỏng, thiếu `delayAbortEval` thì có thể dừng trước khi đủ mẫu; canary tách tín hiệu "hệ thống còn trả lời" khỏi số đo của hành trình chính.
- **Kiểm bằng**: máy: `run-k6 --official` hình khác smoke dừng mã 2 khi `Duyệt pre-flight` chưa điền, `check-docs` luật 6; test đơn vị của `config.js` kiểm canary có `abortOnFail` kèm `delayAbortEval`; qa-reviewer CK-PF-10.
- **Hiệu lực**: Khuyến nghị
- **Nguồn**: O k6 thresholds (`abortOnFail`, `delayAbortEval`), tags (`scenario`); C-45; K (ý của kit: canary); hướng dẫn QA v0.2 PF-10

### PF-07. Dấu vân tay môi trường và số lượng thật trong mỗi lần chạy
- **Quy tắc**:
  - Mỗi lần chạy chính thức ghi vào `run-results/run-<UTC>.json`:
    - commit và `code_hash` của script; digest của ảnh hệ thống được test, cơ sở dữ liệu và k6;
    - biến môi trường của hệ thống đã đặt (gồm biến làm chậm, làm lỗi); giới hạn CPU / RAM của container; mẫu CPU / RAM của các container suốt lần chạy; số dòng dữ liệu chính lúc bắt đầu;
    - kịch bản; VU, iteration, request thật so với kế hoạch; `dropped_iterations` (vắng trong kết quả thì là 0); threshold đạt / hỏng; mã thoát.
  - Phiên bản hệ thống được test lấy không qua request tới đích: so digest đã ghim với digest của tag phiên bản trên registry; nhãn ảnh rỗng thì ghi "nhãn ảnh không có phiên bản".
  - Hai lần chạy chỉ được so khi dấu vân tay môi trường khớp; khác thì là môi trường mới, cần baseline mới.
- **Vì sao**: một biến môi trường hay cấu hình runtime đổi số đo nhiều lần (LPF-01); kết quả gắn với máy chỉ dùng được khi biết máy đó ra sao (C-04, C-05).
- **Kiểm bằng**: máy: `run-k6.mjs` ghi các trường, `--official` dừng khi file quyết định lần chạy chưa commit; `build-slo` chỉ tính lần chạy cùng dấu vân tay (`code_hash`, digest ảnh, giới hạn container) với lần baseline hợp lệ mới nhất, lần khác dấu và lần `dirty` ghi "không tính" kèm lý do; qa-reviewer CK-PF-07.
- **Hiệu lực**: Khuyến nghị
- **Nguồn**: P C-04, C-05; B `.claude/agents/executor.md` bước 1 (ghi `meta.json`, kiểm trước khi chạy); LPF-01; hướng dẫn QA v0.2 PF-07

### PF-09. Kiểm máy tạo tải trước khi kết luận hệ thống chậm
- **Quy tắc**:
  - Theo dõi CPU, RAM của container k6 suốt lần chạy; CPU của máy tạo tải gần trần thì kết quả là `generator-saturated`, không phải bug.
  - `dropped_iterations` đọc theo thời điểm: rơi ở đầu lần chạy thường do cấp ít VU (`preAllocatedVUs`); rơi về sau thường do hệ thống được test chậm đi làm VU bị giữ lâu. Kết luận kèm số đo CPU của máy tạo tải và cấu hình VU.
  - Mỗi giả thuyết điểm nghẽn có bằng chứng hai phía: số đo phía k6 và số đo phía máy chủ (metric của hệ thống, ví dụ histogram thời gian xử lý theo đường dẫn lấy trước và sau lần chạy; mẫu `docker stats`), tra theo bảng điểm nghẽn ở [tooling-performance-k6.md](tooling-performance-k6.md) mục 6.
- **Vì sao**: số đo phía client cộng cả thời gian chờ của chính máy tạo tải; k6 và hệ thống chạy cùng máy thì tranh CPU; tài liệu k6 ghi `dropped_iterations` về sau thường là dấu hiệu hệ thống chậm đi, không phải lỗi của máy tạo tải.
- **Kiểm bằng**: kết quả có mẫu CPU của container k6; qa-reviewer CK-PF-09.
- **Hiệu lực**: Khuyến nghị
- **Nguồn**: O k6 dropped iterations, metrics reference; B `docs/quy-trinh-du-an.md` mục 8; hướng dẫn QA v0.2 PF-09 (câu về `dropped_iterations` sửa theo trang chính thức)

### PF-14. Kết quả không gửi ra dịch vụ ngoài; tóm tắt không chứa bí mật
- **Quy tắc**:
  - Đầu ra đám mây của công cụ tải, dịch vụ bảng điều khiển ngoài chỉ dùng khi người duyệt quyết; mặc định ghi file cục bộ.
  - Script không tải thư viện từ mạng lúc chạy (vd hàm tóm tắt của jslib); `handleSummary` của code mẫu tự viết.
  - Dữ liệu trả từ `setup()` (token) xoá khỏi tóm tắt trước khi ghi file; log, kết quả, bug report che token (C-42).
- **Vì sao**: kết quả chứa URL, header, dữ liệu mẫu (C-42); khối `setup_data` của tóm tắt k6 chứa nguyên giá trị `setup()` trả về, đã thấy token ở lần thử môi trường của topic.
- **Kiểm bằng**: máy: test đơn vị của `summary.js` có ca token phải bị xoá; qa-reviewer CK-PF-07.
- **Hiệu lực**: Khuyến nghị
- **Nguồn**: C-42; O k6 custom summary (jslib tải từ mạng); K (lần thử môi trường của topic, 2026-12-23); hướng dẫn QA v0.2 PF-14

## 4. Đo và oracle

### PF-15. Executor đúng câu hỏi, hình tải đơn giản, smoke trước
- **Quy tắc**:
  - NFR phát biểu theo nhịp đến (request hay iteration mỗi giây) dùng mô hình mở: `constant-arrival-rate`, `ramping-arrival-rate`; NFR phát biểu theo số người dùng đồng thời mới dùng mô hình đóng (`constant-vus`, `ramping-vus`).
  - Hình tải tăng, giữ, giảm; không dùng mẫu tăng giảm nhiều lần khó tách nguyên nhân.
  - Thứ tự: smoke → average-load (baseline) → stress, spike, soak theo requirement → breakpoint (PF-02); loại sau chỉ chạy khi loại trước đã có kết luận.
  - Một file hành trình, hình tải chọn bằng biến (`SHAPE`); check, threshold của hành trình ở một nơi.
- **Vì sao**: mô hình đóng giảm nhịp khi hệ thống chậm (coordinated omission), số đo độ trễ trông tốt hơn thật; nhiều file kịch bản lặp cùng oracle thì lệch nhau.
- **Kiểm bằng**: qa-reviewer CK-PF-04; `check-k6` kiểm một nơi giữ threshold.
- **Hiệu lực**: Khuyến nghị
- **Nguồn**: O k6 open and closed models, executors, test types; hướng dẫn QA v0.2 mục 4.2.3, 4.2.4

### PF-05. Threshold là oracle; check phải có threshold trên `checks`; oracle phải đỏ được
- **Quy tắc**:
  - Mỗi NFR có threshold theo tag `journey` (`http_req_duration{journey:<hành trình>}`, sinh từ `nfr.csv`); giá trị `journey` phải là tag có trong hành trình, vì threshold trên metric con không có mẫu vẫn đạt; mỗi check quan trọng có dòng NFR trên `checks`; check đọc nội dung nghiệp vụ của phản hồi, không chỉ mã 200.
  - Không có khoá threshold lặp cho một metric; nhiều ngưỡng thì để mảng dưới một khoá.
  - Ca đối chứng: trước lần chạy chính thức đầu tiên, làm chậm và làm lỗi có chủ đích bằng cơ chế của chính hệ thống (biến môi trường làm chậm, tỉ lệ lỗi) và thấy k6 thoát mã 99 đúng threshold dự kiến; thoát mã khác (105 bị dừng, 107, 108 lỗi script) không tính là đỏ đúng.
  - Mỗi NFR đã duyệt cần ≥ 1 ca đối chứng hợp lệ đỏ đúng threshold của NFR đó; một lần đối chứng tính cho mọi NFR có threshold đỏ trong lần đó (ví dụ: làm chậm kèm ít VU làm đỏ cả độ trễ lẫn `dropped_iterations`; làm lỗi theo tỉ lệ làm đỏ `checks`, `http_req_failed`).
- **Vì sao**: check hỏng không làm lần chạy thất bại; khoá threshold lặp bị bỏ qua không báo; test không fail được là vô dụng (C-02, lời dặn 4).
- **Kiểm bằng**: máy: `check-k6` (K6-1 khoá lặp, K6-4 check không có threshold trên `checks`, K6-6 `journey` không có trong hành trình); kết cục `control-red-on-target` trong `run-results/`, dòng "NFR đã duyệt chưa có ca đối chứng đỏ" của `slo.md`; qa-reviewer CK-PF-06.
- **Hiệu lực**: Bắt buộc cho ca đối chứng (C-02); Khuyến nghị cho phần còn lại
- **Nguồn**: O k6 thresholds, checks; mã thoát 99 từ mã nguồn k6 v2.4.0 (`errext/exitcodes`) và ghi chú phát hành v2.0.0; P C-02, lời dặn 4; hướng dẫn QA v0.2 PF-05

### PF-03. Đầu vào đại diện, tính tới bộ nhớ đệm và khởi động nóng
- **Quy tắc**:
  - Payload cỡ thật, dữ liệu đa dạng theo phân bố (không mọi VU cùng một người dùng, cùng một tham số); dữ liệu dùng chung nạp bằng `SharedArray`.
  - Muốn đo không bộ nhớ đệm thì đầu vào khác nhau và chứng minh bằng số đo; số đo khởi động tách khỏi số đo ổn định.
- **Vì sao**: đo với đầu vào không đại diện thấp hơn thật khoảng 13 lần (LC-22); lặp cùng đầu vào chỉ đo bộ nhớ đệm, lạc quan 4–7 lần (LC-23).
- **Kiểm bằng**: qa-reviewer CK-PF-05; kết quả có trường chứng minh khi đồ án cần.
- **Hiệu lực**: Khuyến nghị (nguồn B chưa trỏ hồ sơ cổng, quyết định chủ kit 25); phần đo nhiều lần, đúng bước Bắt buộc ở C-07
- **Nguồn**: LC-22, LC-23 (B ai-log #7, #9); C-07; O k6 SharedArray; hướng dẫn QA v0.2 PF-03

### PF-04. Mỗi kết luận từ ≥ 3 lần chạy cùng môi trường, báo độ dao động
- **Quy tắc**:
  - Baseline và mỗi bản so sánh chạy ≥ 3 lần cùng kịch bản, cùng dấu vân tay môi trường (PF-07), mỗi lần từ môi trường đã đưa về gốc (PF-12); đồ án đặt số cao hơn khi dao động lớn.
  - Báo min / trung vị / max của từng NFR giữa các lần; không kết luận từ một lần, không chọn lần đẹp nhất.
  - Hồi quy chỉ khi chênh lệch vượt dải dao động của baseline; vượt ngưỡng ở một lần là quan sát, chạy thêm trước HITL #3.
- **Vì sao**: kết luận "nhanh 18 lần" từ một lần đo (LC-02); một lần vượt có thể là dao động.
- **Kiểm bằng**: máy: `build-slo` tính từ kết quả thô; qa-reviewer CK-PF-08.
- **Hiệu lực**: Bắt buộc
- **Nguồn**: P C-07, LC-02, LC-05; O ISTQB CT-PT v1.0 mục 1.1 (test lặp lại được); hướng dẫn QA v0.2 PF-04

## 5. Dữ liệu

### PF-12. Dữ liệu do lần chạy tạo được nhận ra và được dọn
- **Quy tắc**:
  - Dữ liệu do lần chạy tạo mang mã lần chạy (header hay trường) khi hệ thống có chỗ ghi; dọn đúng các mã đó bằng lệnh dọn riêng chạy sau lần chạy (k6 không gọi `teardown()` khi `setup()` lỗi); dọn sót khác 0 thì lần chạy fail; không xoá rộng theo mẫu tên.
  - Hệ thống không có chỗ ghi mã lần chạy, hay tự xoá dữ liệu theo trần dung lượng: dựng lại container của hệ thống và cơ sở dữ liệu (xoá cả volume) trước mỗi lần chạy chính thức, ghi số dòng lúc bắt đầu (PF-07).
- **Vì sao**: tải tạo dữ liệu nhiều hơn test chức năng hàng bậc; dữ liệu tích từ lần trước làm độ trễ lần sau khác (hệ thống có câu xoá chạy mỗi lần ghi, chi phí tăng theo cỡ bảng).
- **Kiểm bằng**: máy: `run-k6.mjs` ghi số dòng lúc đầu; qa-reviewer CK-PF-14.
- **Hiệu lực**: Bắt buộc cho "chỉ đụng dữ liệu của mình, dọn đúng id hoặc dựng lại" (P PW-23); Khuyến nghị cho phần còn lại
- **Nguồn**: P PW-23, PW-34; O k6 test lifecycle; K (lần thử môi trường của topic, 2026-12-23); hướng dẫn QA v0.2 PF-12

## 6. Bug và CI

### PF-11. Severity của bug hiệu năng theo mức vượt NFR ở tải mong đợi
- **Quy tắc**:
  - Bug hiệu năng chỉ báo khi vượt NFR lặp lại ở ≥ 3 lần (PF-04); một lần vượt là quan sát ở `triage.md`.
  - Severity theo C-16 với khung: Critical: mất dữ liệu hay sập ở tải mong đợi; High: vượt NFR chính ở tải mong đợi; Medium: vượt chỉ ở stress / spike mà requirement có nói; Low: vượt nhỏ ngoài NFR chính.
  - Bug ghi phân vị, tỉ lệ lỗi, tải lúc xảy ra, số lần chạy, mã lần chạy, so baseline.
- **Vì sao**: C-16 yêu cầu bảng tiêu chí viết sẵn; một lần vượt có thể là dao động.
- **Kiểm bằng**: qa-reviewer CK-PF-13; CK-DEF-03.
- **Hiệu lực**: Khuyến nghị
- **Nguồn**: P C-16; hướng dẫn QA v0.2 PF-11

### PF-13. CI dùng chung không đo SLO chặt
- **Quy tắc**:
  - CI của code mẫu không bắn tải: chạy test đơn vị, `check-k6`, `check-docs`, kiểm `slo.md` khớp bản đã commit.
  - Đồ án dựng hệ thống được test trong runner thì chỉ chạy hình `ci` (smoke ngắn, ngưỡng rộng, tỉ lệ lỗi và `checks`); NFR chặt và so baseline chỉ chạy trên môi trường riêng.
- **Vì sao**: máy ảo nhiều thuê bao làm cùng code ra số khác nhau; CI đỏ giả làm mất niềm tin vào cả bộ test (lời dặn 5).
- **Kiểm bằng**: qa-reviewer CK-CI-01 khi PR sửa workflow.
- **Hiệu lực**: Khuyến nghị
- **Nguồn**: lời dặn 5; hướng dẫn QA v0.2 PF-13

## Đã bỏ

Chưa có quy tắc bỏ.

## Nguồn

- Đề xuất PF-01 → PF-14 của hướng dẫn QA v0.2 mục 4.3 và hướng dẫn PM v0.2 mục 2.2 (bản lưu ở `reviews/`, chỉ ở kit); giữ số của đề xuất làm số chính thức; PF-15 mới từ mục 4.2.3, 4.2.4 của hướng dẫn QA.
- Sửa theo kiểm nguồn 2026-12-23 ([sources-core.md](sources-core.md) mục 2.11): `dropped_iterations` (PF-09), mã thoát 99 (PF-05), `teardown()` không chạy khi `setup()` lỗi (PF-12), breakpoint "chỉ môi trường riêng" là luật của kit (PF-02).
- Bài học của hai đồ án dựng từ kit (W, S) áp từ đầu: máy kiểm đích có ca đỏ (PF-02), kết quả không lộ token (PF-14).
- Hiệu lực: PF-02 theo C-47 và quyết định chủ kit 25; PF-04 theo C-07; phần Bắt buộc của PF-05, PF-08, PF-12 theo nguồn P đã trích; còn lại Khuyến nghị tới khi đồ án thật dùng.
