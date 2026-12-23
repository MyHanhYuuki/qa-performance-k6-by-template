# Q&A sheet: quickpizza-recommendation

Phiếu câu hỏi duy nhất của feature: mục "Tiếp nhận" trả lời ở HITL #0, mục "Bước 1" ở HITL #1.

- **Chốt HITL #0**: ủy quyền cho orchestrator, xem bảng Cổng ủy quyền; Q1 chuyển HITL #1
- **Chốt HITL #1**: ủy quyền cho orchestrator, xem bảng Cổng ủy quyền
- **Chốt HITL #1 (bổ sung 1)**: ủy quyền cho orchestrator, xem bảng Cổng ủy quyền, Q16 (gộp phiếu HITL #2)
- **Chốt HITL #3 (bổ sung 1)**: chủ đồ án giao project-manager, qa-reviewer quyết (2026-12-23), Q17
- **Tổng hợp**: 17 câu (blocking: Q1, Q2, Q5 → Q11, Q14 → Q17) · Answered 17 · Open 0; Q1 trả lời bằng Q6 → Q10

## Tiếp nhận (HITL #0)

### Câu hỏi blocking
| # | Câu hỏi | Context | Đề xuất | Trả lời | Trạng thái | Ảnh hưởng tới test |
|---|---|---|---|---|---|---|
| Q1 | Không có số nghiệp vụ và NFR: ai đặt số lượt, giờ cao điểm, hệ số stress, spike và ngưỡng? | intake.md mục 4, 9; PF-01 | Người duyệt đặt ở HITL #1 dưới dạng giả định có trích dẫn (ngưỡng thời gian phản hồi theo mốc 0,1 / 1 / 10 giây của Nielsen; tỉ lệ lỗi theo ngân sách lỗi); test-design đề xuất, không tự chốt | Người có quyền đặt số: người duyệt HITL #1 (ủy quyền cho orchestrator); giá trị chốt ở Q6 → Q10 | Answered | oracle, kịch bản |
| Q2 | Đích được phép chỉ `http://qp-app:3333` (trong mạng Docker) và `http://127.0.0.1:3333` (từ máy); `localhost`, `::1` cùng cổng tính là một đích với `127.0.0.1`? | intake.md mục 6 | Có; mọi host, cổng khác bị chặn; bản demo công khai và registry không phải đích | Đồng ý đề xuất | Answered | đích |
| Q5 | Cho phép tải, từng ý: (a) người cho phép: chủ đồ án; (b) môi trường riêng trên máy của chủ đồ án; (c) khung giờ 2026-12-23 → 2026-12-30; (d) tải tối đa 100 iteration/s; (e) soak 30 phút một lần; (f) ngân sách phút máy 75–130 phút; (g) dừng khi canary hỏng, Docker lỗi, máy tạo tải bão hoà; (h) không dừng, không sửa hai container ngoài đồ án đang chạy trên máy, ghi chúng vào pre-flight và `triage.md`; (i) kết luận theo NFR ở tải mong đợi lấy từ average-load ×3 cùng kịch bản, cùng dấu vân tay (PF-04); stress, spike, soak chạy một lần mỗi loại theo ngân sách, kết quả là quan sát so với cùng ngưỡng; loại nào vượt ngưỡng thì xử lý theo Q15 (stress, spike chạy thêm tới 3 lần; soak dừng và hỏi) | intake.md mục 6, 12; `docs/qa-kit/setup-env-performance-k6.md` mục 2, 4; PF-04, PF-10 | Đồng ý (a) → (i) | (a) đồng ý; (b) đồng ý; (c) đồng ý, quá hạn thì HITL #0 bổ sung; (d) đồng ý, xem lại ở HITL #2; (e) đồng ý; (f) đồng ý, vượt thì dừng và hỏi; (g) đồng ý; (h) đồng ý; (i) đồng ý: báo cáo ghi rõ câu hỏi "chịu tải căng, đột biến ra sao", "chạy lâu có suy giảm không" được trả lời bằng quan sát của một lần chạy; `slo.md` gộp mọi lần hợp lệ theo NFR (cách tính của `build-slo`), báo cáo tách cột theo loại test | Answered | lịch chạy, kịch bản, cách kết luận |

### Câu hỏi non-blocking
| # | Câu hỏi | Context | Đề xuất | Trả lời | Trạng thái | Ảnh hưởng tới test |
|---|---|---|---|---|---|---|
| Q3 | Ngân sách request khám phá 50 request đơn lẻ (kiểm cách xác thực, dạng phản hồi, `/metrics`)? | intake.md mục 6 | 50 | Đồng ý đề xuất | Answered | khám phá |
| Q4 | Tài khoản: mỗi lần chạy `setup()` đăng ký người dùng mới rồi đăng nhập lấy token, không dùng tài khoản có sẵn `default`, không lưu bí mật? | intake.md mục 3; `docs/qa-kit/setup-env-performance-k6.md` mục 5 | Đồng ý; token xoá khỏi tóm tắt (PF-14) | Đồng ý đề xuất | Answered | dữ liệu test |

## Bước 1 (HITL #1)

### Câu hỏi blocking
| # | Câu hỏi | Context | Đề xuất | Trả lời | Trạng thái | Ảnh hưởng tới test |
|---|---|---|---|---|---|---|
| Q6 | Số nghiệp vụ: 180 000 lượt gợi ý mỗi ngày, 20 % rơi vào giờ cao điểm, nên tải mong đợi 10 iteration/giây? | `workload-model.md` mục 1, 4; Q1 | Duyệt làm giả định của người duyệt (không có số thật) | Đồng ý đề xuất | Answered | kịch bản, tải |
| Q7 | NFR-1 (average-load) và NFR-8 (soak): p95 thời gian phản hồi `POST /api/pizza` < 1 000 ms, theo mốc 1,0 giây của Nielsen? Số đo đã có: p95 khoảng 110 ms ở 20 iteration/giây (`docs/qa-kit/tooling-performance-k6.md` mục 4), nên ngưỡng dư khoảng 9 lần; hồi quy so baseline dùng dải dao động của PF-04, không dùng NFR-1 | `nfr.csv`; `docs/qa-kit/sources-core.md` mục 2.11 (Nielsen 1993, cập nhật 2014) | Duyệt; mốc là thời gian người dùng cảm nhận đầu cuối, dùng cho API là giả định nghiêng về phía nới, báo cáo ghi rõ | Đồng ý đề xuất | Answered | oracle |
| Q8 | NFR-4 (stress), NFR-6 (spike): p95 `POST /api/pizza` < 10 s, theo mốc 10 giây của Nielsen (giới hạn giữ sự chú ý); mỗi loại test một dòng NFR riêng để kết luận không gộp loại (review PM-1)? `maxVUs` tính theo W ở ngưỡng này (510, 1 020) để đo được tới 10 s; ca đối chứng làm chậm 11 s cho mỗi hình | `nfr.csv`; `workload-model.md` mục 4 | Duyệt | Đồng ý đề xuất | Answered | oracle, kịch bản |
| Q9 | NFR-2: tỉ lệ request `POST /api/pizza` lỗi < 1 % ở average-load; NFR-3, NFR-5, NFR-7, NFR-9: tỉ lệ check nội dung đạt > 99 % ở từng loại test? 1 % do người duyệt chọn (không phải 0,1 %): hệ thống mẫu, không có SLO của sản phẩm; khái niệm ngân sách lỗi theo Google SRE Book ch. 3, 4; ISTQB CT-PT v1.0 mục 4.4 không khuyên đòi 100 % (`docs/qa-kit/sources-core.md` mục 2.11) | `nfr.csv` | Duyệt làm giả định của người duyệt | Đồng ý đề xuất | Answered | oracle |
| Q10 | Stress 5 lần tải mong đợi (50 iteration/giây), spike đỉnh 10 lần (100 iteration/giây) trên nền tải mong đợi? Hình spike của code mẫu đặt nền bằng 1/10 đỉnh, khớp hệ số 10 | `workload-model.md` mục 1, 4; Q5 ý d | Duyệt làm giả định | Đồng ý đề xuất | Answered | kịch bản |
| Q11 | Duyệt kế hoạch test `docs/ke-hoach-kiem-thu.md` bản 1.1 (feature đầu tiên, CK-KICKOFF-17), sau review `reviews/review-test-plan.md` và lượt sửa? | `reviews/review-test-plan.md`; `reviews/pm/20261223-kickoff.md` | Duyệt bản 1.1 | Duyệt bản 1.1; kế hoạch do orchestrator viết và duyệt theo ủy quyền, PM + QA xác nhận sau đợt | Answered | phạm vi, tiêu chí |
| Q14 | Baseline chạy từ cơ sở dữ liệu gần rỗng (3 pizza; 5 phút tạo khoảng 3 000 pizza, chưa chạm trần 5 000 và câu xoá mỗi lần ghi); soak chạm trần ở khoảng giây 500, stress ở khoảng giây 143, spike ở khoảng giây 120 (Q16). Chấp nhận và ghi giới hạn, hay nạp dữ liệu trước? | review test-design B-01; `spec-review.md` O-06 | Chấp nhận: kết luận RQ-1 ghi rõ "dữ liệu dưới trần"; soak cùng nhịp chạm trần ở khoảng giây 500, nằm trong phần `early` (0 → 600 giây), nên so `early` (phần lớn dưới trần) với `mid`, `late` (ở trần); nạp trước tới trần ghi vào "Cải tiến trong tương lai" | Đồng ý đề xuất | Answered | cách kết luận |
| Q15 | Kết cục của stress, spike: `canary-abort` hay `load-not-delivered` (hệ thống không giữ được nhịp) không chấm NFR nhưng là câu trả lời cho RQ-2, RQ-3 ("không chịu được nhịp X"), ghi ở `triage.md` và báo cáo; ngưỡng canary không đổi. NFR-4 → NFR-9 chấm từ một lần chạy nên `slo.md` ghi "chưa đủ bằng chứng" khi không vượt: chấp nhận theo Q5 ý i? Vượt ngưỡng ở stress, spike thì chạy thêm tới 3 lần; còn 1–2 lần hỏng sau 3 lần thì giữ "chưa kết luận", không gọi là bug. Soak vượt: dừng và hỏi (lặp soak vượt ngân sách 130 phút) | review test plan A-01, A-02; PM-1, PM-4 | Chấp nhận như câu hỏi; báo cáo ghi rõ đây là lệch khỏi định nghĩa xong (`docs/qa-kit/pipeline-performance-k6.md` mục 11) do ngân sách | Đồng ý đề xuất. Sau đợt (2026-12-23, PM + QA thay chủ đồ án): chấp nhận ngoại lệ cho NFR-4, NFR-5, NFR-8, NFR-9; NFR-6, NFR-7 đi tiếp theo Q17 | Answered | cách kết luận, ngân sách |

### Câu hỏi non-blocking
| # | Câu hỏi | Context | Đề xuất | Trả lời | Trạng thái | Ảnh hưởng tới test |
|---|---|---|---|---|---|---|
| Q12 | "Chạy lâu có suy giảm không" (RQ-4) không có ngưỡng có nguồn cho mức tăng: ghi là quan sát từ soak (p95 của ba phần đầu, giữa, cuối lần chạy qua tag `phase`; RAM container theo thời gian; số đo phía máy chủ), không thành NFR? | RN-05; `spec-review.md` mục 5 | Đồng ý; NFR-8, NFR-9 vẫn chấm soak | Đồng ý đề xuất | Answered | cách kết luận |
| Q13 | Tải nền: 2 lần đọc mỗi gợi ý, trong cùng iteration, không chấm điểm? | RN-02; `workload-model.md` mục 2 | Đồng ý | Đồng ý đề xuất | Answered | kịch bản |

## Sau HITL #1

### Câu hỏi blocking
| # | Câu hỏi | Context | Đề xuất | Trả lời | Trạng thái | Ảnh hưởng tới test |
|---|---|---|---|---|---|---|
| Q16 | Stress chạm trần 5 000 pizza ở khoảng giây 143, spike ở khoảng giây 120 (giữa phần đỉnh), nên p95 của NFR-4, NFR-6 đo lẫn trạng thái dưới trần và ở trần. Chấp nhận và ghi giây chạm trần ở `triage.md` (đọc từ số dòng và tag `phase` khi cần), hay nạp dữ liệu trước? | review test-impl B-01; `test-data.md` mục 3 | Chấp nhận: stress, spike trong thực tế cũng chạy trên bảng đầy; ghi giới hạn ở báo cáo, nạp trước vào "Cải tiến trong tương lai" | Đồng ý đề xuất | Answered | cách kết luận |

### Câu hỏi non-blocking
| # | Câu hỏi | Context | Đề xuất | Trả lời | Trạng thái | Ảnh hưởng tới test |
|---|---|---|---|---|---|---|

## Sau HITL #3

### Câu hỏi blocking
| # | Câu hỏi | Context | Đề xuất | Trả lời | Trạng thái | Ảnh hưởng tới test |
|---|---|---|---|---|---|---|
| Q17 | NFR-6, NFR-7 (spike, đã duyệt) chỉ có ba lần `load-not-delivered`, nên ở lại N/A. Chọn một đường: (a) đổi thành quan sát, `approved` = no; (b) chạy lại sau khi sửa cấu hình VU (`preAllocatedVUs`, `maxVUs` theo nhịp đỉnh × W ở ngưỡng); (c) ghi "không đạt" kèm lý do có số đo | `triage.md` mục 2.3; báo cáo mục 9; đường ba lựa chọn của kit bản sau f6bfd6e (pipeline mục 6.1), áp ở mức tài liệu | (b), hoãn sang báo cáo mục 9 | (b), hoãn (PM + QA thay chủ đồ án, 2026-12-23). Giữ `approved` = yes, ngưỡng, `scenarios.csv`; NFR-6, NFR-7 ở lại N/A tới lần chạy lại. Vì sao: số iteration bỏ (150 / 229 / 218) gần bằng số VU khởi tạo giữa chừng (147 / 217 / 209), là lỗi cấu hình testware sửa được; check ở đỉnh 0,979 và 0,987 (lần 2, 3) dưới 0,99 nên không bỏ oracle. Không (a): phải bỏ NFR-6, NFR-7 khỏi `nfr_ids` của SCN-06, SCN-09, sửa file quyết định lần chạy sau lần chạy chính thức (PF-08). Không (c): canary không dừng (p95 ≤ 5,4 ms), p95 ở đỉnh 2,1–2,9 s dưới ngưỡng 10 s, nguyên nhân chưa tách được; `build-slo` của đồ án không có lệnh ghi quyết định này | Answered | cách kết luận, kịch bản đợt sau |

## Cổng ủy quyền
| Cổng | Người được ủy quyền | Phạm vi | Ngày ủy quyền | Hạn xác nhận | Ngày xác nhận của chủ đồ án |
|---|---|---|---|---|---|
| HITL #0 | orchestrator (agent AI) | Phạm vi, đích (`http://qp-app:3333`, `http://127.0.0.1:3333`, bí danh loopback), cho phép tải (Q5 ý a → i), ngân sách khám phá 50 request; trả lời Q2 → Q5; Q1 chuyển HITL #1 | 2026-12-23 | 2026-12-30 | 2026-12-23 (chủ đồ án giao PM, QA xác nhận) |
| HITL #1 | orchestrator (agent AI) | Trả lời Q6 → Q15; duyệt `nfr.csv` NFR-1 → NFR-9 (`approved` = yes), số nghiệp vụ và quy đổi ở `workload-model.md` mục 1 → 5, kế hoạch test bản 1.1 | 2026-12-23 | 2026-12-30 | 2026-12-23 (chủ đồ án giao PM, QA xác nhận) |
| HITL #2 | orchestrator (agent AI) | Duyệt `scenarios.csv` SCN-01 → SCN-10 (hình tải, VU, ca đối chứng theo hình của từng nhóm NFR), `test-data.md`, ngân sách phút máy (chính thức khoảng 66–92 phút, nháp khoảng 10 phút); trả lời Q16 | 2026-12-23 | 2026-12-30 | 2026-12-23 (chủ đồ án giao PM, QA xác nhận) |
| Pre-flight | orchestrator (agent AI) | Duyệt `pre-flight.md`: kịch bản, khung giờ, ngân sách 66–92 phút, tiêu chí dừng; `nfr.csv` đã commit ở `0031c78` trước lần chạy chính thức đầu tiên (PM-5) | 2026-12-23 | 2026-12-30 | 2026-12-23 (chủ đồ án giao PM, QA xác nhận) |
| HITL #3 | orchestrator (agent AI) | Không có bug (không NFR nào vượt ≥ 3 lần trên lần chạy hợp lệ); ba lần spike `load-not-delivered` là câu trả lời cho RQ-3 theo Q15, không loại, không đổi ngưỡng; quan sát O-07 (`triage.md` mục 3) | 2026-12-23 | 2026-12-30 | 2026-12-23 (chủ đồ án giao PM, QA xác nhận) |

Chủ đồ án ủy quyền các cổng HITL #0 → #3 và cổng pre-flight của đợt này cho orchestrator; mỗi cổng thêm một dòng ở bảng trên khi quyết định; PM và QA xem lại, chủ đồ án điền cột "Ngày xác nhận của chủ đồ án" sau đợt chạy.

### Căn cứ xác nhận (2026-12-23)
Chủ đồ án giao project-manager và qa-reviewer xem lại năm dòng trên thay mình; hai vai cùng xác nhận, không đổi quyết định nào. Hai vai cũng quyết thay chủ đồ án ngoại lệ Q15 (chấp nhận) và Q17 (đường b).

| Cổng | Căn cứ |
|---|---|
| HITL #0 | Đích và Q5 ý a → i khớp `intake.md`, kế hoạch test; đợt dùng khoảng 80 / 75–130 phút máy, 14 / 50 request khám phá, chạy trong khung 2026-12-23 → 2026-12-30; hai container ngoài đồ án ở 0,00–0,04 % CPU, không bị dừng hay sửa (`triage.md`) |
| HITL #1 | NFR-1 → NFR-9 có nguồn trích (mốc Nielsen, khái niệm ngân sách lỗi); `nfr.csv` chỉ đổi ở commit `0031c78`, trước lần chạy chính thức đầu, không nới sau khi thấy kết quả; ngoại lệ Q15 chấp nhận: NFR-4, NFR-5, NFR-8, NFR-9 một lần đạt với dư lớn (p95 114,9 ms / 10 s; 127,4 ms / 1 000 ms; check 1), NFR-6, NFR-7 theo Q17 |
| HITL #2 | 10 kịch bản, 5/5 ca đối chứng chính thức đỏ đúng threshold; `preAllocatedVUs` 120 của spike là điểm yếu đã biết (PM-20261223-3), không sửa sau khi thấy kết quả, sửa ở lần chạy lại của Q17 qua "Chốt HITL #2 (bổ sung 1)" |
| Pre-flight | Lần chính thức khoảng 73 phút, trong 66–92 phút; tiêu chí dừng không kích hoạt (canary không dừng lần nào); `nfr.csv`, `scenarios.csv` commit trước lần chạy chính thức đầu |
| HITL #3 | Không bug đúng luật ≥ 3 lần trên lần chạy hợp lệ; ba lần spike `load-not-delivered` đọc theo Q15 đã chốt trước, không loại, không đổi ngưỡng; bổ sung Q17 cho NFR-6, NFR-7 |

## Lịch sử thay đổi
| Ngày | Thay đổi | Lý do |
|---|---|---|
| 2026-12-23 | Tạo phiếu, mục "Tiếp nhận" Q1 → Q5 | Bước `[0a]` |
| 2026-12-23 | Q5 tách ý (a) → (i) theo review intake C-01, C-02, D-07, B-01; trả lời Q2 → Q5 theo ủy quyền; thêm dòng HITL #0 vào bảng Cổng ủy quyền | Review intake, HITL #0 |
| 2026-12-23 | Q5 ý (i) viết lại theo lượt 2 của review intake (C-01): kết luận ở tải mong đợi từ average-load ×3 | Review intake lượt 2 |
| 2026-12-23 | Thêm mục "Bước 1" Q6 → Q13 | Bước 1 |
| 2026-12-23 | NFR tách theo loại test (NFR-1 → NFR-9), thêm Q14, Q15, trả lời Q1, Q6 → Q15 theo ủy quyền; dòng HITL #1 của bảng Cổng ủy quyền | Review test-design, review kế hoạch, review PM; HITL #1 |
| 2026-12-23 | Thêm Q16 (mục "Sau HITL #1"), sửa Q14 về phần `early`; dòng HITL #2 của bảng Cổng ủy quyền | Review test-impl B-01, N; HITL #2 |
| 2026-12-23 | Thêm dòng Pre-flight, HITL #3 vào bảng Cổng ủy quyền | Pre-flight, HITL #3 |
| 2026-12-23 | Điền ngày xác nhận cho năm dòng của bảng Cổng ủy quyền, thêm mục "Căn cứ xác nhận"; ghi chấp nhận ngoại lệ ở Q15; thêm Q17 (mục "Sau HITL #3", đường b cho NFR-6, NFR-7) | Chủ đồ án giao project-manager, qa-reviewer xác nhận và quyết |
