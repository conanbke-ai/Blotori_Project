# ACTIVE_WORK

## 2026-12-04 · 편집기 통합 및 지식자료 인계

- **#14 코퍼스 검증 인계 | 연구 전용·보류** — 원본 브랜치와 검증 스크립트 2개를 보존한다. 두 스크립트는 제품·출시 범위에 반영하지 않는다. 구조 정리 후 별도 승인을 받아 재개할 때 합성 입력으로 먼저 검증한다. 실제 데이터·학습·운영 검증은 NOT_RUN이다. 재개 시 이미지 중심 글의 시각 집계와 문체 통계 분리, 코퍼스 집계와 커버리지 기준을 수집·인증 워크플로와 분리해 검증한다.
  - 원본 [#14](https://github.com/conanbke-ai/Blotori_Project/pull/14) HEAD `ac58420daf93a9372e81fc751610922ced9523a7`.
  - `scripts/blog-corpus/validate-eligibility-separation.mjs` · blob `52a8286872a583a986e575062012ae6e33dfcec8`
  - `scripts/blog-corpus/validate-materialized-corpus.mjs` · blob `00b9d9a0da7e659430c5c978ca5ab78f45c1e9fa`

- **B-C-COMPOSER-CONTRACT | MAIN_INTEGRATED** · 담당 B-C(편집기), 원본 PR 작성자 `conanbke-ai`. [#29](https://github.com/conanbke-ai/Blotori_Project/pull/29)의 원본 인계는 `3f8da31211165b0c071fc020163f8e8b6cfc3201`에서 보류였으나, 최종 브랜치 `codex/provider-layout-integration`의 `26a16b7c617e34b8dc99b4e21b84001b12cb6c06`을 `653a35d70c6bb1a89c3dcc7d7dfd497e92178740`으로 병합했다. 현재 main의 `app/page.tsx`는 응답 모드와 초안 형식을 검사해 비정상 응답에 기존 원고를 유지하며, 정상 응답만 미리보기로 넘긴다. `app/api/generate/route.ts`, `lib/application/content-generation-port.ts`, `lib/application/generate-blog-draft.ts`에 통합 생성 경계가 있다. 이 범위를 다시 구현하지 않는다.
- **검증·복구:** 원본 PR·커밋과 실제 병합 SHA를 근거로 보존한다. 과거 후보의 브라우저 실패·통과를 현재 main의 검증으로 승계하지 않는다. 운영 Provider·네이버 저장·발행은 `NOT_RUN`. 서버 재시도나 여러 탭의 중복 방지는 이 항목의 완료 범위가 아니다. #28의 합성 DOCX 검증은 합성 입력에 한한다. 실제 PDF 검증은 `NOT_RUN`이며, 음식·네이버 이미지 미반영 후보는 기존 보류 상태를 유지한다.
  - **2026-12-24 구조 종료** · #56 상태 확인 Provider 주입과 #57 원고 저장소 주입을 `main` `56cc882abf61111c2a893fd24b616a55a3093ffe`에 반영했다. 구조 원본 22건의 분류를 마쳤으며 추가 필수 소스 변경은 0건이다. [Validate](https://github.com/conanbke-ai/Blotori_Project/actions/runs/51480637033)와 [Composer Browser QA](https://github.com/conanbke-ai/Blotori_Project/actions/runs/51480637078)가 통과했다.
  - **`LOCAL_SYNC_PENDING`** · 공식 로컬 `main`은 위 원격 기준의 조상이다. 로컬 고유 `main` 커밋과 신규 원격 추적 경로 충돌은 각 0건이다. 동기화 전 별도 승인에 따라 미커밋 문서 원본, 로컬 refs와 자료를 보존한다.
- **B-C-ONE-OFF-STYLE-PACK | DEFERRED_AFTER_ARCHITECTURE**: 임시 스타일 팩 수신·미리보기는 기존 로컬 작업에서 발견했으나 제품 진입점에 연결되지 않았다. 과거 오프라인 검사 2건은 현재 main 검증이 아니다. 구조 정리 후 편집기 입력 계약에 맞춰 검토한다. 사용자 동의 없이 일회성 입력이 프로필·초안에 저장되지 않는지 확인해야 한다. #26 원본 SHA `7c432f7d419b2330bfc85394f99c9e5e71fea518`를 기준으로 한 미커밋 소스 6파일 후보의 과거 보존 기록이 있으며, 현재 복구 가능 여부는 `UNVERIFIED`다.
  - 과거 보관본 식별자는 `blotori-style-transfer-7c432f7-local-source.zip`이다. 현재 복구 가능 여부는 `UNVERIFIED`이며, 실제 PDF 원본은 `BLOTORI-PDF-CUSTODY`에서 별도로 `UNVERIFIED` 상태를 유지한다.
- **BLOTORI-PDF-CUSTODY | UNVERIFIED** · 2026-12-08, 읽기 전용 점검. 현재 프로젝트의 지식 자료 폴더에는 출처 목록·바로가기 17건과 다운로드 스크립트가 있으며 PDF는 확인되지 않았다. 다운로드용 출처 묶음과 10월 13일 마이그레이션 백업의 목록 및 내부 ZIP 33개에도 PDF 항목이 없었다. 이 확인은 점검한 위치에 한정되며 PDF의 다운로드 성공·파일 손상·삭제 여부를 입증하지 않는다. 실제 브라우저 자료함의 첨부 원본은 계속 `UNVERIFIED`. 출처 ZIP에서 확인한 내용은 출처 목록·링크·스크립트이며 PDF는 0건이다. 다운로드 스크립트 실행 여부와 실제 PDF 위치·원본 상태는 `UNVERIFIED`다.
  - 보존: 확인한 목록·스크립트·백업과 기존 브라우저 자료함을 유지한다. 자료함 초기화, 원본 이동·삭제, 재다운로드 및 게시·유료 호출은 하지 않았다. 개인 PC 경로·실제 첨부 본문은 Git에 넣지 않는다.
  - 재개 조건: 가져오기·보내기를 실행하기 전에 기존 브라우저 프로필과 원래 주소의 첨부 인벤토리를 읽기 전용으로 확인한다. 발견된 원본은 이름·크기·SHA-256을 대조하고, 구조 정리 이후 동일 바이트를 연 뒤 선택한 첨부만 생성 요청에 포함되는지 격리 환경에서 검증한다. 확인 전에는 복구 완료나 원본 손상으로 표시하지 않는다.
  - **12/09 직접 첨부 전달(격리)**: main `270855da56a68ddef5cfc5c65100341bf1eec237`의 `/api/generate`와 모의 OpenAI 어댑터에서, 정상 합성 PDF 1개는 검색 설정이 없어도 원본 바이트 그대로 전달됐다. 정상 PDF 9개 요청은 앞 8개만 전달하면서 누락 안내 없이 HTTP 200이었다. 구조 정리 후에는 화면·서버 공통 한도(파일 수, 개별·합산 크기)를 적용하고 제외 파일명과 사유를 생성 전에 표시한다. 직접 첨부 전달, 검색 활용, 원고에 실제 반영을 각각 검증하며, 이번 결과는 전달에 한한다. 사용자 PDF의 위치·상태는 여전히 `UNVERIFIED`, 실제 AI 해석·원고 반영은 `NOT_RUN`.
- **B-C-SINGLE-POST-STYLE-REFERENCE | DEFERRED_AFTER_ARCHITECTURE** · 담당 B-C, 원본 [#12](https://github.com/conanbke-ai/Blotori_Project/pull/12) `feature/style-reference-modes@71cc7d911f1df102b71d625afbe4b257fec4515f`, `lib/domain/style-reference.ts`, `app/api/generate/route.ts`, `lib/infrastructure/openai-content-adapter.ts`. 임시 스타일 팩과 다른 항목이다. 현재 main의 문체 저장·재사용은 [#19](https://github.com/conanbke-ai/Blotori_Project/pull/19) 병합 `99567b57eeea0b64af4f73e73b8de0d0a4822f41` 이후 기존 방식(`customStyle`/Blog DNA)을 사용하므로 다시 개발하지 않는다. #12의 1회용 본문 참고는 API에만 있고 입력 화면은 미연결이다. 모의 생성에서 main은 해당 입력을 무시했고, #12는 본문을 이번 생성에만 전달했으나 숫자 본문은 500, 정의되지 않은 모드는 기본 동작으로 처리했다. 원격 PR/HEAD 확인, 별도 복원 검증 `NOT_RUN`. 재개 시 한 번의 요청으로만 문체를 참고하고, 잘못된 입력을 명확히 거절하며 본문을 저장 문체·팩·초안·로그에 남기지 않는지 확인한다. 사실 근거와 문체 입력을 분리하고, 실제 모델의 반영·비복제 및 브라우저 검증은 `NOT_RUN`.
  - **제공자 보관은 앱 내 저장과 별도:** #12 원본 `lib/infrastructure/openai-content-adapter.ts`의 `responses.create`는 `store`를 지정하지 않는다. [OpenAI Responses API](https://developers.openai.com/api/reference/resources/responses/methods/create)의 기본값은 `true`이며, 응답을 나중에 API로 다시 조회할 수 있게 보관하는 설정이다. 1회용 모드 재개 시 모의 공급자 요청에서 `store: false`, 이전 응답 이어 쓰기 및 대화 연결 없음, 일반 생성 경로 불변을 확인한다. 합성 참조 문장이 생성 성공·실패 후, 새로고침 및 다음 생성 시 프로필·초안의 참조 입력·앱 로그에 남거나 재전송되지 않는지도 확인한다. `store: false`만으로 [제공자의 악용 모니터링 보관](https://developers.openai.com/api/docs/guides/your-data)까지 없다고 보장하지 않는다. 실제 계정 보관 설정은 `UNVERIFIED`, 유료 호출은 `NOT_RUN`.

- **B-C-REFERENCE-SELECTION-RACE | DEFERRED_AFTER_ARCHITECTURE** · 기존 변경의 병합·정리와 구조 정리 후 재개한다. 관련 구현 PR은 없다.
  - **첫 기능 재개 대상** · 첨부 준비 중이거나 읽기가 실패하면 이전 첨부가 전송되지 않아야 한다. 준비 완료 뒤 요청의 첨부는 최신 선택과 정확히 일치해야 한다.
  - 기존 증거: B-A `01a28790-3335-70ce-8096-ec51ced3f67b`, Chromium `158.0.8127.0`. 합성 `A.txt`의 선택을 해제하고 `B.txt` 읽기를 지연시킨 뒤 즉시 생성했다. 서버 도달 전 가로챈 요청에는 `A.txt`의 이름과 내용이 포함됐고, 준비 완료 뒤 다시 생성한 요청에는 `B.txt`만 포함됐다. 해당 검수의 Provider 호출과 외부 요청은 각각 0건이었다. 실제 PDF·외부 응답은 `NOT_RUN`, 재현 러너의 임시 저장 지속·복구 여부는 `UNVERIFIED`.
  - 코드 기준: `app/BlotoriAssetStudio.tsx` blob `f6df179030d292f70a0b08e6a4a5290ef433773a`, `app/page.tsx` blob `d279ea169e8d7f48072809ae22c436f7d4a460f4`.
  - 완료 기준: 같은 절차로 읽기 지연과 실패를 각각 모의하고, 준비 중이거나 읽기에 실패하면 이전 자료가 담긴 요청이 나가지 않는지 확인한다. 준비 완료 후 모의 요청의 첨부 ID·이름·내용은 최신 선택과 정확히 일치해야 한다.

## Provider, layout and generation reliability integration — 2026-11-25

- Workstream `BLOTORI-PHASE2-20261125`. Standalone checkout `blotori-provider-integration-20261125`, branch `codex/provider-layout-integration`. Actual main at preflight `b1f79491ec44991324f9cc5541aba74c2d5afdb9`. Input heads [#26](https://github.com/conanbke-ai/Blotori_Project/pull/26/files) `7c432f7d419b2330bfc85394f99c9e5e71fea518` and [#28](https://github.com/conanbke-ai/Blotori_Project/pull/28/files) `566e47a236266904178962094a2c7e537978a4f2`. #26 changes 49 paths (+14,490/−105) by three-dot diff and GitHub metadata. Its description counts 13 from an earlier range.
- Both PRs identify `conanbke-ai` as author. The Composer checkout has a local `app/responsive-inspector.css` edit and remains under its existing custody. The corresponding Codex thread is idle after a usage-limit error. No formal overlapping lease handoff was confirmed. This checkout owns only the isolated integration candidate and QA, with source PRs and the canonical local working tree outside its write scope.
- Common operating policy applies through §31. Verified remote policy blob `bc417c93873971640ac4e600b38a77a9c273c31f`, SHA-256 `B1C6E419128A2EF30499F0AEDC094B8B6FC7201883615D9E045EA3668F54FD62`, Blueprint SHA-256 `D41D030E34241A2F649EDE882E8526ADEB94009CBBBBD0C232826BEEB99D8DA4`. Old local policy stops at §29.
- Reconciliation commit `b276053b89214e9d4f4527df2bf5265ab3949de8` combines the two input heads. `generateBlogDraft` passes the same deterministic layout plan and admitted input to `ContentGenerationPort.generate` once, then runs the existing validation before and after normalization. Runtime composition retains key precedence and explicit Mock gating. The adapters, response envelope, existing RAG warning/HTTP behavior, token budget and request payload retain their existing contracts. Nine #26 fixture injections were migrated to the selected port, and #28 route fixture confirms layout traversal and the existing HTTP/RAG behavior.
- Composer regression: same-task click dispatch before React's disabled state led to two actual loopback POSTs, with distinct trace IDs. `app/page.tsx` adds a synchronous per-component guard with `finally` release and displays an outcome-unknown message for timeout/network failures. The prior 200/502 validation deliberately awaited completion and clicked again after an edit. It represented two operations. New Chromium QA saw one first dispatch, zero pending dispatches, an allowed same-input request after completion, exact IndexedDB preservation on a timeout fixture and successful manual-edit restoration without replay.
- Server request IDs are minted after each POST arrives for correlation. `variationNonce` guides draft variation. IndexedDB persists drafts rather than a shared generation-operation ledger. Same-body HTTP replays and separate tabs or page instances can start independent operations. Reload restores the draft without submitting again and leaves an already-sent request's upstream outcome unknown. Any future idempotency contract needs an authenticated owner scope, per-operation key, matching payload fingerprint, transactional claim and pending/completed/unknown state in shared persistence, and authorized retrieval of a completed result. Content equality cannot decide whether the user intentionally requested a new version. No process-memory deduplication or billing conclusion is claimed.
- SDK loopback fixture (installed OpenAI SDK 7.10.0): current defaults `maxRetries=2`, timeout 600,000 ms. One logical call received 3 HTTP attempts for 503/429, 1 for terminal 400, 2 for connection reset after receiving the request, and 3 for body-received timeout. Fixture-only opt-out yielded 1. No idempotency header was observed. Upstream execution, billing and safe replay remain unknown after loss of a response. Provider defaults and result-cache behavior stay in their current contracts.
- Existing Windows hash QA exposed CRLF conversion of four reviewed corpus JSON artifacts. `.gitattributes` pins these four paths to LF and keeps #26 blob bytes and pinned hashes identical. The Browser QA fixtures now assert #26's actual input-adjusted toast and generated section styling. They also reject the internal editorial boilerplate removed by #26 commit `b5cb0d2`.
- Verification at the integration candidate (Windows, Node 24.11.1, Next 16.3.4) passed `npm run lint`, `npm run build`, `npm run qa:platform`, `tsc -p tsconfig.content-design-check.json`, Provider fixture 5/5, layout/food/provenance/design unit checks, SDK transport 6/6 and keyless Chromium regressions. Browser scope includes planned layout, facts/anchors, feedback and restore, mobile toolbar, draft storage, pack exchange, editorial layout, and image clipboard. Two local hostnames were used for local origin isolation. External Provider, real billing, network re-delivery across replicas and real Naver editor fidelity were not exercised.
- [Draft PR #29](https://github.com/conanbke-ai/Blotori_Project/pull/29) published this candidate. Linux browser CI first failed the inherited 360px closed-scroller floor (243px versus 260px). The exact #26 head failed the same assertion at 243px. The CSS and test threshold are the same in both heads. Keep the UI gate and coordinate with the Composer owner of the uncommitted responsive change. The generation regression now has its own CI step and can run before the existing toolbar gate.
- An additional keyless Chromium measurement sent identical payloads from two pages in one context and replayed the first payload with its prior `x-blotori-request-id`. All three mock operations returned 200 with distinct server-issued IDs.

### RAG contract checkpoint

The earlier local fail-closed change remains in the original worktree. The integration candidate retains the published optional behavior. Any introduction of a public REQUIRED mode, a mandatory category policy, or new public HTTP responses requires a separate C-grade decision.

| Case | Current public behavior or evidence | REQUIRED candidate |
| --- | --- | --- |
| Missing fields | 400 before Provider | Keep 400 |
| Unregistered pack | No registered pack input on this route | Reject selection before dispatch. Do not disclose access-controlled pack existence |
| Server settings missing | Optional path can generate without File Search | 503 before dispatch if a mandatory service dependency is missing |
| Search completed with no hits | HTTP 200 with unused-grounding metadata and server warning | An actionable no-source result may warrant 422 |
| Search execution absent or failed | Evidence may be conflated with empty results | Require completed search evidence. 502 candidate for upstream contract failure |
| Provider unavailable | Existing 502, recognized configuration/model 503 and rate-limit 429 | Preserve distinct classes |
| Timeout | Existing timeout error path. Upstream outcome unknown | 504 is a separate approval candidate. No automatic application replay |
| Grounding inadequate | Prior local 502 fixture covered absent evidence or missing names | Reject grounded-success claim pending adequate evidence |
| Claim/source mismatch | No verified claim-level linkage | Hold grounding acceptance pending evidence or review |
| Source license unsuitable | Ingestion policy exists. Runtime per-case rights are unverified | Admit approved sources in the active store and apply attribution obligations |

Earlier local RAG fixtures remain separate evidence for status handling and draft preservation. A source filename or an indexed document alone does not establish claim support or rights to use it. A REQUIRED flow should decide ownership and configuration before dispatch, reuse hosted File Search inside the existing single logical generation, and record outcome without adding another model call.


## Environment contract refreeze — 2026-09-18

- TORI 공통 canonical local env: `.env.example`(Git 추적) + `.env.local`(실제 로컬 값, Git 제외).
- Next.js runtime과 `scripts/sync-knowledge-base.mjs` 모두 `.env.local`을 기준으로 사용한다. legacy `.env` fallback 및 `.env.txt`류 진단 경로는 제거했다.
- machine-readable contract: `configs/environment-contract.json`; human contract: `docs/ENVIRONMENT_VARIABLES.md`.
- env 표준화 후 기존 TypeScript nullability 오류를 최소 수정했고 Blotori Validate run #156에서 TypeScript / platform export QA / production build 전체 PASS.
- Render에서는 동일 변수명을 Secret/Environment로 관리한다.

## Status

`IN_PROGRESS` — Blotori V1 실사용 기준본 구축

## Canonical branch

- `main`

## Current workstream

- `main` 기준 V1 runtime QA / 플랫폼 붙여넣기 검증 / visual acceptance
- TORI 표준 기반 Blotori Composer UI / 플랫폼별 생성·복사 품질 / 제목·문체 전략
- Blotori canonical character/icon asset 적용 + hydration 안정화 + loading motion QA
- 일반 독자용 전문용어 footnote / glossary 생성·정규화·플랫폼 export QA
- 건강·의료 전문자료 Knowledge Base / OpenAI File Search RAG 통합 QA
- Knowledge source manifest / 라이선스 게이트 / 상용·연구 profile 분리 QA
- 외부 생성 이미지 슬롯 drag/drop + 로컬 미리보기 UX

## V1 scope

- [x] 플랫폼 선택 + 자유 주제/카테고리 기반 입력
- [x] 주제별 동적 추가 조건
- [x] 문체 / 글 구성 추천 및 직접 설정
- [x] 문체별 강도 1~5 Strategy (기본값 3)
- [x] 저장·공유형 정보 콘텐츠 문체
- [x] AI 텍스트 생성 1회 구조
- [x] 이미지 역할/프롬프트/삽입 위치 동시 생성
- [x] 이미지 series / independent 연속성 메타데이터
- [x] IMG 라벨 정규화
- [x] 플랫폼별 Generation Strategy 1차
- [x] 목적 × 문체 × 플랫폼 기반 Title Strategy
- [x] 제목 후보 3개 + 후보 적용 UI
- [x] 플랫폼별 Clipboard Exporter 분리
- [x] 읽기 중심 Preview + 편집 모드
- [x] 제목/요약/도입/소제목/본문/마무리/태그 직접 수정
- [x] 이미지 label / placement / prompt 직접 수정
- [x] 이미지 프롬프트 개별 복사
- [x] 플랫폼용 본문 복사 + 태그 별도 복사
- [x] 의료 표현 Rule Engine 1차
- [x] 일반 독자용 전문용어 최대 5개 제한 + 최초 1회 `*` 표시
- [x] `용어해설` 자동 정규화 + 본문 미사용 용어 제거 + 작은 글씨 렌더링
- [x] 플랫폼 export에서 closing 뒤 하단 용어해설 배치
- [x] OpenAI hosted File Search 기반 RAG 연결 구조
- [x] `knowledge-base/` 로컬 자료 디렉터리 + Git 원문 제외 정책
- [x] `knowledge:sync` 새 vector store 생성/업로드/색인/환경변수 기록
- [x] `knowledge:append` 기존 vector store 추가 동기화
- [x] 건강 카테고리 기본 RAG routing + source filename 메타데이터
- [x] `_meta/SOURCES.csv` source catalog / license status / attribution metadata
- [x] commercial/research Knowledge profile 분리
- [x] manifest 미등록·검토중·비상업 자료 기본 색인 차단
- [x] `knowledge:plan` dry-run 포함/제외 사전검증
- [x] vector-store file source/evidence metadata 기록
- [x] Blotori character canonical lock
- [x] Blotori TORI Family 디자인 토큰/테마
- [x] TORI common paw canonical 공통 저장소 등록
- [x] Blotori 색상 파생 paw cursor 기본/pressed 적용
- [x] TOP / BOTTOM 미리보기 이동
- [x] 설정 / 이미지 가이드 접기
- [x] 라우트 진입 Loading 화면
- [x] 콘텐츠 생성 중 Blotori 로딩 오버레이
- [x] 생성 완료 토스트
- [x] 앱 Error / 재시도 화면
- [x] Style preview hydration mismatch 제거
- [x] canonical sheet 기반 Blotori 배경 제거(character cutout) WebP 적용
- [x] Blotori 투명 app icon/fav icon 적용
- [x] canonical Blotori 캐릭터 loading motion 적용
- [x] GitHub Actions `Blotori Validate` 추가
- [x] CI TypeScript check 통과
- [x] CI Next.js production build 통과
- [x] 사용자 생성 이미지 슬롯 업로드/미리보기
- [x] 슬롯별 클릭 파일 선택 + drag/drop
- [x] PNG/JPG/WebP 제한 + 15MB 파일 크기 제한
- [x] 업로드 이미지 실제 비율 미리보기 + 교체/삭제
- [x] 새 원고 생성 시 이전 Object URL 정리
- [x] 이미지 슬롯 변경 CI TypeScript / production build 통과
- [ ] 실제 허용 전문자료를 `knowledge-base/`에 배치 후 `knowledge:plan` 검증
- [ ] 최초 commercial vector store 동기화
- [ ] 실제 OpenAI API + file_search 응답 통합 QA
- [ ] 실제 OpenAI API 응답 통합 QA
- [ ] 실제 네이버 스마트에디터 복붙 보존 테스트
- [ ] rich clipboard 플랫폼 실제 붙여넣기 검증
- [ ] glossary가 포함된 실제 API 응답 / 네이버 붙여넣기 QA
- [ ] desktop / tablet / mobile visual acceptance

## Writing style intensity

- `styleId`와 `styleIntensity(1~5)`를 독립적으로 사용한다.
- 기본 강도는 `3 · 자연스러움`이다.
- 강도는 단순히 유머·이모지를 늘리는 값이 아니다. 각 Style Strategy의 고유 특성을 강화하거나 절제한다.
- `shareable-info`는 훅, 짧은 문단, 체크 포인트, 핵심 강조, 요약, 가벼운 CTA를 중심으로 하는 저장·공유형 정보 콘텐츠 전략이다.
- 자동 추천/직접 설정 문체에도 동일한 강도 개념을 적용한다.
- 문체 강도는 기존 단일 생성 프롬프트에 포함하며 추가 AI 재호출을 만들지 않는다.

상세 기준: `docs/WRITING_STYLE_INTENSITY_STANDARD.md`

## Glossary footnote

- 기본 독자는 일반 블로그 이용자다.
- 쉬운 표현만으로 정확하게 설명할 수 있으면 전문용어를 억지로 넣지 않는다.
- 전문용어는 글 1건당 최대 5개를 기본 상한으로 한다.
- 본문 최초 등장 1회에만 `*`를 붙이고, 하단 `용어해설`에서 짧고 쉬운 1문장으로 설명한다.
- glossary 정규화와 export 변환은 코드 기반으로 수행하며 AI 재호출을 추가하지 않는다.

상세 기준: `docs/BLOTORI_GLOSSARY_FOOTNOTE_STANDARD.md`

## Knowledge Base / RAG

- 별도 모델 학습 없이 OpenAI hosted File Search를 사용한다.
- 기본 적용 범위는 `health`이며 `BLOTORI_RAG_CATEGORIES`로 확장한다.
- 검색은 기존 Responses API 글 생성 요청 안에서 수행하여 애플리케이션 기준 생성 호출은 1회/글을 유지한다.
- 자료가 없거나 vector store가 설정되지 않으면 기존 non-RAG 생성 경로로 fallback한다.
- 전문자료 원문은 저장소에 커밋하지 않는다.
- 실제 검색 여부와 source filename은 `BlogDraft.knowledgeGrounding`에 기록한다.
- `_meta/SOURCES.csv`를 유일한 ingest allowlist로 사용한다.
- 기본 `commercial` profile은 `ALLOW`/`ALLOW_WITH_ATTRIBUTION` + `ingest_default=true`만 색인한다.
- `REVIEW_REQUIRED`, `RESEARCH_ONLY`, `EXCLUDE`, manifest 미등록 자료는 기본 상용 색인에서 제외한다.
- `research` profile은 명시적으로 허용된 연구용 자료까지 포함할 수 있으나 상용 vector store와 분리한다.

상세 기준: `docs/BLOTORI_RAG_KNOWLEDGE_BASE_STANDARD.md`

## Common TORI dependency

- Common paw canonical: `conanbke-ai/Tori_Common_Project/assets/tori-common-standard-paw.webp`
- Common paw policy: `conanbke-ai/Tori_Common_Project/docs/TORI_COMMON_PAW_STANDARD.md`
- Blotori derivative assets:
  - `public/blotori-paw-default.png`
  - `public/blotori-paw-pressed.png`
- Blotori canonical UI assets:
  - `public/blotori-character-transparent.webp`
  - `public/blotori-icon-transparent.webp`
  - legacy UI paths `public/blotori-canonical-mini.webp`, `public/blotori-face-ui.webp` point to the same transparent canonical-derived assets for compatibility.
- Shape/anatomy must remain common; only Blotori palette adaptation is permitted.

## App state UX

Blotori는 단순 spinner가 아니라 아래 상태를 명시적으로 보여준다.

1. `route loading` — canonical Blotori가 노트/카드와 함께 움직이는 진입 모션
2. `empty` — 플랫폼/주제 입력 전 상태
3. `generating` — canonical Blotori 캐릭터 모션 + 단일 AI 요청 대기 중 상태 안내
4. `success` — Blotori icon 기반 생성 완료 피드백
5. `error` — 오류 원인 + 재시도 가능 상태

생성 중 단계 문구는 실제 별도 AI 호출 단계를 의미하지 않는다. 사용자 대기 경험을 위한 진행 안내이며 AI 호출 원칙은 글 1건당 기본 1회를 유지한다.

## Image slot local preview

- 외부에서 ChatGPT/Gemini 등으로 생성한 이미지를 각 `IMG-XX` 슬롯에 바로 넣어 최종 게시물 배치를 확인한다.
- V1에서는 이미지 파일을 서버에 저장하지 않고 브라우저 Object URL로만 미리보기한다.
- 허용 파일: PNG/JPG/WebP, 한 장당 최대 15MB.
- 슬롯 클릭 또는 drag/drop으로 등록하고 `교체`/`삭제`가 가능하다.
- 새 글 생성 시작 시 기존 local preview를 정리해 이전 글 이미지가 새 글에 남지 않게 한다.
- 실제 게시 시 플랫폼 업로더에는 사용자가 원본 파일을 직접 올린다.

## Validation

- GitHub Actions workflow: `.github/workflows/validate.yml`
- Node 22
- `npm run lint` = TypeScript `tsc --noEmit`
- `npm run build` = Next.js production build
- 2026-09-10 최초 CI run에서 TypeScript check / production build 모두 PASS
- 이미지 슬롯 업로드 적용 commit `a0658f75ed03d7a86d2a745d725976999d352629`도 TypeScript check / production build PASS

## Guardrails

- 기본 글 생성은 애플리케이션 기준 AI 1회 호출을 유지한다.
- 이미지 생성 API는 V1에 포함하지 않는다.
- 레이아웃·라벨·복사 변환은 가능한 한 코드 기반으로 처리한다.
- 네이버 자동 로그인/자동 발행 기능은 구현하지 않는다.
- 근거 자료 검색이 실패했을 때 세부 임상 주장을 임의 생성하지 않는다.
- 라이선스/출처가 명확히 승인되지 않은 자료를 상용 Knowledge Base에 자동 색인하지 않는다.
- 승인된 Blotori canonical 캐릭터를 새로 생성한 유사 캐릭터로 대체하지 않는다.
- common paw shape를 프로젝트별로 재해석하지 않는다.
- 캐릭터 cutout은 canonical sheet의 캐릭터 픽셀을 유지하고 배경/주변 sheet 요소만 제거한다.
- 사용자 local preview 이미지는 브라우저 세션용이며 서버 업로드/영구 저장으로 간주하지 않는다.
- 코드 구현 완료를 visual acceptance로 간주하지 않는다.

## POLICY_ACK — ChatGPT logical orchestration — 2026-09-18

- Common baseline: `conanbke-ai/Tori_Common_Project@943b567e7740d72727c45ba4c03d267e99dc4596`
- tags: `AGENT_ORCHESTRATION,AI_SURFACE,CREDIT,DOCUMENTATION`
- result: `ADOPTED`
- Runtime model: ChatGPT logical roles; no Cursor/plugin installation required.
- Surface rule: Chat/connector first; Codex only for repository-local implementation/build/test; Work only for actual rendered/interactive acceptance; LOCAL_RUNTIME for long GPU workloads where applicable.
- Product-specific contracts in this repository remain authoritative over generic common assumptions.

### ORCHESTRATION_V3_ACK — 2026-09-18
- Common baseline: `conanbke-ai/Tori_Common_Project@943b567e7740d72727c45ba4c03d267e99dc4596`
- Added logical gates: Runtime Reliability / AI Output Evaluation.
- Trigger/regression policy: ADOPTED.
- Product runtime code unchanged by this ACK.

### ROUTING_REGRESSION_ACK — 2026-09-18
- Common baseline: `conanbke-ai/Tori_Common_Project@943b567e7740d72727c45ba4c03d267e99dc4596`
- Result: `ORCHESTRATION_REGRESSION_PASS` — 15/15 representative scenarios.
- No product runtime code changed by this ACK.

### PRODUCT_FLOW_QA_ACK — 2026-09-23
- Common baseline: `conanbke-ai/Tori_Common_Project@943b567e7740d72727c45ba4c03d267e99dc4596`
- Result: `ADOPTED`
- User-facing changes require PRE_IMPLEMENTATION_FLOW_QA and PRE_COMPLETION_FLOW_QA; implementation may be reordered/trimmed when the current journey is unnecessarily difficult or risky.
- Product runtime code unchanged by this ACK.

### PROFESSIONAL_QA_V5_ACK — 2026-09-23
- Common baseline: `conanbke-ai/Tori_Common_Project@943b567e7740d72727c45ba4c03d267e99dc4596`
- Result: `ADOPTED`
- Non-trivial feature lifecycle: QA PRECHECK -> implementation -> Functional/Regression -> selected specialist QA -> Accessibility/Compatibility/Visual as applicable -> regression -> QA exit -> Acceptance.
- User-facing flows keep mandatory Product Flow QA before implementation and completion.
- Product runtime code unchanged by this ACK.
