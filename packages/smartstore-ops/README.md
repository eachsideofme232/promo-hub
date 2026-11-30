# @promohub/smartstore-ops

내 네이버 스마트스토어 운영용 월 손익 계산기 (도그푸딩 트랙).
배경은 [docs/smartstore-ops/strategy.md](../../docs/smartstore-ops/strategy.md)에 있다.

## 쓰는 법

```bash
npm install
npm run pnl -w @promohub/smartstore-ops -- samples/2026-12.sample.json   # 손익 표 + Max 복귀 판정
npm test -w @promohub/smartstore-ops                                     # 테스트
```

경로는 `packages/smartstore-ops` 기준이다. 두 번째 인자로 다른 설정 파일을 줄 수 있다.

## 설정 — `config/config.json`

| 키 | 뜻 |
|---|---|
| `feeRate` | 판매가 대비 네이버 수수료율 합계. **네이버 공식 안내를 직접 확인해서 넣는다.** |
| `vatRate` | 판매가 대비 부가세 부담률. 간이과세 소매업이면 0.015, 세금을 빼려면 0 |
| `targetMonthlyGapKrw` | Claude Max와 Pro의 월 차액(원). 실제 결제 금액으로 바꾼다 |

들어 있는 숫자는 전부 예시다.

## 입력 — 한 줄이 한 달의 한 상품

`month`(YYYY-MM), `sku`, `name`, `unitPrice`(판매가), `quantity`(수량), `unitCost`(원가),
`shippingPerUnit`(판매자가 내는 개당 배송비), `adSpend`(그 달 광고비), `feeRate`(선택, 줄별 수수료율).

## 계산

```
순익 = 매출 − 원가 − 수수료 − 부가세 − 배송비 − 광고비
마진율 = 순익 ÷ 매출
월 순익 ≥ targetMonthlyGapKrw → Max 복귀 가능, 아니면 Pro 유지
```

반품·취소, 고정비는 계산하지 않는다. 입력은 JSON만 받는다 (CSV는 필요해지면 추가).
