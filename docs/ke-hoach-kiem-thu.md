# Kế hoạch kiểm thử và họp khởi động (Test kickoff)

Kế hoạch kiểm thử hiệu năng phía máy chủ của luồng gợi ý pizza QuickPizza chạy cục bộ, bằng k6 trong Docker, theo qa-agent-kit topic `performance-k6`.

- **Phiên bản**: 1.1 · 2026-12-23
- **Người duyệt**: chủ đồ án · **Trạng thái**: đã duyệt ngày 2026-12-23 ở HITL #1 (ủy quyền cho orchestrator, Q11 và bảng Cổng ủy quyền của `qa-runs/quickpizza-recommendation/q-and-a.md`; PM + QA xác nhận trước 2026-12-30)
- **Phạm vi**: QuickPizza 0.15.32, feature `quickpizza-recommendation`
- **Khung**: ISO/IEC/IEEE 29119-3 (mẫu Test Plan), rút gọn; `docs/qa-kit/template-test-plan-core.md`
- **Liên quan**: `docs/qa-kit/glossary-core.md`, `docs/qa-kit/glossary-performance-k6.md` · `docs/he-thong-duoc-test.md`

## 1. Bối cảnh và mục tiêu kiểm thử

- Đồ án tự học chạy trọn pipeline kiểm thử hiệu năng của qa-agent-kit trên một hệ thống thật, từ tiếp nhận tới báo cáo hoàn tất.
- Mục tiêu 1 (RQ-1): ở tải mong đợi, `POST /api/pizza` có đạt ngưỡng thời gian phản hồi và tỉ lệ lỗi đã duyệt không, kết luận từ ≥ 3 lần chạy có dấu vân tay môi trường.
- Mục tiêu 2 (RQ-2, RQ-3): quan sát hệ thống ở tải căng (stress) và đột biến (spike): còn trả lời đúng, độ trễ đuôi, hồi phục.
- Mục tiêu 3 (RQ-4): quan sát độ trễ và bộ nhớ khi chạy liên tục 30 phút (soak).
- Mục tiêu 4: ghi lại vấn đề của mẫu kit gặp khi chạy thật.

## 2. Hệ thống được test và tính năng

| Hệ thống | Feature | Mã | Người duyệt |
|---|---|---|---|
| QuickPizza 0.15.32 + PostgreSQL 18.7 | Luồng gợi ý pizza, kèm tải nền đọc | `quickpizza-recommendation` | chủ đồ án |

- **Bản công khai để tham khảo**: repo nguồn https://github.com/grafana/quickpizza (Apache-2.0)
- **Môi trường chạy test**: `http://127.0.0.1:3333`, `http://qp-app:3333`, container riêng ghim digest; lý do: tải chỉ vào môi trường riêng, dữ liệu dựng lại được, số đo không qua Internet (`docs/he-thong-duoc-test.md`)

## 3. Phân tích rủi ro và chiến lược theo tính năng

- **Khả năng (K)**: 3 = đã thấy dấu hiệu ở số đo có sẵn; 2 = cơ chế có thật trong hệ thống (câu xoá mỗi lần ghi, 2 CPU cho mọi request), chưa đo; 1 = số đo có sẵn cho thấy còn dư nhiều.
- **Ảnh hưởng (A)**: 3 = hành trình chính hỏng hay sai nội dung ở tải mong đợi; 2 = chỉ ở tải căng, đột biến hay sau chạy lâu, có cách giảm (giới hạn nhịp, mở rộng); 1 = số đo phụ.
- **Mức**: K × A = 1 – 2 **Thấp**, 3 – 4 **Trung bình**, 6 – 9 **Cao**.

| Rủi ro | K | A | Mức | Lý do |
|---|---|---|---|---|
| R-1 Độ trễ gợi ý vượt ngưỡng ở tải mong đợi | 1 | 3 | 3 Trung bình | K: p95 khoảng 110 ms ở 20 iteration/giây, gấp đôi tải mong đợi (O-05, lần thử của topic); A: hành trình chính |
| R-2 Lỗi, phản hồi sai nội dung khi tải tăng | 2 | 3 | 6 Cao | K: mọi request dùng chung 2 CPU, chưa đo ở nhịp trên 20; A: sai nội dung là lỗi chức năng của hành trình chính |
| R-3 Độ trễ đuôi bùng khi vượt năng lực CPU (stress, spike) | 2 | 2 | 4 Trung bình | K: ngoại suy CPU 105–190 % trên trần 200 % ở 100 iteration/giây; A: chỉ khi tải vượt mong đợi |
| R-4 Suy giảm dần khi dữ liệu chạm trần, rò bộ nhớ (soak) | 2 | 2 | 4 Trung bình | K: câu xoá chạy mỗi lần ghi khi bảng chạm 5 000 (O-06); A: chỉ sau chạy lâu |

**Mức rủi ro quyết định gì**: Cao: ca đối chứng làm lỗi chính thức, chấm ở mọi loại test, bằng chứng hai phía; Trung bình: ca đối chứng làm chậm, một lần chạy mỗi loại (Q5 ý i), lặp tới 3 lần khi vượt.

| Tính năng | Rủi ro chính | Mức | Loại test | Kỹ thuật thiết kế | Dữ liệu | Môi trường | Tự động / tay |
|---|---|---|---|---|---|---|---|
| `quickpizza-recommendation` | R-1 → R-4 | Cao (R-2) | smoke, ca đối chứng, average-load ×3, stress, spike, soak | Mô hình tải (định luật Little), ca đối chứng làm chậm, làm lỗi, phân tích giá trị biên của ngưỡng (làm chậm 1,5 s quanh ngưỡng 1 s, 11 s quanh ngưỡng 10 s) | 4 bộ ràng buộc xoay vòng, một người dùng mỗi lần chạy | Docker cục bộ, dựng lại mỗi lần chính thức | Tự động (k6) |

## 4. Phạm vi trong và ngoài

- **Trong phạm vi**: `POST /api/pizza` (chấm điểm); `GET /api/pizza/{id}`, `GET /api/ingredients/{type}` (tải nền, không chấm điểm); `GET /api/quotes` (canary); loại test smoke, ca đối chứng, average-load, stress, spike, soak.
- **Ngoài phạm vi**, mỗi mục một lý do:
  - breakpoint: yêu cầu không hỏi năng lực tối đa (PF-02);
  - chấm sao, hành trình đầy đủ: lời yêu cầu chỉ nêu luồng gợi ý;
  - hiệu năng trình duyệt: topic chỉ đo phía máy chủ qua HTTP;
  - bản demo công khai: bên thứ ba (PF-02);
  - tối ưu mã của hệ thống: ngoài vai của đội test.
- Bảng phủ endpoint × loại test: `qa-runs/quickpizza-recommendation/spec-review.md` mục 4.
- **Tải trên hệ thống dùng chung**: không; môi trường riêng trên máy của chủ đồ án.

## 5. Cách tiếp cận

- **Quy trình**: pipeline `docs/qa-kit/pipeline-performance-k6.md`, `[0a]` → `[9]`; qa-reviewer (agent con độc lập) soát sau mỗi bước; cổng HITL #0 → #3, pre-flight, commit.
- **Mức test**: kiểm thử hệ thống qua HTTP, phía máy chủ.
- **Loại test**: smoke → ca đối chứng → average-load ×3 → stress, spike, soak (PF-15).
- **Kỹ thuật thiết kế**: mô hình tải từ số nghiệp vụ theo định luật Little (`workload-model.md`); ca đối chứng làm chậm, làm lỗi đặt quanh ngưỡng (giá trị biên).
- **Oracle**: threshold của k6 sinh từ dòng `nfr.csv` đã duyệt (PF-01, PF-05); mỗi loại test một nhóm NFR riêng (NFR-1 → NFR-3 average-load, NFR-4, NFR-5 stress, NFR-6, NFR-7 spike, NFR-8, NFR-9 soak); check đọc nội dung phản hồi; không lấy ngưỡng từ hành vi hiện tại, không nới sau khi thấy kết quả (PF-08).
- **Chứng minh oracle đỏ được**: mỗi NFR có ca đối chứng chính thức cùng hình tải với NFR đó, kết cục `control-red-on-target`, trước lần chạy chấm điểm.
- **Kết luận**:
  - theo từng NFR trong `slo.md` sinh bằng `npm run slo`: đạt khi ≥ 3 lần hợp lệ cùng kịch bản đạt và ca đối chứng đã đỏ; NFR-1 → NFR-3 từ average-load ×3;
  - stress, spike, soak chạy một lần (Q5 ý i): NFR-4 → NFR-9 ra "chưa đủ bằng chứng" khi không vượt; đó là lệch khỏi định nghĩa xong do ngân sách, người duyệt đã chấp nhận (Q15);
  - stress, spike vượt ngưỡng: chạy thêm tới 3 lần; còn 1–2 lần hỏng thì giữ "chưa kết luận", không gọi là bug; soak vượt: dừng và hỏi;
  - stress, spike ra `canary-abort` hay `load-not-delivered`: không chấm NFR, là câu trả lời "không giữ được nhịp X" cho RQ-2, RQ-3 (Q15), ghi ở `triage.md` và báo cáo;
  - dữ liệu của baseline dưới trần 5 000 pizza; soak so dưới trần và ở trần (Q14).
- **Bằng chứng hai phía**: số đo k6 và histogram phía máy chủ ở `/metrics`, mẫu `docker stats` của ba container; ảnh chụp CPU của mọi container trên máy trước mỗi lần chạy chính thức (PF-09).
- **Bug đã biết**: không áp dụng (chưa có bug).
- **Tái hiện độc lập**: bug hiệu năng cần ≥ 3 lần vượt cùng kịch bản, cùng dấu vân tay, cộng một phép đo khác đường (request đơn lẻ, số đo phía máy chủ).
- **Hồi quy theo CI**: CI không tạo tải; dựng lại `slo.md` từ kết quả đã commit và so với bản commit (PF-13).
- **Tự động hóa**: k6 2.4.0 trong Docker; script Node không gói.

### 5.1 Quản lý bug: severity và priority

- **Severity** (PF-11, C-16), NFR chính là NFR-1 → NFR-3 (average-load):

| Severity | Khi nào | Ví dụ của đồ án |
|---|---|---|
| Critical | Mất dữ liệu hay sập ở tải mong đợi | Ứng dụng khởi động lại, canary dừng lần chạy ở 10 iteration/giây |
| High | Vượt NFR chính ở tải mong đợi | p95 gợi ý > 1 s ở ≥ 3 lần average-load; NFR-8, NFR-9 ở soak (cùng nhịp mong đợi, sau chạy lâu) |
| Medium | Vượt chỉ ở stress, spike | NFR-4 → NFR-7 vượt ở ≥ 3 lần |
| Low | Vượt nhỏ ngoài NFR chính | Số đo phụ (tải nền) lệch xa baseline |

- **Priority** (C-16, chấm riêng, không suy từ severity), theo câu hỏi "gấp sửa tới đâu":

| Priority | Khi nào | Ví dụ |
|---|---|---|
| P1 | Chặn kết luận của RQ-1 hay ảnh hưởng mọi người dùng ở giờ cao điểm hằng ngày | Lỗi ở tải mong đợi |
| P2 | Chỉ khi có sự kiện đã lên lịch vượt tải mong đợi (khuyến mãi, thông báo đẩy) | Vượt ở spike trước một đợt khuyến mãi đã định |
| P3 | Không có sự kiện nào sắp tới chạm tới tải đó; chỉ thấy ở số đo phía máy chủ | Vượt ở stress, chưa có kế hoạch khuyến mãi |

- QuickPizza không có đội sửa: bug giữ `Deferred` theo quyết định HITL #3.
- **Bug chỉ khi** vượt NFR lặp lại ở ≥ 3 lần (PF-04); một lần vượt là quan sát ở `triage.md`.

### 5.2 Cỡ mẫu và số lần lặp

- **Kết quả không tất định**: có (độ trễ dao động giữa các lần).
- **Đơn vị, N viết trước khi đo**: lần chạy chính thức hợp lệ; N = 3 cùng kịch bản, cùng dấu vân tay cho baseline; stress, spike, soak N = 1 (Q5 ý i), tới 3 khi vượt.
- **Báo dao động**: min / trung vị / max theo PF-04 (quy tắc topic thay khoảng tin cậy của core).
- **Nhãn chập chờn**: không dùng (PF-04).

## 6. Môi trường và dữ liệu test

| Thành phần | Giá trị |
|---|---|
| Hệ thống | QuickPizza 0.15.32 (2 CPU, 512 MiB) + PostgreSQL 18.7 (1 CPU, 512 MiB), ảnh ghim digest (`docker-compose.yml`) |
| Máy tạo tải | k6 2.4.0 ghim digest, cùng máy; Docker 18 CPU, RAM máy ảo 7,5 GiB; hai container khác không thuộc đồ án chạy trên máy |
| Dữ liệu | Một người dùng tự đăng ký mỗi lần chạy; 4 bộ ràng buộc xoay vòng; môi trường dựng lại trước mỗi lần chạy chính thức |
| Bí mật | Không có; token chỉ trong bộ nhớ của k6, xoá khỏi tóm tắt (PF-14) |

### 6.1 Giới hạn tác động lên hệ thống được test
- **Đích được phép**: `http://qp-app:3333`, `http://127.0.0.1:3333` (`qa-targets.json`); k6 chỉ nối mạng Docker `internal`; mọi host khác bị chặn bằng máy (C-47, PF-02).
- **Cho phép tải**: `intake.md` mục 12 và Q5: khung giờ 2026-12-23 → 2026-12-30, trần 100 iteration/s, ngân sách 75–130 phút máy.
- **Dừng khẩn**: canary `GET /api/quotes` (lỗi ≥ 10 % hay p95 ≥ 1 s thì k6 tự dừng); dừng tay khi Docker lỗi, máy tạo tải bão hoà.

## 7. Tiêu chí bắt đầu, kết thúc, tạm dừng
**Tiêu chí bắt đầu (entry)**
- Smoke chính thức đạt trước mọi lần chạy lớn hơn smoke.
- `nfr.csv` đã duyệt ở HITL #1 và đã commit trước lần chạy chính thức đầu tiên; kịch bản đã duyệt ở HITL #2; `pre-flight.md` đã duyệt trước lần chạy lớn hơn smoke.
- `npm test`, `npm run check:k6` 0 lỗi; ca đối chứng nháp thoát 99 đúng threshold.

**Tiêu chí kết thúc (exit)**

**Nhóm 1: quy trình** (`docs/qa-kit/pipeline-performance-k6.md` mục 11, đủ mọi dòng)
- Mỗi NFR đã duyệt có ca đối chứng chính thức đỏ đúng threshold.
- Mỗi NFR đã duyệt có kết luận đạt hay không đạt trong `slo.md` từ lần chạy hợp lệ; ngoại lệ đã duyệt: NFR-4 → NFR-9 có thể là "chưa đủ bằng chứng" (Q15).
- Mọi kịch bản đã chạy đủ số lần kế hoạch hay có lý do; review mọi bước đã chạy.
- Kết quả không chứa token; môi trường dọn; bảng Cổng ủy quyền có ngày xác nhận.

**Nhóm 2: sẵn sàng phát hành**: hệ thống mẫu không phát hành; báo cáo ghi giới hạn môi trường và khuyến nghị.

**Tiêu chí tạm dừng**: `generator-saturated`, `env-issue` ở lần chạy mới nhất; hết khung giờ hay ngân sách phút máy (75–130 phút, tính lần chạy chính thức và lần nháp có tải; dừng và hỏi trước khi vượt); canary dừng lần chạy ở average-load hay soak.

**Tiêu chí chạy lại**: điều kiện gây tạm dừng đã hết, môi trường dựng lại sạch.

## 8. Lịch và sản phẩm bàn giao

Lịch dự kiến; mốc lùi ghi ở "Lịch sử thay đổi".

| Mốc | Hoạt động | Sản phẩm bàn giao |
|---|---|---|
| 2026-12-23 | Tiếp nhận, dựng dự án, bước 0 | `intake.md`, `CLAUDE.md`, `docs/he-thong-duoc-test.md` |
| 2026-12-23 | NFR, mô hình tải, kịch bản | `nfr.csv`, `workload-model.md`, `scenarios.csv`, `test-data.md` |
| 2026-12-23 | Script, ca đối chứng nháp, pre-flight | `k6/journeys/pizza.js`, `pre-flight.md` |
| 2026-12-23 → 2026-12-30 | Chạy chính thức, phân loại, bảng SLO | `run-results/`, `triage.md`, `slo.md` |
| 2026-12-23 → 2026-12-30 | Review cuối, hoàn tất | `reviews/`, báo cáo hoàn tất |
| trước 2026-12-30 | PM + QA xác nhận các cổng ủy quyền | cột "Ngày xác nhận" của bảng Cổng ủy quyền |

## 9. Vai trò và trách nhiệm (RACI rút gọn)

| Việc | Chủ đồ án | Orchestrator (AI) | Agent theo bước (AI) | qa-reviewer (AI) |
|---|---|---|---|---|
| Đích, cho phép tải | A | R | – | C |
| Số nghiệp vụ, NFR, ngưỡng | A | R | R (test-design) | C |
| Kịch bản, ngân sách phút máy | A | R | R (test-impl) | C |
| Script, chạy, phân loại | I | A | R (script-gen-k6, executor-k6) | C |
| Bug, severity | A | R | R (bug-reporter) | C |
| Commit, push | A | R (commit cục bộ) | – | C |

## 10. Giao tiếp và điểm duyệt (HITL)
| Điểm duyệt | Sau bước | Người duyệt nhận | Người quyết | Đầu ra |
|---|---|---|---|---|
| HITL #0 | `[0a]` | `intake.md`, cho phép tải | orchestrator theo ủy quyền; chủ đồ án xác nhận trước 2026-12-30 | đích, phạm vi, cho phép tải |
| HITL #1 | `[1]` | `nfr.csv`, `workload-model.md`, kế hoạch này | orchestrator theo ủy quyền; chủ đồ án xác nhận | NFR `approved`, số nghiệp vụ |
| HITL #2 | `[2]` | `scenarios.csv`, ngân sách phút máy | orchestrator theo ủy quyền (vai QA lead); chủ đồ án xác nhận | `Chốt HITL #2` |
| Pre-flight | trước lần chạy lớn hơn smoke | `pre-flight.md` | orchestrator theo ủy quyền; chủ đồ án xác nhận | `Duyệt pre-flight` |
| HITL #3 | `[4]` | `triage.md`, `slo.md` | orchestrator theo ủy quyền; chủ đồ án xác nhận | bug, severity |

- Đợt 2026-12-23: chủ đồ án ủy quyền HITL #0 → #3 và pre-flight cho orchestrator; mỗi cổng một dòng ở bảng "Cổng ủy quyền" của `q-and-a.md`, PM và QA xác nhận sau đợt.

## 11. Rủi ro dự án và cách xử lý
| Rủi ro | Dấu hiệu kích hoạt | Cách xử lý | Chủ rủi ro |
|---|---|---|---|
| k6 và hệ thống tranh CPU cùng máy | CPU `qp-k6` cao, `dropped_iterations` ngay đầu lần chạy | Giới hạn CPU của ứng dụng; mẫu CPU của k6 mỗi lần chạy; `generator-saturated` (PF-09) | orchestrator |
| Container khác trên máy làm số đo dao động | CPU của container ngoài đồ án đáng kể ở ảnh chụp trước lần chạy | Không đụng tới; ghi ảnh chụp ở `triage.md`; so trong dải của baseline ×3 | orchestrator |
| Ngưỡng do AI đề xuất thành ngưỡng cho xanh, nhất là khi HITL #1 ủy quyền cho chính orchestrator | Ngưỡng đổi sau lần chạy chính thức đầu tiên | Ngưỡng có nguồn trích dẫn; `nfr.csv` commit trước lần chạy chính thức đầu tiên, mã commit ghi ở bảng Cổng ủy quyền; PM + QA đọc `git log` của `nfr.csv` khi xác nhận; `run-k6 --official` dừng khi file quyết định chưa commit (PF-08) | PM, QA khi xác nhận |
| File quyết định lần chạy đổi giữa các lần | `code_hash` khác giữa các lần | `build-slo` chỉ tính lần cùng dấu vân tay | orchestrator |
| Vượt ngân sách phút máy khi phải lặp | Phút đã dùng vượt 100 phút còn loại test chưa chạy | Dừng và hỏi (Q5 ý f); ưu tiên lặp stress, spike trước soak | orchestrator |
| Spike chạm trần CPU, canary dừng lần chạy | CPU `qp-app` gần 200 %; kết cục `canary-abort` | Ghi là câu trả lời cho RQ-3 (Q15), không đổi ngưỡng canary | orchestrator |
| k6 thiếu RAM khi cấp tới 1 020 VU ở spike | RAM `qp-k6` tăng gần RAM máy ảo Docker 7,5 GiB; k6 bị dừng | Mẫu RAM của `qp-k6` mỗi lần chạy; thiếu RAM thì `generator-saturated`, không phải bug (LPF-02) | orchestrator |
| Phiên làm việc đứt giữa soak 30 phút | Không có `run-<UTC>.json` sau thời lượng kế hoạch | Lần đó không tính; chạy lại trong khung giờ; trạng thái ở `session-notes.md` | orchestrator |
| Kết quả lộ token | `check:docs` báo `setup_data`, token | `summary.js` xoá `setup_data`; Gitleaks trước commit cuối | orchestrator |
| Quyết định ủy quyền chưa qua người | Quá hạn 2026-12-30 chưa có ngày xác nhận | Nêu ở "Cần người dùng quyết" của báo cáo | chủ đồ án |

## 12. Câu hỏi mở và giả định
- Không còn câu hỏi mở; Q1 → Q15 ở `qa-runs/quickpizza-recommendation/q-and-a.md` đã trả lời.
- Giả định: số nghiệp vụ và ngưỡng là giả định của người duyệt có trích dẫn; máy tạo tải cùng máy với hệ thống.

## Ghi chú

- Thời điểm viết: trước khi test (bản 1.0, 1.1 cùng ngày 2026-12-23).
- Kế hoạch này cho một đợt, một feature; tổng quan đồ án ở `README.md`.

## Phụ lục: biên bản họp khởi động (phiên chat tương đương, 2026-12-23)

| Quyết định | Người chốt |
|---|---|
| Một feature `quickpizza-recommendation`, tải nền không chấm điểm | chủ đồ án (lời yêu cầu) |
| Cổng HITL #0 → #3 và pre-flight ủy quyền cho orchestrator, PM + QA xác nhận sau đợt | chủ đồ án |
| Ngân sách 75–130 phút máy; soak 30 phút một lần | orchestrator theo ủy quyền (Q5) |

## Lịch sử thay đổi

| Ngày | Phiên bản | Thay đổi | Lý do |
|---|---|---|---|
| 2026-12-23 | 1.0 | Tạo kế hoạch | CK-KICKOFF-14 |
| 2026-12-23 | 1.1 | Chấm rủi ro K × A, NFR theo loại test, luật kết luận cho lần chạy một lần, `canary-abort`, "chưa kết luận"; priority tách khỏi severity; người quyết theo ủy quyền; rủi ro có dấu hiệu và chủ; duyệt ở HITL #1 | `reviews/review-test-plan.md`, `reviews/pm/20261223-kickoff.md` |
