# Kiểm thử hiệu năng luồng gợi ý pizza QuickPizza (k6)

Đồ án kiểm thử hiệu năng phía máy chủ một tính năng, luồng gợi ý pizza `POST /api/pizza` của QuickPizza chạy cục bộ, bằng k6 trong Docker, dựng từ mẫu qa-agent-kit topic `performance-k6`.

- **Hệ thống được test**: QuickPizza 0.15.32 cùng PostgreSQL 18.7, chạy cục bộ bằng Docker
- **Phạm vi**: `POST /api/pizza` chấm điểm theo 9 NFR; tải nền đọc `GET /api/pizza/{id}`, `GET /api/ingredients/{type}` không chấm điểm; smoke, 5 ca đối chứng, average-load ×3, stress, spike, soak 30 phút
- **Kết quả**: ở tải mong đợi 3/3 NFR đạt (p95 109 ms trên ngưỡng 1 000 ms, 0 % lỗi); stress, soak một lần đạt ngưỡng (chưa đủ 3 lần); spike 10 lần tải mong đợi: k6 không đưa đủ nhịp đỉnh, hệ thống chậm rõ ở đỉnh, nguyên nhân chưa tách được; không có bug
- **Công cụ**: k6 2.4.0 trong Docker, Node.js (script không gói), Docker Compose
- **Phiên bản kit**: qa-agent-kit v0.2.0-dev+f6bfd6e (nhãn do `kickoff-copy.mjs` in khi dựng đồ án), bản trước khi đưa bài học của đồ án này về kit
- **Cập nhật**: 2026-12-23

## Tóm tắt

Đồ án chạy trọn quy trình kiểm thử hiệu năng trên một hành trình: tiếp nhận và cho phép tải, số nghiệp vụ và NFR có nguồn, mô hình tải theo định luật Little, kịch bản tải, ca đối chứng chứng minh oracle đỏ được, lần chạy chính thức có dấu vân tay môi trường, phân loại kết quả, bảng SLO sinh bằng script và báo cáo hoàn tất.

QuickPizza không có yêu cầu hiệu năng viết sẵn, nên ngưỡng là giả định của người duyệt có trích dẫn: mốc 1 giây và 10 giây của Nielsen cho thời gian phản hồi, ngân sách lỗi 1 % theo khái niệm của Google SRE Book. Ngưỡng được chốt và commit trước lần chạy chính thức đầu tiên, không chỉnh sau khi thấy kết quả.

Mọi NFR đều có ca đối chứng chính thức cố ý làm chậm hay làm lỗi hệ thống để chứng minh ngưỡng đỏ được trước khi dùng lần chạy xanh làm kết luận. Kết luận theo từng NFR do `npm run slo` sinh từ các lần chạy hợp lệ, không đếm tay.

## Hệ thống được test

- **QuickPizza**: ứng dụng web mẫu của Grafana gợi ý một chiếc pizza ngẫu nhiên theo ràng buộc của người dùng, dùng để học và trình diễn kiểm thử hiệu năng.
- **Bản công khai để tham khảo**: repo nguồn https://github.com/grafana/quickpizza (Apache-2.0).
- **Nơi chạy test**: container Docker trên máy cục bộ, `http://127.0.0.1:3333` từ máy, `http://qp-app:3333` trong mạng Docker riêng; ảnh ghim digest. k6 chỉ nối mạng Docker nội bộ với ứng dụng, mọi host khác bị chặn.

| | Bản công khai | Bản chạy test |
|---|---|---|
| Địa chỉ | Repo nguồn (có bản demo do Grafana vận hành) | `http://127.0.0.1:3333`, `http://qp-app:3333` |
| Phiên bản | Bản phát hành mới nhất | 0.15.32, digest `sha256:43c33138…0244`; PostgreSQL 18.7 |
| Giới hạn | Không công bố | Ứng dụng 2 CPU, 512 MiB; cơ sở dữ liệu 1 CPU, 512 MiB |
| Vai trò | Để người đọc tìm hiểu và tự dựng | Nơi chạy toàn bộ lần chạy tải |

Lý do không chạy tải trên bản demo công khai: tải lớn vào hệ thống không phải của mình là tấn công từ chối dịch vụ; mỗi gợi ý ghi dữ liệu nên bản riêng phải dựng lại về gốc trước mỗi lần chạy; số đo qua Internet không so được giữa các lần. Chi tiết: `docs/he-thong-duoc-test.md`.

## Kết quả

14 lần chạy chính thức ngày 2026-12-23 (commit `05dd267`), mỗi lần dựng lại môi trường; bảng SLO: `qa-runs/quickpizza-recommendation/slo.md`.

| Câu hỏi | Loại test | Số đo | Kết luận |
|---|---|---|---|
| RQ-1: đạt ngưỡng ở tải mong đợi (10 gợi ý/giây)? | average-load ×3, 5 phút | p95 109,1 / 109,2 / 109,3 ms (ngưỡng 1 000 ms); lỗi 0 %; check 100 % | NFR-1 → NFR-3 **đạt** |
| RQ-2: chịu tải căng (50/giây)? | stress, 1 lần, 8 phút | p95 115 ms (ngưỡng 10 s); lỗi 0; CPU ứng dụng 116 / 200 %, cơ sở dữ liệu 77 / 100 % | Đạt ngưỡng ở lần duy nhất; `slo.md`: chưa đủ bằng chứng (dưới 3 lần) |
| RQ-3: chịu đột biến (đỉnh 100/giây)? | spike, 3 lần, 4 phút | Cả ba lần k6 không đưa đủ nhịp: bỏ 150–229 iteration; p95 ở đỉnh 2,1–2,9 s; check 0,979–0,998; cơ sở dữ liệu chạm trần 1 CPU | **Chưa trả lời trọn**: hệ thống chậm rõ ở đỉnh, nhưng số iteration bị bỏ gần bằng số VU k6 khởi tạo giữa chừng, chưa tách được phần do hệ thống; NFR-6, NFR-7 N/A, chờ chạy lại sau khi sửa cấu hình VU (Q17); quan sát O-07, không phải bug |
| RQ-4: chạy lâu có suy giảm? | soak, 1 lần, 30 phút | p95 127 ms; theo phần 120 / 129 / 130 ms; RAM không tăng dần | Không thấy suy giảm dần; tăng khoảng 8 % khi bảng dữ liệu chạm trần rồi giữ |

| Ca đối chứng | Lỗi có chủ đích | Kết quả |
|---|---|---|
| SCN-03 (average-load) | làm chậm gợi ý 1,5 s | k6 thoát 99, NFR-1 đỏ (p95 1 609 ms) |
| SCN-04 (average-load) | làm lỗi 20 % | NFR-2 đỏ (21,6 %), NFR-3 đỏ (0,861) |
| SCN-05 (stress), SCN-06 (spike) | làm chậm 11 s + làm lỗi 20 % | NFR-4 → NFR-7 đỏ (p95 khoảng 11,1 s; check 0,86–0,87) |
| SCN-07 (soak) | làm chậm 1,5 s + làm lỗi 20 % | NFR-8, NFR-9 đỏ |

- Không có bug: không NFR nào vượt ngưỡng ở ≥ 3 lần chạy hợp lệ. Spike là quan sát O-07: độ trễ và CPU phía máy chủ tăng cùng lúc, log ứng dụng có lỗi `context canceled` khi đọc cơ sở dữ liệu.
- Giới hạn: ngưỡng và số nghiệp vụ là giả định có trích dẫn; k6 và hệ thống cùng máy; baseline đo khi dữ liệu dưới trần 5 000 pizza; stress, soak chỉ một lần theo ngân sách (75–130 phút máy, đã dùng khoảng 80).
- Các quyết định ở cổng HITL #0 → #3 và pre-flight do orchestrator đưa ra theo ủy quyền của chủ đồ án; project-manager và qa-reviewer xác nhận thay chủ đồ án ngày 2026-12-23 (`q-and-a.md`, bảng "Cổng ủy quyền" và mục "Căn cứ xác nhận"). Feature đóng có ngoại lệ: NFR-4, NFR-5, NFR-8, NFR-9 một lần đạt (Q15); NFR-6, NFR-7 chờ chạy lại spike sau khi sửa cấu hình VU (Q17, báo cáo mục 9).

Chi tiết: `docs/test-completion-report-20261223.md`; `qa-runs/quickpizza-recommendation/triage.md`, `slo.md`.

## Vì sao kết quả không thể xanh giả

Một lần chạy k6 thoát 0 chưa phải là "đạt". Đồ án chặn kết quả xanh giả bằng bốn lớp, đều do máy kiểm:

1. **Ngưỡng chỉ từ `nfr.csv` đã duyệt**: script không có ngưỡng viết tay; `npm run check:k6` báo lỗi khi threshold khác bảng, khoá threshold lặp (k6 bỏ qua khoá lặp mà không báo), hay check không có threshold trên `checks` (check hỏng không làm k6 thoát khác 0). `nfr.csv` commit ở `0031c78` trước lần chạy chính thức đầu tiên; `run-k6 --official` từ chối chạy khi file quyết định lần chạy chưa commit.
2. **Ca đối chứng phải đỏ trước**: mỗi NFR có một lần chạy chính thức cố ý làm chậm (biến `QUICKPIZZA_DELAY_*` của QuickPizza: 1,5 s quanh ngưỡng 1 s, 11 s quanh ngưỡng 10 s) hay làm lỗi (`QUICKPIZZA_FAIL_RATE_*` 20 %); k6 phải thoát 99 đúng threshold của NFR đó (kết cục `control-red-on-target`). NFR chưa có ca đối chứng đỏ thì `build-slo` không cho "đạt".
3. **Lần chạy phải hợp lệ mới được tính** (`scripts/build-slo.mjs`): kết cục đúng; đủ ≥ 95 % iteration kế hoạch, bỏ ≤ 1 %; đủ thời lượng; cây làm việc sạch; cùng dấu vân tay môi trường (mã hash của script, digest ảnh, giới hạn container) với baseline; threshold đo trên 0 mẫu không tính (k6 coi p95 của tập rỗng là 0 nên vẫn "đạt"). Lần không tính được liệt kê kèm lý do trong `slo.md`.
4. **Kết luận từ ≥ 3 lần**: "đạt" cần ≥ 3 lần hợp lệ đều đạt và ca đối chứng đã đỏ; 1–2 lần hỏng là "chưa kết luận"; dưới 3 lần là "chưa đủ bằng chứng". Canary `GET /api/quotes` tự dừng lần chạy khi hệ thống ngừng trả lời; lần bị dừng không chấm NFR.

## Agent và cổng duyệt

Sơ đồ cho thấy agent của từng bước, file chính mỗi agent ghi, cổng của người và vòng soát của qa-reviewer. Hình khối: chữ nhật = orchestrator, agent theo bước; bo tròn = qa-reviewer; hình thoi = cổng của người; lục giác = luật do orchestrator, máy kiểm áp; hình bình hành = file.

```mermaid
flowchart TD
    OR["orchestrator<br/>/qa-orchestrator"]
    S0A["[0a] intake"]
    F0[/"intake.md, q-and-a.md,<br/>cho phép tải"/]
    H0{"HITL #0<br/>đích, cho phép tải"}
    S1["[1] test-design"]
    F1[/"nfr.csv NFR-1 → 9,<br/>workload-model.md"/]
    H1{"HITL #1<br/>số nghiệp vụ, ngưỡng"}
    S2["[2] test-impl"]
    F2[/"scenarios.csv SCN-01 → 10,<br/>test-data.md"/]
    H2{"HITL #2<br/>kịch bản, phút máy"}
    S3["[3] script-gen-k6<br/>ca đối chứng nháp"]
    F3[/"k6/journeys/pizza.js"/]
    GD{{"Luật trước lần chạy<br/>check:k6, đối chứng đỏ"}}
    HP{"Pre-flight<br/>khung giờ, tiêu chí dừng"}
    S4["[4] executor-k6<br/>smoke, đối chứng, baseline ×3"]
    FR[/"run-results/, triage.md"/]
    H3{"HITL #3<br/>bug, severity"}
    S6["[6] bug-reporter"]
    F7[/"slo.md<br/>npm run slo"/]
    QR(["qa-reviewer<br/>sau mỗi bước, [8]"])
    HC{"Commit<br/>chủ repo"}
    OR -- "gọi theo bước" --> S0A
    S0A --> F0 --> H0 --> S1 --> F1 --> H1 --> S2 --> F2 --> H2 --> S3 --> F3 --> GD --> HP --> S4 --> FR
    FR -- "vượt ngưỡng ≥ 3 lần" --> H3 --> S6
    FR -- "[7] build-slo" --> F7
    OR -- "gọi soát đầu ra" --> QR
    F7 -- "[8] review cuối" --> QR
    QR -- "review-final.md" --> HC

    classDef agent fill:#E1F5EE,stroke:#1D9E75,color:#1b1b1b
    classDef review fill:#E8E6FA,stroke:#6a5fc9,color:#1b1b1b
    classDef human fill:#FAEEDA,stroke:#BA7517,color:#1b1b1b
    classDef file fill:#FAECE7,stroke:#D85A30,color:#1b1b1b
    class OR,S0A,S1,S2,S3,GD,S4,S6 agent
    class QR review
    class H0,H1,H2,HP,H3,HC human
    class F0,F1,F2,F3,FR,F7 file
```

Đọc sơ đồ:

- Đợt này chủ đồ án ủy quyền HITL #0 → #3 và pre-flight cho orchestrator; mỗi quyết định ghi ở bảng "Cổng ủy quyền" của `qa-runs/quickpizza-recommendation/q-and-a.md`, project-manager và qa-reviewer xem lại, chủ đồ án xác nhận sau đợt.
- qa-reviewer và project-manager chạy là agent con độc lập, ngữ cảnh tách khỏi orchestrator; biên bản ở `qa-runs/quickpizza-recommendation/reviews/`, `reviews/`.
- Pipeline đầy đủ: `docs/qa-kit/pipeline-performance-k6.md`.

## Cấu trúc vận hành

Sơ đồ cho thấy những gì chạy trên máy trong một lần chạy chính thức. Hình khối: hình thoi = người; chữ nhật = phiên AI, script, container; lục giác = máy kiểm (cho qua hay chặn); bo tròn = kiểm tra trên CI; hình bình hành = file.

```mermaid
flowchart LR
    NG{"Người duyệt<br/>cổng, commit"}
    subgraph MAY["Máy chạy test"]
        AI["Phiên Claude Code<br/>orchestrator, agent"]
        subgraph REPO["Repo đồ án"]
            RK["npm run k6<br/>run-k6.mjs --official"]
            SLO["npm run slo<br/>build-slo.mjs"]
            GK{{"check-k6, check-target,<br/>nhãn duyệt, digest, commit"}}
            CSV[/"nfr.csv, scenarios.csv,<br/>qa-targets.json"/]
            OUT[/"run-results/, slo.md"/]
        end
        subgraph DK["Docker"]
            K6["k6 2.4.0<br/>chỉ mạng sut (internal)"]
            SUT["QuickPizza 0.15.32<br/>2 CPU, 127.0.0.1:3333"]
            DB["PostgreSQL 18.7<br/>không mở cổng"]
        end
    end
    subgraph CI["CI: checks.yml"]
        CK(["lint, test, check:k6,<br/>check:docs, slo khớp commit"])
    end
    NG -- "duyệt" --> AI
    AI --> RK
    AI --> SLO
    CSV --> GK
    RK -- "kiểm trước Docker" --> GK
    GK -- "đạt: dựng lại, chạy" --> K6
    K6 -- "qp-app:3333" --> SUT --> DB
    RK -- "run-UTC.json" --> OUT
    SLO -- "đọc, ghi slo.md" --> OUT
    CK -. "đọc file đã commit, không tạo tải" .-> OUT

    classDef agent fill:#E1F5EE,stroke:#1D9E75,color:#1b1b1b
    classDef review fill:#E8E6FA,stroke:#6a5fc9,color:#1b1b1b
    classDef human fill:#FAEEDA,stroke:#BA7517,color:#1b1b1b
    classDef file fill:#FAECE7,stroke:#D85A30,color:#1b1b1b
    class AI,RK,SLO,GK,K6,SUT,DB agent
    class CK review
    class NG human
    class CSV,OUT file
```

Đọc sơ đồ:

- `run-k6.mjs` không đạt điều kiện (đích, digest, nhãn duyệt, file chưa commit) thì không khởi động Docker, không có request nào tới đích.
- Lần chạy chính thức xoá và dựng lại ứng dụng, cơ sở dữ liệu kèm volume trước khi chạy; ghi số dòng dữ liệu lúc đầu, mẫu `docker stats` của ba container, histogram phía máy chủ trước và sau.
- CI không tạo tải: dựng lại `slo.md` từ kết quả đã commit và so với bản commit.

## Bảng kiểm chứng

| Lệnh | Lần chạy gần nhất | Kết quả | Không chứng minh |
|---|---|---|---|
| `npm run lint` | 2026-12-23 | 20 file, 0 lỗi | Logic đúng (chỉ cú pháp, LF) |
| `npm test` | 2026-12-23 | 50/50 pass (máy kiểm, cấu hình, bảng SLO, chặn đích, tóm tắt không lộ token) | Hành vi của k6 thật hay của QuickPizza |
| `npm run check:k6` | 2026-12-23 | 0 lỗi, 0 cảnh báo | Ngưỡng đúng nghiệp vụ (chỉ khớp `nfr.csv` đã duyệt) |
| `npm run check:docs` | 2026-12-23 | 0 lỗi, 1 cảnh báo về câu chữ trong một biên bản review | Nội dung tài liệu đúng |
| `npm run slo` rồi `git status` | 2026-12-23 | `slo.md` dựng lại trùng bản commit | Lần chạy được chạy đúng cách (chỉ tính lại từ file kết quả) |
| `npm run k6 -- … --official` (14 lần) | 2026-12-23 | 5 ca đối chứng `control-red-on-target`; 3 baseline, stress, soak `thresholds-ok`; 3 spike `load-not-delivered` | Hiệu năng trên phần cứng, cấu hình khác hay với dữ liệu thật |
| Gitleaks (`git` và `dir`) | 2026-12-23 | Không phát hiện bí mật (2 dòng dữ liệu test của code mẫu ghi ở `.gitleaksignore` kèm lý do) | Bí mật ngoài mẫu luật của Gitleaks |
| CI `checks.yml` | Chưa chạy trên GitHub (repo chưa đẩy) | Cùng các lệnh trên, chạy cục bộ đạt | Môi trường Linux của runner |

## Thử nhanh bằng Docker

Cần Docker; các lệnh chỉ chạm container cục bộ. Trên Git Bash thêm `MSYS_NO_PATHCONV=1` trước lệnh `docker`.

```bash
# 1. Dựng QuickPizza và PostgreSQL đúng digest của đồ án, chờ sẵn sàng
docker compose up -d --wait db app && curl -s http://127.0.0.1:3333/ready

# 2. Một lần smoke 30 giây bằng k6 trong Docker (ra test-results/, không vào qa-runs/)
npm ci && npm run k6 -- quickpizza-recommendation --scn=SCN-01 --draft

# 3. Ca đối chứng: làm chậm gợi ý 1,5 s, k6 phải thoát 99 đúng NFR-1, rồi dọn môi trường
npm run k6 -- quickpizza-recommendation --scn=SCN-03 --draft --control=NFR-1; docker compose down -v
```

## Cách chạy chính thức

**Yêu cầu**: Node.js ≥ 22, Docker Desktop hay Docker Engine có Compose, Git. Đặt `DOCKER_CONTEXT=default` khi máy có nhiều context.

```bash
npm ci
npm run lint && npm test && npm run check:k6 && npm run check:docs
npm run k6 -- quickpizza-recommendation --scn=SCN-01 --official                      # smoke
npm run k6 -- quickpizza-recommendation --scn=SCN-03 --official --control=NFR-1      # ca đối chứng
npm run k6 -- quickpizza-recommendation --scn=SCN-02 --official --role=baseline      # baseline, 3 lần
npm run slo -- quickpizza-recommendation                                             # bảng SLO
```

- Lần chạy chính thức cần nhãn `Chốt HITL #1`, `Chốt HITL #2`, `Duyệt pre-flight` đã điền và file quyết định lần chạy đã commit.
- Kết quả ghi vào `qa-runs/quickpizza-recommendation/run-results/`.

### Kiểm tra tự động (CI)

Workflow `.github/workflows/checks.yml` chạy ở mỗi lần push lên `main` và mỗi pull request: `lint`, test đơn vị, `check:k6`, `check:docs`, `slo.md` dựng lại phải khớp bản đã commit. CI không tạo tải.

## Bản đồ repo

| Đường dẫn | Nội dung |
|---|---|
| `docs/he-thong-duoc-test.md` | Hệ thống được test, nguồn, lý do chạy cục bộ, dựng lại, giấy phép |
| `docs/ke-hoach-kiem-thu.md` | Kế hoạch kiểm thử: rủi ro, cách tiếp cận, tiêu chí, giới hạn tác động |
| `docs/test-completion-report-20261223.md` | Báo cáo hoàn tất: kết quả theo NFR, bảng tương đương môi trường, phủ, cải tiến |
| `docs/ai-log.md` | Nhật ký dùng AI |
| `docs/qa-kit/` | Tài liệu của qa-agent-kit: luật, pipeline, mẫu, bài học |
| `qa-runs/quickpizza-recommendation/intake.md`, `q-and-a.md` | Tiếp nhận, cho phép tải, câu hỏi và bảng "Cổng ủy quyền" |
| `qa-runs/quickpizza-recommendation/nfr.csv`, `workload-model.md` | NFR có nguồn; số nghiệp vụ → nhịp → VU |
| `qa-runs/quickpizza-recommendation/scenarios.csv`, `test-data.md` | Kịch bản tải SCN-01 → SCN-10; dữ liệu |
| `qa-runs/quickpizza-recommendation/pre-flight.md`, `triage.md` | Phiếu trước lần chạy; phân loại từng lần chạy |
| `qa-runs/quickpizza-recommendation/slo.md` | Bảng SLO (sinh bằng `npm run slo`) |
| `qa-runs/quickpizza-recommendation/run-results/` | Kết quả lần chạy chính thức (JSON, tóm tắt, log) |
| `qa-runs/quickpizza-recommendation/reviews/`, `reviews/` | Biên bản review từng bước, kế hoạch, PM |
| `k6/`, `scripts/`, `tests/unit/` | Hành trình k6, thư viện; script chạy, máy kiểm; test đơn vị |
| `docker-compose.yml`, `qa-targets.json` | Hệ thống được test ghim digest; đích được phép |

## Giấy phép

QuickPizza phát hành theo Apache-2.0, k6 theo AGPL-3.0, PostgreSQL theo PostgreSQL License. Repo này không chứa mã nguồn hay ảnh Docker của các dự án đó; người chạy kéo ảnh chính thức theo digest ở `docker-compose.yml`.

## Lịch sử thay đổi

| Ngày | Thay đổi |
|---|---|
| 2026-12-23 | Tạo README của đồ án |
| 2026-12-23 | Kết quả spike (RQ-3) ghi là k6 không đưa đủ nhịp, nguyên nhân chưa tách được (review hoàn tất B1) |
| 2026-12-23 | Cổng ủy quyền đã xác nhận; NFR-6, NFR-7 chờ chạy lại theo Q17 |
