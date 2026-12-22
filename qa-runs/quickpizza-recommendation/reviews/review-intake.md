# Review: intake, quickpizza-recommendation

Biên bản review bước `[0a]` (tiếp nhận) của feature quickpizza-recommendation, trước HITL #0.

- **Ngày · Reviewer**: 2026-12-23 · qa-reviewer (agent con độc lập, ngữ cảnh tách khỏi orchestrator)
- **Phiên bản soát**: trước commit đầu
- **Kết luận**: Cần sửa
- **Số phát hiện**: Nghiêm trọng 0, Lớn 2, Nhỏ 9, Nghi ngờ 2
- **Phạm vi · Nguồn đối chiếu**: `intake.md`, `q-and-a.md`; khung tiếp nhận, luật HITL #0, thẻ bước `[0a]`, phiếu setup-env, quy tắc và checklist của topic `performance-k6`

Lý do kết luận: còn 2 phát hiện Lớn (tài liệu trỏ về kit, đề xuất ở Q5 lệch quy tắc Bắt buộc PF-04), cả hai sửa được cục bộ bằng câu chữ và đề xuất trong hai file; phạm vi và test basis đúng.

## Phạm vi và cách kiểm

- Biên bản này do qa-reviewer viết với tư cách agent con độc lập, ngữ cảnh tách khỏi orchestrator; không dùng nhận định của orchestrator làm bằng chứng.
- Đã đọc hết `intake.md` (117 dòng) và `q-and-a.md` (52 dòng); đối chiếu với khung `template-intake-core.md`, `pipeline-principles-core.md` mục 3, 3.2, 4.1, 4.2, `pipeline-performance-k6.md` thẻ "Bước 0a", mục 2.4, 5.1, `setup-env-performance-k6.md` mục 1 → 6, `rules-performance-k6.md` (PF-04, PF-11, PF-12), `tooling-performance-k6.md` (ngưỡng canary), `checklist-performance-k6.md`.
- Máy kiểm tài liệu của topic (`npm run check:docs`) chưa có ở đồ án: trước HITL #0 thư mục đồ án chỉ có hai file của `[0a]` (đã liệt kê cây thư mục: đúng 2 file, chưa có git). Các ô máy kiểm thường bắt (tiêu đề bảng, mở đầu file) được soát bằng tay.
- Không gửi request nào tới hệ thống hay Internet, không chạy Docker (theo giao việc). Giá trị lấy từ `docker image inspect`, `docker images --digests`, `docker info`, `docker ps` và các link GitHub chưa được tự kiểm lại; xem mục "Nghi ngờ".
- Đã tự kiểm: 3 digest (QuickPizza, PostgreSQL, k6) ở `intake.md` dòng 94, 101 trùng từng ký tự với cột "Ví dụ (QuickPizza)" của `setup-env-performance-k6.md` mục 1, 3; digest rút gọn ở dòng 34 khớp đầu và đuôi digest đầy đủ; 8 100 429 824 B = 7,54 GiB khớp "7,5 GiB"; ngưỡng canary ở mục 12 (lỗi ≥ 10 %, p95 ≥ 1 s) khớp `rate<0.1`, `p(95)<1000` của `tooling-performance-k6.md`; RN-01 → RN-05 là chuỗi con nguyên văn của mục 1; `q-and-a.md` tự đếm 5 câu, 3 blocking (Q1, Q2, Q5), 5 Open, khớp dòng "Tổng hợp".
- Quét riêng tư hai file: không có đường dẫn máy, tên người dùng, email, token; cả hai file lưu LF (0 ký tự CR).

## Checklist

| Mã | Kết quả | Bằng chứng |
|---|---|---|
| CK-INT-01 | Không đạt | Phần lớn ô có nguồn; một số lựa chọn cấu hình do AI chọn từ ví dụ của phiếu mẫu ghi như giá trị đã xác nhận, không nhãn `Giả định` (D-03) |
| CK-INT-02 | Đạt một phần | Bảng nguồn có mức đọc và lý do cho 9 dòng; dòng 24 thiếu ngày và cột "Liên quan" (D-05); việc tự tìm lại tài liệu bị bỏ trong repo QuickPizza chưa kiểm được vì không gửi request (G-01) |
| CK-INT-03 | Đạt | Đích chỉ loopback và tên dịch vụ Docker; bản demo công khai, registry, host khác ghi "không" (`intake.md` dòng 56 → 59); thư mục đồ án chỉ có 2 file tài liệu, không có kết quả chạy hay nhật ký request; giao việc xác nhận chưa gửi request (C-47) |
| CK-INT-04 | Đạt | Bảng "Xung đột" có 1 dòng (dạng header xác thực), chọn theo thứ tự ưu tiên mục 3.2 (đặc tả API thắng tài liệu dạng README), không blocking vì không đổi phạm vi, đích, oracle; cột nguồn thiếu mục cụ thể (D-05) |
| CK-INT-05 | Đạt | RN-01 → RN-05 nguyên văn, có loại và chỗ kiểm (`intake.md` dòng 68 → 72) |
| CK-INT-06 | Đạt | Không chép bí mật; Q4 đề xuất không dùng tài khoản có sẵn, xoá token khỏi tóm tắt; có câu "Không thấy câu ra lệnh lạ" (C-50); oracle không suy từ code sản phẩm (script k6 mẫu của QuickPizza ghi "bỏ") |
| CK-INT-07 | Đạt một phần | 5 câu gom một lần ở mục "Tiếp nhận", mỗi câu có đề xuất; topic có lý do. Q1 thực chất thuộc HITL #1 (D-06); Q5 gộp nhiều ý và đề xuất thêm ý không có trong câu (C-02, D-07) |
| CK-PF-03 | Đạt (phần áp ở `[0a]`) | Không đích nào là bản công khai; `qa-targets.json` và test đỏ của máy kiểm đích thuộc bước 0, chưa áp |
| CK-PF-10 | Không áp | `pre-flight.md` thuộc trước lần chạy chính thức đầu tiên; mục 12 đã có điều kiện dừng tự động (canary) và dừng tay |

## A. Phát hiện mới (đã kiểm chứng trên sản phẩm thật)

Không có: bước `[0a]` không được gửi request tới hệ thống (C-47), nên không có kiểm chứng trên sản phẩm.

## B. Thiếu sót

| # | Vấn đề | Bằng chứng | Mức | Đề xuất |
|---|---|---|---|---|
| B-01 | Rủi ro "hai container không thuộc đồ án đang chạy" đã ghi nhưng không có biện pháp hay câu hỏi; số đo của mọi loại test chịu ảnh hưởng | `intake.md` dòng 82; mục 12 và Q5 không nhắc | Nhỏ | Thêm vào Q5 (hay pre-flight) một ý: không dừng hay sửa hai container đó khi chủ đồ án chưa đồng ý; dấu vân tay mỗi lần chạy ghi danh sách container đang chạy và mẫu `docker stats` của chúng (PF-07, PF-09) |
| B-02 | Bảng "Cổng ủy quyền" còn trống trong khi `intake.md` đã dùng ủy quyền làm bằng chứng cho phép | `q-and-a.md` dòng 44 → 46 trống; `intake.md` dòng 40, 41, 56, 104, 108 ghi "ủy quyền", "2026-12-23" | Nhỏ | Trước khi ghi mốc: thêm dòng cho HITL #0 (gồm cho phép tải), HITL #1, #2, #3 và pre-flight, mỗi dòng có phạm vi, ngày ủy quyền, hạn xác nhận, ô ngày xác nhận để trống; dòng `Chốt HITL #0` ở cả hai file ghi "ủy quyền cho orchestrator, xem bảng Cổng ủy quyền của q-and-a.md", không ghi ngày ở dòng mốc (`template-intake-core.md` cách dùng ý 8) |

## C. Không nhất quán giữa các file

| # | Vấn đề | Bằng chứng | Mức | Đề xuất |
|---|---|---|---|---|
| C-01 | Ngân sách phút máy và đề xuất của Q5 cho phép kết luận stress, spike, soak từ một lần chạy, trái PF-04 (Bắt buộc: mỗi kết luận từ ≥ 3 lần chạy cùng môi trường; CK-PF-08) | `q-and-a.md` Q5: "stress, spike chỉ lặp tới 3 lần khi có ứng viên bug"; `intake.md` dòng 103 "75–130 phút" lấy từ ví dụ của phiếu mẫu (smoke, đối chứng, baseline ×3, stress, spike, soak mỗi loại một lần); soak 30 phút ×3 riêng đã là 90 phút; RN-04, RN-05 hỏi kết luận ("chịu tải căng và đột biến ra sao", "chạy lâu có suy giảm không") | Lớn | Chọn một trong hai và ghi rõ ở Q5: (a) stress, spike, soak mỗi loại ≥ 3 lần, tính lại ngân sách phút máy (ước tính thêm khoảng 90–120 phút, gồm dựng lại môi trường mỗi lần theo PF-12) và khung giờ; hoặc (b) giữ một lần cho stress, spike, soak nhưng ghi kết quả là "quan sát", không phải kết luận, nêu hệ quả với RN-04, RN-05 để người duyệt quyết. Bỏ câu "chỉ lặp tới 3 lần khi có ứng viên bug" hay viết lại theo PF-04, PF-11 |
| C-02 | Q5 thêm ý ở cột "Đề xuất" không có trong câu hỏi và mục 12 của `intake.md` | Ý "stress, spike chỉ lặp tới 3 lần khi có ứng viên bug" chỉ có ở cột Đề xuất của Q5; `intake.md` mục 12 không có | Nhỏ | Đưa ý đó (sau khi sửa theo C-01) vào câu hỏi và mục 12, hoặc bỏ khỏi đề xuất |

## D. Sai kỹ thuật / sai chuẩn

| # | Vấn đề | Bằng chứng | Mức | Đề xuất |
|---|---|---|---|---|
| D-01 | Tài liệu của đồ án trỏ về kit; kit là repo riêng tư, đồ án phải tự chứa đủ. `AGENTS.md` không được copy sang đồ án nên trỏ này không mở được với người đọc đồ án; mã commit và "lần thử của kit" là bằng chứng chỉ có ở kit | `intake.md` dòng 22 ("của kit", "kit f6bfd6e", "lần thử môi trường của kit"), 24 ("quyết định của kit"), 30 ("`AGENTS.md` mục 2 của kit"), 34 ("theo lần so registry của kit"), 96 ("ví dụ của kit") | Lớn | Viết lại nguồn bằng file sẽ có trong đồ án: dòng 22, 34, 96 → `docs/qa-kit/setup-env-performance-k6.md` mục 1, cột "Ví dụ (QuickPizza)", bỏ mã commit; dòng 30 → lời yêu cầu và bảng loại test của `docs/qa-kit/pipeline-performance-k6.md` mục 2.4 (hay README của topic sau khi copy); dòng 24 → nêu thẳng lý do (oracle độc lập, C-09; script mẫu viết cho API k6 cũ), không ghi "quyết định của kit". Các trỏ trần khác (`pipeline-performance-k6.md`, `tooling-performance-k6.md`, `pipeline-principles-core.md`) nên thêm tiền tố `docs/qa-kit/` để rõ là bản trong đồ án |
| D-02 | Ô "Phiên bản hệ thống" ghi `Xác nhận` nhưng phần "digest trùng tag 0.15.32" không do đồ án tự kiểm: cách kiểm của thẻ bước `[0a]` cần đọc registry, mà `intake.md` mục 6 cấm registry | `intake.md` dòng 34, 59; `pipeline-performance-k6.md` thẻ "Bước 0a" (so digest bằng `docker buildx imagetools inspect`) | Nhỏ | Ghi `Xác nhận (gián tiếp)`: digest ở máy trùng digest ghi ở `docs/qa-kit/setup-env-performance-k6.md` mục 1 và ngày tạo ảnh trùng ngày phát hành; hoặc thêm registry thành dòng riêng "chỉ đọc siêu dữ liệu ảnh, không tác động" ở mục 6 nếu muốn tự chạy lệnh so digest |
| D-03 | Lựa chọn cấu hình ảnh hưởng trực tiếp số đo ghi như giá trị đã có nguồn, không nhãn `Giả định` kèm đề xuất (CK-INT-01): PostgreSQL thay SQLite mặc định, giới hạn CPU / RAM, soak 30 phút, cách sinh tải nền "trong mỗi iteration", trần 100 iteration/s không có lý do | `intake.md` dòng 47, 48, 63, 95, 96; lời yêu cầu không nói các giá trị này; nguồn là ví dụ của phiếu mẫu hay tài liệu chỉ mô tả cơ chế (`docs/configure-database.md`) | Nhỏ | Gắn `Giả định` kèm đề xuất và lý do ngắn (vd PostgreSQL: đường ghi giống thật; trần 100 iteration/s: lần chạy thử 20 iteration/s dùng khoảng 20 % CPU của ứng dụng trên trần 200 %, 100 iteration/s còn dưới trần CPU); nói rõ trần được xem lại ở HITL #2 nếu mô hình tải cần cao hơn |
| D-04 | Khung giờ cho phép tải chỉ một ngày; ngân sách đến 130 phút cộng các vòng sửa có thể vượt ngày đó, khi đó cho phép tải hết hiệu lực giữa đợt | `intake.md` dòng 108, `q-and-a.md` Q5 | Nhỏ | Ghi khung giờ dạng khoảng ngày (vd 2026-12-23 → 2026-12-31) hay ghi rõ "hết ngày thì cần HITL #0 bổ sung" |
| D-05 | Bảng nguồn và bảng xung đột thiếu ô theo khung | `intake.md` dòng 24: cột "Ngày sửa", "Liên quan" trống; dòng 77: nguồn ghi tag nhưng không ghi mục (vd mục của OpenAPI cho `securitySchemes`, đoạn ví dụ curl của `docs/inject-errors.md`) | Nhỏ | Điền ngày (tag v0.15.32) và phần liên quan (vd thư mục script k6 mẫu); thêm mục cụ thể cho hai nguồn của xung đột |
| D-06 | Q1 là câu về oracle (ngưỡng, số nghiệp vụ), chính đề xuất của nó nói chốt ở HITL #1, nhưng đặt là blocking của HITL #0 | `q-and-a.md` dòng 14; `pipeline-principles-core.md` mục 3.2 "Duyệt một phần" | Nhỏ | Giữ Q1 ở mục "Tiếp nhận" nhưng khi đóng cổng ghi mốc dạng `…; Q1 chuyển HITL #1`; hoặc thu hẹp Q1 thành câu "ai có quyền đặt số" (trả lời được ở HITL #0) |
| D-07 | Q5 gộp sáu ý (người cho phép, môi trường, khung giờ, soak, tải tối đa, điều kiện dừng, ngân sách) vào một câu; câu trả lời ngắn "Đồng ý" không cho biết đã duyệt ý nào (C-18) | `q-and-a.md` dòng 16 | Nhỏ | Đánh số ý con (a → g) trong câu và đề xuất; câu trả lời ghi theo từng ý |

## E. Đề xuất quy trình

| # | Vấn đề | Bằng chứng | Mức | Đề xuất |
|---|---|---|---|---|
| G-01 | Bảng kiểm kê nguồn và giá trị môi trường chưa được tự kiểm lại: không gửi request (GitHub), không chạy Docker theo giao việc | `intake.md` dòng 17 → 23, 34, 82, 94, 100, 101 | Nghi ngờ | Lý do: chỉ có lời ghi của bước `[0a]`. Cách kiểm: orchestrator chạy lại `docker image inspect`, `docker images --digests`, `docker info`, `docker ps` (lệnh cục bộ, không request tới đích) và so với `intake.md`; khi xem repo QuickPizza ở tag v0.15.32, lướt cây `docs/` tìm tài liệu khác nhắc `/api/pizza` hay xác thực chưa có trong bảng nguồn. Không liên quan oracle |
| G-02 | `GET /ready` ghi nguồn là OpenAPI; phiếu setup-env ghi `/ready`, `/healthz` là giá trị quan sát, chưa rõ OpenAPI có hai endpoint này | `intake.md` dòng 97 | Nghi ngờ | Cách kiểm: tìm `/ready` trong `quickpizza-openapi.yaml` tag v0.15.32; không có thì đổi nguồn thành phiếu setup-env mục 1 hay quan sát ở bước 0 |

## Việc cần làm trước khi sang bước sau (xếp theo mức độ)

1. Lớn D-01: bỏ mọi trỏ về kit trong `intake.md`, thay bằng file trong `docs/qa-kit/` của đồ án hoặc nêu thẳng lý do.
2. Lớn C-01: sửa Q5 và ngân sách phút máy cho khớp PF-04 (≥ 3 lần mỗi kết luận) hoặc ghi rõ kết quả một lần là quan sát; sửa C-02 cùng lúc.
3. Nhỏ B-02: điền bảng "Cổng ủy quyền" và dòng mốc theo khung trước khi đóng HITL #0.
4. Nhỏ D-03, D-02, D-06, D-07, D-04, D-05, B-01: sửa câu chữ, nhãn `Giả định`, ý con của Q5.
5. Nghi ngờ G-01, G-02: orchestrator tự kiểm theo cách đã ghi khi lập phiếu HITL #0.

Luật lượt 2: có phát hiện Lớn nên phần đã sửa cần qa-reviewer kiểm lại lượt 2 (chỉ phần thay đổi).

## Xử lý sau review

| # | Xử lý | Người sửa | Ghi chú |
|---|---|---|---|
| D-01 | Bỏ mọi trỏ về kit; nguồn trỏ `docs/qa-kit/…` của đồ án hay nêu thẳng lý do (C-09) | orchestrator | intake.md dòng 22, 24, 30, 31, 34 |
| C-01, C-02 | Q5 ý (i): stress, spike, soak một lần là quan sát; kết luận theo NFR gộp mọi lần hợp lệ, ≥ 3 lần (PF-04); vượt ngưỡng thì lặp loại đó tới 3 lần | orchestrator | q-and-a.md Q5 |
| B-01 | Q5 ý (h), intake mục 9: không đụng hai container ngoài đồ án, ghi ở pre-flight và triage | orchestrator | |
| B-02 | Bảng Cổng ủy quyền có dòng HITL #0; mỗi cổng sau thêm dòng khi quyết | orchestrator | dòng mốc theo khung |
| D-02 | Phiên bản ghi "Xác nhận (gián tiếp)" | orchestrator | |
| D-03 | Nhãn `Giả định` kèm lý do cho PostgreSQL, giới hạn CPU / RAM, soak 30 phút, tải nền, trần 100 iteration/s | orchestrator | |
| D-04 | Khung giờ 2026-12-23 → 2026-12-30 | orchestrator | |
| D-05 | Bảng nguồn và bảng xung đột có ngày, mục cụ thể | orchestrator | |
| D-06 | Mốc `Chốt HITL #0` ghi "Q1 chuyển HITL #1" | orchestrator | |
| D-07 | Q5 đánh ý (a) → (i), trả lời theo từng ý | orchestrator | |
| G-01 | Orchestrator chạy lại `docker image inspect`, `docker images --digests`, `docker info`, `docker ps` ngày 2026-12-23: khớp intake | orchestrator | lệnh cục bộ |
| G-02 | Nguồn của `/ready` đổi sang phiếu setup-env, kiểm ở bước 0 | orchestrator | |

## Kiểm lại lượt 2

- **Ngày · Reviewer**: 2026-12-23 · qa-reviewer (agent con độc lập)
- **Phạm vi**: chỉ phần đã sửa của `intake.md` (118 dòng) và `q-and-a.md` (55 dòng) theo bảng "Xử lý sau review"; đối chiếu `docs/qa-kit/rules-performance-k6.md` PF-04, PF-11, `docs/qa-kit/pipeline-performance-k6.md` mục 1, 2.4, `docs/qa-kit/setup-env-performance-k6.md` mục 1, 4, `docs/qa-kit/tooling-performance-k6.md` mục 4. Không gửi request, không chạy Docker.
- **Kết luận**: Cần sửa (C-01 còn một ý lệch PF-04, mức Lớn; các phát hiện khác đã sửa)

| # | Kết quả | Bằng chứng |
|---|---|---|
| D-01 | Đã sửa | Không còn chữ "kit" trỏ về repo kit, không còn mã commit; nguồn dòng 22, 30, 31, 34, 35, 47 → 51, 63, 96 → 98, 103 trỏ `docs/qa-kit/…` và mục có thật; dòng 24 nêu thẳng lý do (C-09, API k6 2.x). Còn vài trỏ trần không tiền tố (dòng 23 `template-intake-core`, 29 `pipeline-performance-k6.md`, 77 `pipeline-principles-core.md`, 81 `setup-env-performance-k6.md`, `tooling-performance-k6.md`): ý "nên" của đề xuất, xem N-01 |
| C-01 | Sửa một phần | Đúng: Q5 ý (i) ghi kết quả một lần của stress, spike, soak là quan sát; câu trả lời ý (i) nêu hệ quả với RN-04, RN-05; ý (f) "vượt thì dừng và hỏi" che ngân sách. Chưa đúng: "kết luận theo NFR (PF-04) gộp mọi lần chạy hợp lệ chấm NFR đó (baseline ×3 + stress + spike + soak) và cần ≥ 3 lần" trái PF-04 ý 1 ("≥ 3 lần cùng kịch bản, cùng dấu vân tay môi trường"): gộp các lần có hình tải khác nhau để đủ 3 lần cho một kết luận; độ trễ ở tải căng và ở tải mong đợi không cùng phân phối. Luật chạy lại tới 3 lần chỉ nhắc stress, spike, bỏ sót soak (PF-04 ý 3, PF-11) |
| C-02 | Đã sửa | Ý về số lần chạy nằm trong câu hỏi Q5 ý (i) và câu trả lời, không còn chỉ ở cột Đề xuất |
| B-01 | Đã sửa | `intake.md` mục 9 dòng 82, Q5 ý (h): không dừng, không sửa hai container; ghi vào pre-flight và `triage.md` |
| B-02 | Đã sửa | Bảng Cổng ủy quyền có dòng HITL #0 (phạm vi, ngày 2026-12-23, hạn 2026-12-30, ô xác nhận trống); lời dưới bảng nói mỗi cổng sau thêm dòng khi quyết; dòng mốc hai file theo khung, không ghi ngày |
| D-02 | Đã sửa | Dòng 34 "Xác nhận (gián tiếp: đồ án không đọc registry …)" |
| D-03 | Đã sửa | Nhãn `Giả định` kèm lý do ở dòng 47 (tải nền), 48 (soak 30 phút), 63 (trần 100 iteration/s, xem lại ở HITL #2), 95 (PostgreSQL), 96 (CPU / RAM) |
| D-04 | Đã sửa | Dòng 108 và Q5 ý (c): 2026-12-23 → 2026-12-30, quá hạn thì HITL #0 bổ sung |
| D-05 | Đã sửa | Dòng 24 có ngày (tag v0.15.32) và phần liên quan; dòng 77 có `components.securitySchemes` và "các ví dụ `curl`" |
| D-06 | Đã sửa | Dòng mốc hai file và `intake.md` mục 10 ghi "Q1 chuyển HITL #1"; Q1 giữ Open, dòng Tổng hợp đếm đúng (5 câu, Answered 4, Open 1) |
| D-07 | Đã sửa | Q5 đánh ý (a) → (i), trả lời theo từng ý |
| G-01 | Đã sửa | Bảng xử lý ghi orchestrator chạy lại bốn lệnh cục bộ ngày 2026-12-23, khớp; dòng 34 ghi "chạy lại khi lập phiếu HITL #0". Reviewer không tự chạy lại (giao việc cấm Docker) |
| G-02 | Đã sửa | Dòng 97 nguồn đổi sang phiếu setup-env mục 1 (quan sát), kiểm lại ở bước 0 |

### Phát hiện mới

| # | Vấn đề | Bằng chứng | Mức | Đề xuất |
|---|---|---|---|---|
| N-01 | Còn trỏ trần tới file của kit không tiền tố `docs/qa-kit/` | `intake.md` dòng 23, 29, 77, 81 | Nhỏ | Thêm tiền tố `docs/qa-kit/` cho thống nhất với các dòng đã sửa |
| N-02 | Số CPU của lần thử ghi "khoảng 20 %", bảng lần thử ghi CPU app 21–38 % | `intake.md` dòng 63; `docs/qa-kit/tooling-performance-k6.md` mục 4 (dòng Load baseline) | Nhỏ | Ghi "21–38 % CPU của ứng dụng trên trần 200 %"; kết luận "100 iteration/s còn dưới trần" vẫn đứng nếu tăng tuyến tính (khoảng 105–190 %), nên ghi rõ là ước tính, sát trần |

### Việc cần làm

1. Lớn C-01: sửa Q5 ý (i) (câu hỏi, đề xuất, câu trả lời): bỏ ý gộp các loại test để đủ 3 lần. Kết luận theo NFR ở tải mong đợi lấy từ average-load ×3; stress, spike, soak một lần là quan sát; loại nào vượt ngưỡng hay có dấu hiệu suy giảm (gồm soak) thì chạy thêm tới ≥ 3 lần cùng kịch bản trước HITL #3, hoặc ghi rõ "không kết luận, chỉ quan sát" kèm ngân sách phút máy khi phải chạy lại. Sửa xong không cần lượt 3 nếu chỉ đổi câu chữ ý (i); orchestrator tự kiểm theo PF-04.
2. Nhỏ N-01, N-02: sửa câu chữ cùng lúc.

## Orchestrator tự kiểm sau lượt 2

- C-01: Q5 ý (i) viết lại theo đề xuất của lượt 2 (kết luận ở tải mong đợi từ average-load ×3; stress, spike, soak một lần là quan sát; loại nào vượt ngưỡng, gồm soak, thì chạy thêm tới ≥ 3 lần). Chỉ đổi câu chữ, không cần lượt 3.
- N-01: các trỏ tới file của kit trong `intake.md` thêm tiền tố `docs/qa-kit/`.
- N-02: dòng trần tải ghi đúng dải CPU 21–38 % của lần thử, nói rõ 100 iteration/s là ước tính ngoại suy.
