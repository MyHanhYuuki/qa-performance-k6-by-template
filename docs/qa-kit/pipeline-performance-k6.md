# Pipeline kiểm thử hiệu năng bằng k6 (pipeline-performance-k6)

Các bước, agent, cổng duyệt và điều kiện xong của pipeline kiểm thử hiệu năng phía máy chủ qua HTTP bằng k6, trên hệ thống chạy cục bộ.

- **Agent tham gia**: test-design, test-impl, script-gen-k6, executor-k6, bug-reporter, qa-reviewer, project-manager + lệnh `/qa-orchestrator`
- **Bước**: `[0a]`, `[0]` → `[9]`; HITL #0 → #3, cổng pre-flight, commit / push
- **Mã topic**: `PF-nn` (quy tắc), `LPF-nn` (bài học)
- **Tác động lên đích**: có (tạo tải); đích mặc định chỉ cục bộ
- **Nguyên tắc chung**: [pipeline-principles-core.md](pipeline-principles-core.md)

## Quy ước

- Câu không gắn nhãn là quy tắc của kit đã chốt (quyết định chủ kit 24 → 30, 36 → 39) hoặc luật chung của core; câu từ nguồn O hay ý của kit chưa chạy ở đồ án thật gắn nhãn cuối câu `(Khuyến nghị; <nguồn>)`.
- **Số bước** theo khung chung ([pipeline-principles-core.md](pipeline-principles-core.md) mục 10); topic không có bước phụ. Bước `[5]` là vòng sửa script của script-gen-k6 (không có healer).
- Lệnh, thư mục là của code mẫu ([tooling-performance-k6.md](tooling-performance-k6.md) mục 2, 3, 4); hệ thống mẫu là QuickPizza chạy cục bộ bằng Docker cùng PostgreSQL.
- Topic không có topic nền: không copy Playwright, quy tắc `PW-nn` hay code mẫu web; phần chung nhỏ của code mẫu web được chép lại, ghi nguồn ở đầu file ([tooling-performance-k6.md](tooling-performance-k6.md) mục 2).
- Mức phát hiện của review viết bằng chữ (Nghiêm trọng, Lớn, Nhỏ, Nghi ngờ); severity của bug (Critical / High / Medium / Low) là thang khác.
- **Hình khối trong sơ đồ**: chữ nhật = agent hoặc việc tính; bo tròn = qa-reviewer; hình thoi = cổng của người; lục giác = rẽ nhánh do orchestrator, agent hay script quyết; hình bình hành = file.

## 1. Tóm tắt; vai trò và mục tiêu của AI

Pipeline gồm agent `intake` ở `[0a]`, 5 agent theo bước (test-design, test-impl, script-gen-k6, executor-k6, bug-reporter), qa-reviewer soát sau mỗi bước, project-manager soát cấp dự án lúc mở đồ án và cuối đợt, và lệnh `/qa-orchestrator`; agent chỉ trao đổi qua file trong `qa-runs/<feature>/`.

Khác topic web ở sáu chỗ:

1. Đầu ra của bước 1 là mô hình tải và bảng NFR có số; người duyệt chốt số nghiệp vụ và ngưỡng ở HITL #1 (PF-01).
2. "Test case" của bước 2 là kịch bản tải `SCN-xx` (hình tải, executor, nhịp, thời lượng, NFR áp); HITL #2 duyệt kịch bản.
3. Oracle là threshold của k6 lấy từ `nfr.csv` đã duyệt; ca đối chứng phải đỏ đúng threshold trước lần chạy chính thức (PF-05).
4. Cổng pre-flight trước lần chạy chính thức đầu tiên lớn hơn smoke (PF-10).
5. Kết luận từ ≥ 3 lần chạy, báo theo phân bố; không có nhãn `flaky` (PF-04).
6. Bảng SLO (NFR → kịch bản → lần chạy → kết luận) thay RTM theo AC; sinh bằng script (PF-06).

### Vai trò và mục tiêu

Vai của AI: **QA hiệu năng kiêm Automation Engineer** (nắm ISTQB CT-PT v1.0, tài liệu k6 v2). Mục tiêu của một feature:

1. Mô hình tải có nguồn, bảng NFR đã duyệt, kịch bản `SCN-xx` truy vết được tới NFR.
2. Script k6 một hành trình, threshold theo tag khớp `nfr.csv`, ca đối chứng đã đỏ.
3. Kết luận theo từng NFR từ ≥ 3 lần chạy có dấu vân tay môi trường; bug hiệu năng tái hiện được, có bằng chứng hai phía.

Phạm vi: hiệu năng phía máy chủ của API và trang web qua HTTP (smoke, average-load, stress, spike, soak; breakpoint tùy chọn). Ngoài phạm vi: hiệu năng trình duyệt, tải trên production hay hệ thống dùng chung, tối ưu mã của hệ thống được test.

## 2. Sơ đồ luồng

### 2.1 Luồng chính

Sơ đồ cho thấy thứ tự bước, cổng của người và vòng sửa script.

```mermaid
flowchart TD
    IN["[0a] intake"]
    H0{"HITL #0<br/>đích, cho phép tải"}
    S0["[0] dựng dự án<br/>ảnh ghim digest"]
    TD["[1] test-design<br/>NFR, mô hình tải"]
    H1{"HITL #1<br/>số nghiệp vụ, NFR"}
    TI["[2] test-impl<br/>kịch bản SCN-xx"]
    H2{"HITL #2<br/>kịch bản tải"}
    SG["[3] script-gen-k6<br/>đối chứng ở bản nháp"]
    LR{{"Luật trước lần<br/>chạy chính thức"}}
    PF{"Pre-flight<br/>khung giờ, dừng khẩn"}
    EX["[4] executor-k6<br/>smoke, đối chứng, baseline"]
    FX["[5] script-gen-k6<br/>sửa script"]
    H3{"HITL #3<br/>bug hiệu năng"}
    BR["[6] bug-reporter"]
    SL["[7] bảng SLO"]
    RV(["[8] review cuối"])
    CM{"Commit / push"}
    IN --> H0
    H0 -- "duyệt" --> S0
    S0 --> TD --> H1 --> TI --> H2 --> SG --> LR
    LR -- "không còn Nghiêm trọng / Lớn" --> PF
    PF -- "duyệt" --> EX
    EX -. "script-issue" .-> FX
    FX -. "chạy lại" .-> EX
    EX -- "vượt ngưỡng ở ≥ 3 lần" --> H3 --> BR --> SL
    EX -- "không có bug" --> SL
    SL --> RV --> CM

    classDef agent fill:#E1F5EE,stroke:#1D9E75,color:#1b1b1b
    classDef review fill:#E8E6FA,stroke:#6a5fc9,color:#1b1b1b
    classDef human fill:#FAEEDA,stroke:#BA7517,color:#1b1b1b
    classDef file fill:#FAECE7,stroke:#D85A30,color:#1b1b1b
    class IN,S0,TD,TI,SG,EX,FX,BR,SL,LR agent
    class RV review
    class H0,H1,H2,PF,H3,CM human
```

Đọc sơ đồ:

- HITL #0 duyệt cả phần cho phép tải; không request nào tới đích trước dòng `Chốt HITL #0` (C-47).
- Pre-flight là cổng của người, đặt sau luật trước lần chạy chính thức; smoke chính thức chạy được trước pre-flight, mọi lần chạy lớn hơn smoke thì không.
- Vòng sửa script tối đa 2 vòng mỗi kịch bản ([pipeline-principles-core.md](pipeline-principles-core.md) mục 12.4); qa-reviewer soát sau mỗi bước, sơ đồ không vẽ để gọn.

### 2.2 Từ số nghiệp vụ tới số VU

Sơ đồ cho thấy chuỗi tính của mô hình tải ([template-workload-model-performance-k6.md](template-workload-model-performance-k6.md)).

```mermaid
flowchart LR
    SRC[/"Số nghiệp vụ<br/>lượt mỗi ngày, nguồn"/]
    HD{"Người duyệt<br/>chốt số hay giả định"}
    PK["Giờ cao điểm<br/>tỉ lệ lưu lượng"]
    RT["Nhịp đến mục tiêu<br/>iteration mỗi giây"]
    MX["Tỉ trọng hành trình<br/>một SCN mỗi hành trình"]
    VU["Số VU cấp trước<br/>định luật Little"]
    SC[/"scenarios.csv"/]
    HD -.-> SRC
    SRC --> PK --> RT --> MX --> VU --> SC

    classDef agent fill:#E1F5EE,stroke:#1D9E75,color:#1b1b1b
    classDef review fill:#E8E6FA,stroke:#6a5fc9,color:#1b1b1b
    classDef human fill:#FAEEDA,stroke:#BA7517,color:#1b1b1b
    classDef file fill:#FAECE7,stroke:#D85A30,color:#1b1b1b
    class PK,RT,MX,VU agent
    class HD human
    class SRC,SC file
```

Đọc sơ đồ:

- Nhịp tính theo giờ cao điểm, không chia đều cả ngày.
- Số VU cấp trước tính bằng định luật Little từ nhịp đến và thời gian một iteration (gồm think time); executor arrival-rate tự thêm VU tới `maxVUs` khi iteration chậm. (Khuyến nghị; O Little 1961, ISTQB CT-PT v1.0 mục 4.2.5)
- Phép tính chạy bằng script hay bảng tính có công thức, qa-reviewer tính lại (CK-PF-15).

### 2.3 Một lần chạy chính thức

Sơ đồ cho thấy thứ tự kiểm và ghi của một lần chạy, từ lúc giao tới file kết quả.

```mermaid
sequenceDiagram
    participant OR as Orchestrator
    participant EK as executor-k6
    participant RK as run-k6.mjs
    participant CT as check-target, nfr.csv
    participant DK as Docker (k6 ghim digest)
    participant SUT as Hệ thống được test (cục bộ)
    OR->>EK: giao lần chạy (feature, SCN-xx)
    EK->>RK: npm run k6 -- feature --scn=SCN-xx --official
    RK->>CT: kiểm đích, digest, threshold khớp NFR đã duyệt, nhãn duyệt, cây làm việc sạch
    alt không đạt
        CT-->>RK: dừng, nêu lý do
        RK-->>EK: báo, không có request nào
    else đạt
        RK->>SUT: dựng lại môi trường, chờ sẵn sàng
        RK->>DK: docker run k6, hình tải của SCN-xx
        DK->>SUT: tải chính và canary song song
        RK->>RK: lấy mẫu CPU, RAM của container
        DK-->>RK: tóm tắt JSON, mã thoát
        RK-->>EK: run-results/run-UTC.json
        EK-->>OR: dòng tóm tắt, nhãn ở triage.md
    end
```

Đọc sơ đồ:

- Máy kiểm chạy trước Docker: đích ngoài danh sách, threshold khác `nfr.csv`, nhãn duyệt chưa điền hay file chưa commit thì không có request nào (PF-02, PF-08, PF-10).
- Mỗi lần chạy chính thức bắt đầu từ môi trường dựng lại (PF-12); file kết quả mang dấu vân tay môi trường (PF-07).
- Mã thoát 99 là threshold hỏng; mã khác 0 còn lại là lỗi chạy, phân loại theo mục 6.1 (PF-05). Kết cục của lần chạy (bảng ở [tooling-performance-k6.md](tooling-performance-k6.md) mục 4) quyết định lần đó có chấm NFR không.

### 2.4 Các loại test theo thứ tự

Sơ đồ cho thấy loại test nào chạy sau loại nào; mỗi loại chỉ chạy khi loại trước đã có kết luận (PF-15).

```mermaid
flowchart TD
    SM["smoke<br/>1 VU, script đúng"]
    CO["ca đối chứng<br/>làm chậm, làm lỗi: thoát 99"]
    BL["average-load ×3<br/>baseline"]
    GQ{{"Baseline đã có<br/>kết luận?"}}
    ST["stress<br/>trên tải mong đợi"]
    SP["spike<br/>tăng đột ngột, ngắn"]
    SO["soak<br/>chạy dài, khung giờ riêng"]
    BP{"breakpoint<br/>người duyệt quyết"}
    SM --> CO --> BL --> GQ
    GQ -- "có" --> ST
    GQ -- "có" --> SP
    GQ -- "có" --> SO
    GQ -- "chưa" --> BL
    ST -.-> BP

    classDef agent fill:#E1F5EE,stroke:#1D9E75,color:#1b1b1b
    classDef review fill:#E8E6FA,stroke:#6a5fc9,color:#1b1b1b
    classDef human fill:#FAEEDA,stroke:#BA7517,color:#1b1b1b
    classDef file fill:#FAECE7,stroke:#D85A30,color:#1b1b1b
    class SM,CO,BL,ST,SP,SO,GQ agent
    class BP human
```

| Loại (k6) | Mục đích | Oracle | Executor gợi ý | Khi nào |
|---|---|---|---|---|
| smoke | Script chạy đúng, hệ thống ổn ở tải tối thiểu | Check + threshold lỗi; không chấm NFR trong `slo.md` | `constant-vus` 1 VU | Trước mọi loại; sau mỗi lần sửa script |
| average-load | Hành vi ở tải bình thường mong đợi; là baseline | NFR chính | `constant-arrival-rate` | Sau smoke và ca đối chứng; ≥ 3 lần |
| stress | Trên tải mong đợi, gần giới hạn | NFR cho stress khi requirement có; không mất dữ liệu, hồi phục | `ramping-arrival-rate` | Sau baseline có kết luận |
| spike | Tăng đột ngột, ngắn, rất lớn | Sống sót, hồi phục trong thời gian yêu cầu | `ramping-arrival-rate` | Khi requirement có sự kiện đột biến |
| soak | Độ tin cậy khi chạy dài | Độ trễ và bộ nhớ không tăng dần | `constant-arrival-rate` | Khi requirement có vận hành dài; khung giờ ở pre-flight |
| breakpoint | Tìm giới hạn năng lực | Không có ngưỡng đạt: kết quả là số đo năng lực, ghi là quan sát | `ramping-arrival-rate`, `abortOnFail` | Chỉ môi trường riêng, sau các loại khác (PF-02) |

- Bảng theo trang loại test và executor của k6 (Khuyến nghị; O k6 test types, executors); hình `ci` là smoke ngắn ngưỡng rộng cho CI (PF-13).

## 3. Agent tham gia và bảng vai

Bảng này là danh sách agent phải copy sang đồ án, cùng agent `intake` luôn copy. Việc chi tiết ở file agent (`.claude/agents/<tên>.md`); thẻ bước ở mục 4 nêu phần riêng của topic cho agent chung.

| Bước | Agent | Vào | Ra | Kiểm trước khi giao | Không được |
|---|---|---|---|---|---|
| 0a | intake | lời yêu cầu, tài liệu | `intake.md`, `q-and-a.md` mục "Tiếp nhận" (gồm cho phép tải) | Mọi ô có nguồn hay `Giả định` / `Thiếu`; đích cục bộ dạng `scheme://host:cổng` | Gửi request, chép bí mật |
| 1 | test-design | requirement, `intake.md` | `spec-review.md`, `nfr.csv` (nháp), `workload-model.md`, `q-and-a.md` | Mỗi NFR có metric, phân vị, ngưỡng, nguồn hay câu hỏi; phép tính VU có công thức | Đặt ngưỡng thay người duyệt; gửi tải |
| 2 | test-impl | `nfr.csv` đã duyệt, `workload-model.md` | `scenarios.csv`, `test-data.md` | Mỗi NFR có `approved` = `yes` có ≥ 1 `SCN-xx`; executor đúng câu hỏi (PF-15) | Đổi ngưỡng của `nfr.csv` |
| 3 | script-gen-k6 | kịch bản đã duyệt | `k6/journeys/<hành trình>.js`, `k6/lib/`, `k6/data/`; ghi chép ca đối chứng nháp | `npm test`, `npm run check:k6` 0 lỗi; smoke nháp; ca đối chứng nháp thoát 99 | Chạy chính thức; threshold ngoài `nfr.csv` |
| 4 | executor-k6 | script, `scenarios.csv`, `pre-flight.md` đã duyệt | `run-results/run-<UTC>.json`, `triage.md` | Môi trường dựng lại; số VU / iteration thật so kế hoạch | Sửa script, đổi ngưỡng, viết bug report |
| 5 | script-gen-k6 | kịch bản `script-issue` | script đã sửa, mục "Sửa script" của `triage.md` | Smoke nháp lại; `check:k6` 0 lỗi | Sửa threshold, bỏ check |
| 6 | bug-reporter | bug đã duyệt ở HITL #3 | `defects.md` | Tái hiện ≥ 2 lần từ môi trường dựng lại; bằng chứng hai phía | Đổi severity đã duyệt |
| 7 | orchestrator | `nfr.csv`, `scenarios.csv`, `run-results/` | `slo.md` (`npm run slo -- <feature>`) | Không NFR nào "đạt" khi không có lần chạy | Làm bảng SLO bằng tay |
| sau mỗi bước, 8, 9 | qa-reviewer | đầu ra của bước | `reviews/review-<bước>.md` | Họ chung và họ `CK-PF` | Sửa file của bước khác |
| mở đồ án, 9 | project-manager | kế hoạch test, ngân sách phút máy, báo cáo | `reviews/pm/<yyyymmdd>-<chủ đề>.md` | Phạm vi, rủi ro dự án, nhất quán tài liệu | Sửa file của bước |

- Topic không có healer: lỗi testware về script-gen-k6, tối đa 2 vòng mỗi kịch bản ([pipeline-principles-core.md](pipeline-principles-core.md) mục 12.4).
- Gợi ý model theo loại việc: [pipeline-principles-core.md](pipeline-principles-core.md) mục 1.2.

## 4. Các bước

Mỗi bước gọi qa-reviewer sau khi xong, theo [pipeline-principles-core.md](pipeline-principles-core.md) mục 4; máy kiểm của topic (`npm run check:docs`, `npm run check:k6`) chạy trước mỗi lượt soát.

### Bước 0a: intake → HITL #0

| Trường | Nội dung |
|---|---|
| Agent | intake (luật cổng: [pipeline-principles-core.md](pipeline-principles-core.md) mục 3.2; khung: [template-intake-core.md](template-intake-core.md)) |
| Đầu ra | `intake.md`, `q-and-a.md` mục "Tiếp nhận"; mục "Cho phép tải" của `intake.md` theo [setup-env-performance-k6.md](setup-env-performance-k6.md) mục 2 |
| Orchestrator kiểm | Đích chỉ cục bộ; hai dòng hệ thống được test (bản công khai để tham khảo, môi trường chạy test kèm lý do); người cho phép tải, khung giờ, điều kiện dừng đã có hay là câu hỏi |
| Review | `reviews/review-intake.md` (CK-INT) |
| Cổng | HITL #0, phiếu gồm phần cho phép tải; feature sau cùng đích, cùng phần cho phép, không câu blocking: gộp vào HITL #1 |
| Xong khi | `intake.md` có `Chốt HITL #0`; đích vào `qa-targets.json` |

- Phiên bản của hệ thống được test lấy không qua request tới đích: so digest đã ghim với digest của tag phiên bản trên registry (`docker buildx imagetools inspect`), vì ảnh có thể không có nhãn phiên bản ([setup-env-performance-k6.md](setup-env-performance-k6.md) mục 1). (Khuyến nghị; K lần thử môi trường 2026-12-23)
- Bản công khai của hệ thống chỉ để người đọc tham khảo, không phải đích (PF-02).

### Bước 0: Dựng dự án

| Trường | Nội dung |
|---|---|
| Việc | Copy kit; dựng hệ thống được test và cơ sở dữ liệu bằng ảnh ghim digest, giới hạn CPU / RAM, cổng chỉ trên `127.0.0.1`; chỉnh code mẫu theo [tooling-performance-k6.md](tooling-performance-k6.md) mục 6 |
| Lệnh | `npm ci`, `npm test`, `npm run check:k6`, `npm run check:docs`; `node scripts/check-target.mjs <đích>` và một URL lạ (phải bị chặn); smoke nháp trên feature khung `npm run k6 -- step0-smoke --scn=SCN-01 --draft`; kiểm âm: cùng lệnh thêm `--app-env=<biến làm chậm endpoint canary>=2s` |
| Xong khi | Smoke nháp thoát 0; kiểm âm: k6 thoát 99, kết cục `canary-abort`, script thoát 1 (C-02); URL lạ bị chặn; metric phía máy chủ đọc được; CI xanh |

- Biến làm chậm endpoint canary, ví dụ (QuickPizza): `QUICKPIZZA_DELAY_COPY_API_QUOTES` (canary gọi `GET /api/quotes`).
- `qa-runs/step0-smoke/` của code mẫu có `nfr.csv` chỉ dòng tiêu đề và một kịch bản smoke không chấm điểm, nên bước 0 chạy được trước bước 1, 2; xoá khi feature thật có kịch bản smoke ([tooling-performance-k6.md](tooling-performance-k6.md) mục 8). (Khuyến nghị; K lần chạy của vòng sửa 2026-12-23)
- Docker gọi từ Node hay đặt `MSYS_NO_PATHCONV=1` trên Git Bash, vì Git Bash đổi đường dẫn trong tham số của container ([tooling-performance-k6.md](tooling-performance-k6.md) mục 3). (Khuyến nghị; K lần thử môi trường 2026-12-23)
- Bước này kiểm cách xác thực của hệ thống bằng request đơn lẻ (dạng header, token có được kiểm thật không) và ghi là quan sát `O-xx`, không phải bug hiệu năng.

### Bước 1: test-design → HITL #1

| Trường | Nội dung |
|---|---|
| Hoạt động ISTQB | Lập kế hoạch và phân tích (CT-PT v1.0 mục 4.1, 4.2) |
| Đầu ra | `spec-review.md` (giao dịch, hành trình, quan sát `O-xx`), `nfr.csv` (cột `approved` trống), `workload-model.md` theo [template-workload-model-performance-k6.md](template-workload-model-performance-k6.md), `q-and-a.md` |
| Máy kiểm | `npm run check:docs` 0 lỗi |
| Orchestrator kiểm | Mỗi NFR có metric, phân vị, ngưỡng, đơn vị, loại test, nguồn; NFR thiếu số có câu hỏi; request khám phá trong ngân sách của HITL #0, chỉ request đơn lẻ, không tải |
| Review | `reviews/review-test-design.md` (CK-PF-01, 02, 15) |
| Cổng | HITL #1: người duyệt chốt số nghiệp vụ, NFR, ngưỡng |
| Xong khi | `q-and-a.md` có `Chốt HITL #1`; mọi dòng `nfr.csv` trong phạm vi có `approved` = `yes` (`no` hay trống là chưa duyệt) |

- NFR viết theo phân vị (p95, p99) và tỉ lệ lỗi; trung bình chỉ là số tham khảo. (Khuyến nghị; O ISTQB CT-PT v1.0 mục 4.4, Google SRE Book chương 4)
- Ngưỡng không có trong requirement: đề xuất từ nguồn có trích dẫn (vd mốc thời gian phản hồi người dùng cảm nhận), ghi là giả định của người duyệt ở cột `source` (PF-01).
- Bảng phủ: endpoint × loại test, ô ngoài phạm vi ghi lý do; hành trình không chọn ghi "chưa phủ" (quyết định chủ kit 36).

### Bước 2: test-impl → HITL #2

| Trường | Nội dung |
|---|---|
| Đầu ra | `scenarios.csv` (`SCN-xx`, khuôn ở [tooling-performance-k6.md](tooling-performance-k6.md) mục 5), `test-data.md` (dữ liệu, phân bố, tài khoản lấy bằng `setup()`) |
| Máy kiểm | `npm run check:docs` 0 lỗi |
| Orchestrator kiểm | Mỗi NFR có `approved` = `yes` có ≥ 1 kịch bản và ≥ 1 kịch bản đối chứng dự kiến làm đỏ threshold của nó; mỗi kịch bản trỏ NFR có thật; có kịch bản smoke, baseline |
| Review | `reviews/review-test-impl.md` (CK-PF-04, 05) |
| Cổng | HITL #2: QA lead duyệt kịch bản, hình tải, ngân sách phút máy |
| Xong khi | `workload-model.md` có dòng `Chốt HITL #2` |

- Ca đối chứng là kịch bản riêng: cột `notes` ghi biến làm chậm hay làm lỗi của hệ thống và NFR dự kiến đỏ; hình tải nằm trong `load_type` của mọi NFR kịch bản chấm. Một ca đối chứng có thể làm đỏ nhiều NFR (làm chậm kèm ít VU: độ trễ và `dropped_iterations`; làm lỗi: `checks`, `http_req_failed`); khuôn ở [tooling-performance-k6.md](tooling-performance-k6.md) mục 5 (PF-05).
- Kịch bản tải nền (đọc, không chấm điểm) ghi rõ "không chấm điểm" ở `notes`, không trỏ NFR.

### Bước 3: script-gen-k6 → luật trước lần chạy chính thức

| Trường | Nội dung |
|---|---|
| Đầu ra | `k6/journeys/<hành trình>.js`, phần thêm ở `k6/lib/`, dữ liệu ở `k6/data/` |
| Máy kiểm | `npm test`, `npm run check:k6` 0 lỗi (khoá threshold lặp, check thiếu threshold trên `checks`, ngưỡng khác `nfr.csv`, host ngoài danh sách) |
| Chạy thử | Ra thư mục nháp: smoke nháp; ca đối chứng nháp với biến làm chậm của hệ thống phải thoát 99 đúng threshold; tối đa 2 lần mỗi kịch bản, liệt kê trong báo cáo giao việc |
| Review | `reviews/review-script-gen.md` (CK-PF-03, 06) |
| Cổng | Luật trước lần chạy chính thức (mục 5.2), rồi pre-flight |
| Xong khi | Luật mục 5.2 cho phép chạy chính thức |

- Biến làm chậm, làm lỗi đọc từ `notes` của kịch bản (lần nháp thêm `--app-env`); `run-k6.mjs` tự dựng lại container ứng dụng với biến đó, agent không dựng tay; header làm chậm của hệ thống mẫu không tác động hành trình đã chọn ở bản đã ghim ([tooling-performance-k6.md](tooling-performance-k6.md) mục 4). (Khuyến nghị; K lần thử môi trường 2026-12-23)

### Bước 4: executor-k6

| Trường | Nội dung |
|---|---|
| Điều kiện vào | Luật mục 5.2 cho phép; `pre-flight.md` có `Duyệt pre-flight` đã điền (trừ smoke); `run-k6 --official` kiểm lại các nhãn duyệt và cây làm việc sạch, tự dựng lại môi trường |
| Lệnh | `npm run k6 -- <feature> --scn=SCN-xx --official`; baseline thêm `--role=baseline`; ca đối chứng (biến làm chậm, làm lỗi ở cột `notes` của `SCN-xx`) thêm `--control=NFR-n` |
| Thứ tự | smoke → ca đối chứng → baseline ×3 → loại khác theo kịch bản (mục 2.4) |
| Đầu ra | `run-results/run-<UTC>.json`, `.md`, `.log` mỗi lần; mục mới của `triage.md` (nhãn mục 6.1, số đo theo NFR, mẫu CPU máy tạo tải) |
| Review | `reviews/review-executor.md` (CK-PF-07 → 10) |
| Rẽ nhánh | `script-issue` → bước 5; vượt ngưỡng ở ≥ 3 lần → HITL #3; `generator-saturated`, `env-issue` → tạm dừng (mục 8 của core) |
| Xong khi | Mọi kịch bản đã duyệt có đủ số lần hay lý do; mọi kết quả có nhãn |

- Ca đối chứng ra kết cục khác `control-red-on-target`: oracle chưa đỏ được, dừng, trả script-gen-k6 (PF-05).
- Lần chạy có nhãn `generator-saturated`, `env-issue`, `script-issue`, `data-issue` có bằng chứng: loại khỏi kết luận bằng `npm run slo -- <feature> --exclude=run-<UTC> --label=<nhãn> --reason="<lý do>"`; `slo.md` vẫn liệt kê kèm lý do (PF-04, PF-09).
- Hết khung giờ hay chạm tiêu chí dừng: dừng, lưu kết quả, đưa môi trường về gốc (PF-10).

### Bước 5: script-gen-k6 (sửa script)

- Chỉ kịch bản `script-issue`, tối đa 2 vòng mỗi kịch bản; quá 2 vòng thì `needs-manual-fix`, đưa vào "Cần người dùng quyết" ([pipeline-principles-core.md](pipeline-principles-core.md) mục 12.4).
- Không đổi threshold, không bỏ check; thấy hệ thống làm sai thì chuyển `threshold-breach` hay câu hỏi.

### Bước 6: bug-reporter

- Bug hiệu năng ghi: NFR bị vượt, phân vị và tỉ lệ lỗi của từng lần, tải lúc xảy ra, so baseline, mã lần chạy, dấu vân tay môi trường, bằng chứng phía máy chủ (PF-11, PF-09).
- Tái hiện độc lập: ≥ 2 lần chạy mới từ môi trường dựng lại, cùng kịch bản; thêm một phép đo khác đường (request đơn lẻ có đo thời gian, metric phía máy chủ) để chắc độ trễ nằm ở hệ thống.

### Bước 7, 8, 9

- Bảng SLO bằng `npm run slo -- <feature>` ra `slo.md`: NFR → kịch bản → các lần chạy hợp lệ → min / trung vị / max → kết luận (đạt (≥ 3 lần đạt và ca đối chứng đã đỏ), không đạt (≥ 3 lần hỏng), chưa kết luận (1–2 lần hỏng), chưa đủ bằng chứng (dưới 3 lần), N/A (chưa đo)); cột baseline, ca đối chứng, chính thức; lần không tính kèm lý do (PF-06).
- Review cuối thêm họ `CK-PF`; cổng commit: kết quả không chứa token (PF-14).
- Hoàn tất: báo cáo mở đầu bằng bảng tương đương môi trường (máy, giới hạn container, phiên bản, dữ liệu) và giới hạn của kết luận; bảng phủ endpoint × loại test; mục "Cải tiến trong tương lai" ghi phần chưa phủ ([template-test-completion-report-core.md](template-test-completion-report-core.md) mục 9).

## 5. Điểm duyệt của người (HITL)

### 5.1 Bảng cổng

| Điểm | Vị trí | Người quyết | Loại | Người quyết gì | Kết quả ghi vào |
|---|---|---|---|---|---|
| HITL #0 | Sau `[0a]` + review; trước mọi request | Chủ hệ thống | Cổng của người | Đích, phạm vi, cho phép tải (môi trường riêng, khung giờ, điều kiện dừng), máy tạo tải | `Chốt HITL #0` ở `intake.md`; `qa-targets.json` |
| Luật đích | Mọi request, mọi lần chạy | orchestrator, máy kiểm | Luật | Đích trong danh sách, threshold khớp `nfr.csv` | Dừng; HITL #0 bổ sung |
| HITL #1 | Sau `[1]` + review | PO hay người duyệt requirement | Cổng của người | Số nghiệp vụ, NFR, ngưỡng, giả định | Nhãn `- **Chốt HITL #1**: <ngày>, <người duyệt>` ở `q-and-a.md`; cột `approved` của `nfr.csv` |
| HITL #2 | Sau `[2]` + review | QA lead | Cổng của người | Kịch bản, hình tải, ngân sách phút máy | `Chốt HITL #2` ở `workload-model.md` |
| Luật trước lần chạy chính thức | Sau `[3]` + review | orchestrator | Luật | Còn Nghiêm trọng / Lớn thì chưa chạy | `reviews/review-script-gen.md` |
| Pre-flight | Trước lần chạy chính thức đầu tiên lớn hơn smoke; khi khung giờ, môi trường, hình tải đổi | Chủ hệ thống hay QA lead | Cổng của người | Khung giờ, ngân sách phút máy, tiêu chí dừng, người liên hệ | `Duyệt pre-flight` ở `pre-flight.md` (khung ở [tooling-performance-k6.md](tooling-performance-k6.md) mục 5) |
| HITL #3 | Sau `[4]` + review | QA lead (severity); PO khi đổi ngưỡng | Cổng của người | Bug hiệu năng, severity, câu hỏi `spec-gap`; nới ngưỡng chỉ khi PO đồng ý (PF-08) | mục "Quyết định HITL #3" của `triage.md` |
| Commit / push | Sau `[8]` | Chủ repo | Cổng của người | Danh sách commit; kết quả không chứa token | lịch sử git |

Phiếu HITL #0 của topic thêm:

```
Cho phép tải: [người cho phép | môi trường riêng: có / không | khung giờ | tải tối đa | điều kiện dừng | người liên hệ]
Bản công khai để tham khảo: [repo nguồn]; môi trường chạy test: [đích cục bộ, lý do]
Máy tạo tải: [CPU, RAM, cùng máy với hệ thống được test: có / không]
```

### 5.2 Luật trước lần chạy chính thức

- Như [pipeline-principles-core.md](pipeline-principles-core.md) mục 4.3, thay `qa-runs/` và lệnh chạy thử bằng `run-results/` và `--draft`; thêm: `check:k6` 0 lỗi, ca đối chứng nháp đã thoát 99 đúng threshold, ảnh k6 và hệ thống được test ghim digest.

## 6. Phân loại kết quả

### 6.1 Nhãn phân loại

| Nhãn | Nhóm chung ([pipeline-principles-core.md](pipeline-principles-core.md) mục 11) | Nghĩa | Đi tiếp |
|---|---|---|---|
| `threshold-breach` | Lỗi sản phẩm (ứng viên) | Threshold của NFR đã duyệt hỏng, máy tạo tải không bão hoà | Một lần: quan sát, chạy thêm; ≥ 3 lần: HITL #3 |
| `generator-saturated` | Môi trường | CPU, RAM của máy tạo tải gần trần, hay số VU không đủ ngay từ đầu lần chạy | Tạm dừng; đổi cấu hình VU, giới hạn container; không phải bug |
| `env-issue` | Môi trường | Hệ thống không sẵn sàng, ảnh khác digest, dấu vân tay lệch, dữ liệu chưa về gốc, hết khung giờ | Tạm dừng, dựng lại, chạy lại |
| `script-issue` | Lỗi testware | Lỗi script, cấu hình kịch bản; mã thoát 107, 108 | Bước 5 |
| `data-issue` | Lỗi testware | Dữ liệu test sai phân bố, trùng, hết (vd mọi VU một người dùng) | test-impl sửa `test-data.md`, script-gen-k6 sửa dữ liệu |
| `spec-gap` | Thiếu đặc tả | Giao dịch đo được nhưng không có NFR | Câu hỏi mới, HITL #3; không gọi là bug khi chưa có oracle |

- Không có nhãn `flaky`: dao động là một phần của số đo, xử lý bằng lặp và dải (PF-04).
- Ngưỡng trong script khác `nfr.csv` là lỗi bộ đo: người duyệt quyết (C-48), không tự sửa cho khớp kết quả.

## 7. Bắt đầu feature mới, đặt tên, đánh số

- Tên feature `<hệ thống>-<hành trình>` (vd `quickpizza-recommendation`); hành trình ở `k6/journeys/<hành trình>.js`.
- Mã của feature: `NFR-n` (yêu cầu phi chức năng), `SCN-xx` (kịch bản tải), `run-<UTC>` (lần chạy), cùng `Qn`, `O-xx`, `TD-xx`, `BUG-xx` như core; `Qn`, `BUG-xx` chạy tiếp số khi thêm feature.

## 8. Nơi lưu kết quả, trạng thái, chạy tiếp

### 8.1 Nơi lưu

- Tài liệu của feature ở `qa-runs/<feature>/`, review ở `qa-runs/<feature>/reviews/`, kết quả lần chạy ở `run-results/`, kết quả nháp ở thư mục nháp; cây đầy đủ ở [tooling-performance-k6.md](tooling-performance-k6.md) mục 2.

### 8.2 Chạy tiếp

Đọc từ trên xuống, dòng đầu tiên khớp quyết định việc tiếp theo; không dòng nào bỏ qua review hay cổng.

| Có gì trong `qa-runs/<feature>/` | Nghĩa | Việc tiếp theo |
|---|---|---|
| `.qa-state.json` có `hitl_pending != null` | Chờ người duyệt | Nhắc người duyệt |
| Chưa có `intake.md` mang `Chốt HITL #0` | Chưa tiếp nhận hay chờ HITL #0 | `[0a]` |
| Có `Chốt HITL #0`, chưa có `requirement/requirement.md` | HITL #0 xong | Requirement; lần đầu: copy kit, bước 0 |
| Chỉ có requirement | Chưa bắt đầu | Bước 1 |
| `nfr.csv`, chưa có `reviews/review-test-design.md` | Bước 1 xong | Soát bước 1 |
| Chưa có `Chốt HITL #1` hay `nfr.csv` còn dòng trong phạm vi chưa có `approved` = `yes` | Chờ HITL #1 | HITL #1 |
| Chưa có `scenarios.csv` | HITL #1 xong | Bước 2 |
| `scenarios.csv`, chưa có `reviews/review-test-impl.md` | Bước 2 xong | Soát bước 2 |
| `workload-model.md` chưa có `Chốt HITL #2` | Chờ HITL #2 | HITL #2 |
| Chưa có script của hành trình | HITL #2 xong | Bước 3 |
| Có script, chưa có `reviews/review-script-gen.md` | Bước 3 xong | Soát bước 3, luật mục 5.2 |
| Chưa có lần chạy smoke chính thức trong `run-results/` | Luật mục 5.2 đã cho | Bước 4: smoke |
| `pre-flight.md` chưa có `Duyệt pre-flight` | Chờ pre-flight | Cổng pre-flight |
| Kịch bản đã duyệt chưa đủ số lần chạy | Đang chạy | Bước 4: kịch bản kế tiếp |
| `triage.md` có `generator-saturated` hay `env-issue` ở lần chạy mới nhất | Tạm dừng | Kiểm môi trường, chạy lại |
| `triage.md` còn `script-issue` | Vòng sửa | Bước 5 |
| Có lần chạy, chưa có `reviews/review-executor.md` | Bước 4 xong | Soát bước 4 |
| Có `threshold-breach` ≥ 3 lần hay `spec-gap` chưa có "Quyết định HITL #3" | Chờ HITL #3 | HITL #3 |
| Bug đã duyệt chưa có trong `defects.md` | HITL #3 xong | Bước 6 |
| Chưa có `slo.md` hay `slo.md` cũ hơn lần chạy mới nhất | Bước 6 xong | Bước 7 |
| Chưa có `reviews/review-defects.md` | Bước 7 xong | Soát bước 6 + 7 |
| Chưa có `reviews/review-final.md` | Chờ review cuối | Bước 8 |
| Review cuối đã xử lý, commit chưa duyệt | Chờ cổng commit | Trình danh sách commit |
| Commit đã duyệt | Feature hoàn tất | Feature sau hay bước 9 |

- Mốc cổng nằm trong file có commit (`intake.md`, `q-and-a.md`, `nfr.csv`, `workload-model.md`, `pre-flight.md`, `triage.md`), nên mất `.qa-state.json` thì bảng vẫn không nhảy qua cổng.
- Bảng này là bảng chạy tiếp duy nhất của topic; lệnh điều phối trỏ tới đây.

## 9. Test lại

- Sản phẩm thật: bug `Fixed` đi luồng test lại có cổng "Test lại" (khuôn trạng thái ở [pipeline-principles-core.md](pipeline-principles-core.md) mục 7): chạy lại đúng kịch bản, cùng dấu vân tay môi trường (trừ digest mới của hệ thống đã sửa), ≥ 3 lần; đóng khi đạt NFR ở mọi lần; baseline mới lưu cho lần so sau.
- Hệ thống mẫu không có đội sửa: bug giữ `Deferred` có quyết định của người duyệt ở HITL #3.

## 10. Hoàn tất đợt test

- Như [pipeline-principles-core.md](pipeline-principles-core.md) mục 9; báo cáo hoàn tất thêm bảng tương đương môi trường ở đầu, bảng SLO, bảng phủ endpoint × loại test, giả thuyết điểm nghẽn có bằng chứng hai phía, mục "Cải tiến trong tương lai".
- Huỷ container và volume của hệ thống được test; lưu baseline (file kết quả đã commit) để so lần sau.

## 11. Định nghĩa xong cho một feature

**Nhóm 1 (quy trình)**:

- [ ] `qa-runs/<feature>/` đủ tài liệu của mục 4; review của mọi bước đã chạy; máy kiểm tài liệu, `check:k6` 0 lỗi.
- [ ] Mô hình tải, `nfr.csv`, kịch bản, pre-flight đã duyệt; smoke đạt trước mọi loại khác.
- [ ] Mỗi NFR đã duyệt có ca đối chứng chính thức đỏ đúng threshold của nó (kết cục `control-red-on-target`); dòng "NFR đã duyệt chưa có ca đối chứng đỏ" của `slo.md` ghi "không có".
- [ ] Mỗi kịch bản trong kế hoạch chạy ≥ 3 lần hay có lý do; dấu vân tay môi trường khớp giữa các lần được so.
- [ ] Mọi NFR đã duyệt có kết luận đạt hay không đạt trong `slo.md` sinh từ lần chạy chính thức hợp lệ (không còn N/A, "chưa đủ bằng chứng", "chưa kết luận"); NFR ngoài phạm vi để `approved` khác `yes` kèm lý do ở `q-and-a.md`; mọi bug lặp lại ≥ 3 lần.
- [ ] Kết quả không chứa token; môi trường về trạng thái thỏa thuận; cổng ủy quyền (nếu có) đã có ngày xác nhận.

**Nhóm 2 (sẵn sàng phát hành, chỉ với sản phẩm thật)**: mọi NFR chính đạt ở tải mong đợi; không còn bug High trở lên đang mở trừ chấp nhận rủi ro ghi rõ; báo cáo ghi giới hạn môi trường và khuyến nghị.

## 12. CI

- CI của code mẫu không bắn tải: test đơn vị, `check:k6`, `check:docs`, kiểm `slo.md` khớp bản đã commit (PF-13).
- Đồ án dựng hệ thống được test trong runner thì chỉ chạy hình `ci` với ngưỡng rộng; NFR chặt chạy trên môi trường riêng.

## Nguồn

- Khung pipeline: [pipeline-principles-core.md](pipeline-principles-core.md) mục 3, 10, 11, 12; thứ tự mục theo topic `web-api-playwright` và `security-web-api` của kit.
- Bước, cổng, sơ đồ bắt buộc, nhãn phân loại: hướng dẫn PM v0.2 mục 2.2 (e) → (j); hướng dẫn QA v0.2 mục 4.1, 4.2, 4.6, 4.7 (bản lưu ở `reviews/`, chỉ ở kit).
- Quyết định chủ kit 27 (k6 v2 + QuickPizza), 30 (cho phép tải là mục của HITL #0), 36 (giảm trước điểm yếu), 37 → 39 (feature, không dùng bản công khai, topic tự đủ).
- Loại test, executor, mã thoát: O tài liệu k6 và mã nguồn k6 v2.4.0; định luật Little, ISTQB CT-PT v1.0, Google SRE Book (đọc 2026-12-23, [sources-core.md](sources-core.md) mục 2.11).
- Ghi chú môi trường (phiên bản qua digest, biến làm chậm, đường dẫn Git Bash, dựng lại giữa các lần): lần thử môi trường của topic 2026-12-23 (K, ý của kit).
