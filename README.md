# 갈 땐 됐는데요+ (RoundTripFit)

같은 캐리어가 가는 편과 오는 편에 모두 들어가는지 비교하는 한국어 웹 앱입니다. GenRank의 실제 AI 답변에서 함께 추천된 항공사를 골라, 공식 선반형 가방 규격에 사용자가 입력한 세 변을 대조합니다. 항공권 검색, 실제 노선 연결, 탑승 승인이나 개인별 무료 수하물 보장을 제공하지 않습니다.

## 로컬 실행

Node.js 26과 npm 11에서 확인했습니다. 프로젝트 루트에서 실행합니다.

```sh
npm ci
node --test tests/engine.test.mjs
node --test tests/web.test.mjs
npm run build
npm run start -- -p 3000
```

http://localhost:3000 에서 열 수 있습니다. 개발용 실행은 `npm run dev`입니다. 공개 주소가 정해지면 빌드 전과 서버 실행 시 같은 `SITE_URL`을 설정합니다. 기본값은 http://localhost:3000 입니다. 로컬 주소는 외부 메신저에서 미리 볼 수 없습니다.

## 데이터와 재현

- 출처: [GenRank.com](https://www.genrank.com/ko-kr/c/services-travel-airlines), [저비용 항공사 질문](https://www.genrank.com/ko-kr/q/budget-airlines-offer-value-ko), [보조배터리 질문](https://www.genrank.com/ko-kr/q/power-banks-ko)
- 공식 [API 문서](https://www.genrank.com/data/api)의 `https://www.genrank.com/api/v2` 아래에서 `GET /categories/{key}/questions`, `GET /categories/{key}/rankings`, `GET /questions/{slug}/results`를 사용합니다. 언어는 ko, 카테고리는 services-travel-airlines와 products-electronics-power입니다. 질문 및 랭킹의 week는 기준 캐시의 week_start입니다.
- 공개 저장소에는 GenRank 원본 답변 텍스트(`response_text`)나 전체 지수(`score`)를 포함하지 않습니다. 대신 웹 빌드에 필요한 경량 스냅샷(`data/snapshot.json`), 항공사 공식 규격(`data/airlines_specs.json`), 주차별 충돌 집계(`data/conflicts_2026-12-27.json`)를 포함해 `npm ci && npm run build`만으로 즉시 재현·배포할 수 있습니다. 빌드와 웹 요청은 GenRank API를 호출하지 않습니다.
- 새 측정 주를 갱신할 때는 로컬 `.env`에 `GENRANK_API_KEY`를 설정한 뒤 `node scripts/collect.mjs`로 `cache/`를 수집하고 `node scripts/generate.mjs`로 `data/snapshot.json` 및 `data/conflicts_측정주.json`을 재생성해 재빌드합니다. 키는 클라이언트 환경 변수, 로그, Git에 넣지 않습니다.
- `node scripts/check-build.mjs`는 빌드 후 로컬 .env와 비교해 키 유출을 검사합니다. 임시 루프백 서버로 HTML, PNG, 404 응답을 확인하고 종료합니다.

## 판정 읽기

회전 허용은 긴 변부터 정렬하며 고정은 높이, 폭, 두께 순서입니다. 규격 미확인은 통과나 실패로 집계하지 않습니다. 별도 구매 조건과 중량은 치수와 분리하며 대안은 기본 운임 선반형 가방 포함 항공사만 표시합니다. 공식 규격, 노선별 한계와 확인일은 data/airlines_specs.json에 기록했습니다.

동일 답변 및 서로 다른 모델에서 확인된 항공사 쌍은 각 집합에서 방향 없이 한 번만 셉니다. 두 집합이 겹칠 수 있으므로 합산하지 않습니다. 분모는 판정 가능한 조합이고 분자는 한쪽만 초과한 조합입니다. 해당 질문에서 미매핑된 회사는 제외됩니다.

## 경로

- / 및 /pair/[out]/[back]?bag=높이x폭x두께&mode=fixed 또는 rotate
- /airlines/[slug]는 프로젝트의 canonical_id를 사용합니다.
- /question/[slug] 및 /week/[week]는 측정 주 기록입니다.
- /battery는 제품명에 mAh가 명시된 추천 제품만 불러옵니다. 제품에 기재된 Wh를 우선하고, 없으면 셀 전압과 용량으로 추정합니다. [국토교통부 개정 안내](https://www.korea.kr/news/policyNewsView.do?newsId=148962298)와 [용량별 승인 기준](https://www.korea.kr/multi/visualNewsView.do?newsId=148953067)을 참고했습니다. 판매국과 운항사별 추가 제한을 확인하세요.
- /og는 next/og와 로컬 Pretendard 글꼴로 공유 이미지를 렌더링합니다. Pretendard는 SIL Open Font License 1.1을 따릅니다.
