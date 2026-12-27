# 푸켓 가족여행 2027 — 사이트 설계 문서

> 목표: GitHub Pages 기반, **데이터만 수정하면 사이트가 자동 갱신**되는 데이터 기반 여행 사이트.
> 여행 전반 내용 + 동선(지도) 포함. 60대 어르신 배려(저강도·한낮 휴식).

## 1. 아키텍처

```
phuket-trip-2027/
├── index.html      # 렌더링 셸 (구조만, 데이터 없음)
├── data.js         # ★ 모든 여행 데이터 — 이 파일만 수정하면 사이트 갱신
├── app.js          # data.js를 읽어 HTML로 렌더링하는 로직
├── style.css       # 스타일
├── DESIGN.md       # 이 문서
└── README.md       # 저장소 설명
```

- **데이터/렌더링 분리**: `data.js`가 유일한 진실원천(single source of truth).
  일정·동선·맛집·투어·체크리스트를 모두 here에 두고 `app.js`가 렌더링.
- **수정 워크플로**: `data.js` 편집 → `git commit` → `git push` → GitHub Pages 자동 배포.
  코드를 만질 일이 거의 없음.

## 2. 데이터 스키마 (data.js)

```js
const TRIP = {
  meta:      { title, dates, travelers, base, updated },
  flights:   [ {label, date, flight, route, note} ],
  areas:     [ {name, desc} ],                 // 지역 가이드
  places:    [ {id, name, area, lat, lng, type, desc, tip} ],  // 지도 마커
  days:      [ {id, num, date, dow, title, theme, summary,
                route:[placeId...],            // 지도 폴리라인
                items:[{time,title,desc}],     // 타임라인
                notes:[...] } ],
  restaurants:[ {name, area, food, note, day} ],
  tours:     [ {name, when, book, price, desc} ],
  transport: [ {route, time, options} ],
  hotels:    [ {name, area, note} ],
  checklist: [ "..." ],
};
```

## 3. 동선 설계 원칙 (지역 클러스터링)

**베이스캠프: 카론/카타(남서해안)** — 한산·안전·레스토랑 밀집, 가족 최적.
파통은 유흥 중심이라 저녁 entertainment 용도로만 접근.

| 클러스터 | 장소 | 베이스(카론)에서의 거리 |
|---|---|---|
| 남부 원형 동선 | 왓찰롱·빅부다·카론뷰포인트·프롬텝 | 20~25분 이내 |
| 서부해변 | 카타·카론·파통 | 10~20분 |
| 동부 해안 | 올드타운(탈롱로드) | 40~50분 |
| 북부(해상) | 팡아만·제임스본드섬 | 투어 픽업 |

**원칙**
1. 하루는 **인접 클러스터 1곳** 중심 — 되돌아가는 이동 최소화.
2. **한낮(15~17시, 최고 34℃)은 호텔 휴식** — 어르신 컨디션 보호.
3. 관광은 **오전 + 일몰** 두 블록으로 분산.
4. 사원/빅부다 복장(어깨·무릎 가리기) 안내 포함.

## 4. 날짜별 동선 확정안

| Day | 날짜 | 테마 | 동선 |
|---|---|---|---|
| 1 | 3/10(수) | 도착 | 공항 → 카론 호텔 (심야 밴 픽업) |
| 2 | 3/11(목) | 팡아만 베이 투어(잔잔·어르신 최적) | 카론 → 차롱부두 → 팡아만 → 제임스본드섬 → 카론 |
| 3 | 3/12(금) | 남부 문화·자연 | 카론 → 왓찰롱 → 빅부다 → 카론뷰포인트 → 점심 → 휴식 → 프롬텝 일몰 → 디너 |
| 4 | 3/13(토) | 휴식·스파 | 카론 해변/수영장 → 스파 → (옵션) 파통 디너·카바레 |
| 5 | 3/14(일) | 귀국 (옵션 2개) | A: 파통 쇼핑 → 공항 / B: 올드타운 선데이마켓 → 공항 |

**Day 5 옵션 B(선데이마켓) 권장** — 3/14가 일요일이라 탈롱로드 선데이 워킹스트리트(16:00~22:00) 운영.
단, 19:00까지 시장 → 19:15 공항 출발 철칙(올드타운→공항 45~60분).

## 5. 지도(동선) 시각화

- **Leaflet.js + OpenStreetMap 타일** (무료, API 키 불필요).
- 날짜별 탭 → 해당 일정이 `route` 배열 순서대로 폴리라인 + 번호 마커.
- "전체" 탭 → 5일 동선을 서로 다른 색으로 겹쳐 표시.
- 장소 마커는 `type`별 색상(사원/해변/전망/음식/쇼핑/투어).

## 6. 배포 (GitHub Pages)

1. `gh repo create deokgoo/phuket-trip-2027 --public`
2. `git push` (main 브랜치)
3. Pages 활성화: `gh api repos/.../pages -f source[branch]=main -f source[path]=/`
4. URL: `https://deokgoo.github.io/phuket-trip-2027/`
- 공개 저장소 (민감 데이터 없음). Pages는 private 저장소에서 Pro 필요 → public 채택.

## 7. 데이터 수정 가이드 (가족용)

- 일정 변경: `days[].items` 에서 시간/항목 수정.
- 장소 추가: `places` 에 `{id, name, area, lat, lng, type}` 추가 후 `days[].route` 에 id 삽입.
- 맛집/투어: 해당 배열에 항목 추가.
- 수정 후 `git push`하면 즉시 반영.