# Internet Aesthetics Archive — 구현 계획 (확정안 v2)

- Figma: `OUhmBten9RaqlYjMp1aYum` / 페이지 `Main` · **Desktop - 1** (11:3453, 1920×1158) → **Desktop - 4** (11:3456, 1920×5776)
- 최종 조회: 2026-11-22 (get_metadata · get_design_context · download_assets · use_figma 읽기 전용)
- 상태: Desktop - 1 → 4 구현·검증 완료(§6-1), **Desktop - 7 Outro 추가 완료(§6-2, 2026-11-24)**. (최초 작성 시점: 계획 확정 단계)
- 함께 보는 파일: [`asset-manifest.tsv`](asset-manifest.tsv) — 129개 에셋의 노드 ID · 역할 · 다운로드 URL

### 핵심 원칙
1. Figma 디자인의 레이아웃·비율·배치·여백을 **바꾸지 않는다.** 애니메이션이 끝난 상태 = Figma 원본.
2. 원본 이미지·SVG만 쓴다. 확인되지 않은 에셋은 대체하지 않는다.
3. 스크롤 인터랙션은 새로운 경험을 **더하는** 것이지, 읽기를 방해하지 않는다.

---

## 1. 화면 구성 (데스크톱 전용, 1920 기준 비율 스케일)

| 항목 | 결정 |
|---|---|
| 대상 | 데스크톱 브라우저. 모바일 반응형은 구현하지 않음 |
| 기준 | 1920px 아트보드, 전체 높이 1158 + 5776 = **6934 디자인px** |
| 스케일 | `--u = 화면 폭(clientWidth) / 1920` (js/scale.js, CSS 기본값 `calc(100vw / 1920)`) → 디자인 1px = `1 * var(--u)`. 모든 위치·크기·폰트·그림자·라인높이를 `calc(N * var(--u))`로 표기 |
| 1920px 미만 | 전체가 같은 비율로 축소 (예: MacBook Pro 14 기본 1512px → ×0.7875) |
| 1920px 초과 | **상한 없음 — 전체가 같은 비율로 확대** (예: iMac 27 2560px → ×1.333, 4K 3840px → ×2). 페이지 높이 = 6934 × 폭/1920. (2026-11-22 변경: 이전에는 1920px 고정 + 가운데 정렬이라 넓은 화면에서 양옆 흰 여백이 생겼음) |
| 프레임 연결 | Desktop - 1 바로 아래에 Desktop - 4를 간격 없이 이어 붙임 (캔버스상 193px 간격은 작업용 여백으로 보고 제외) |
| 스크롤바 | 세로 스크롤만. `overflow-x: hidden`으로 가로 넘침 방지 |

### 찌그러짐·겹침 방지 규칙
- 이미지 (래스터 39개 전부 imageTransform 확인, 2026-11-22):
  - **변환값이 있는 CROP 3개** → Figma 행렬로 계산한 위치·배율 그대로 적용
    - timeline 띠 11:3457: w 1919.39% · left −909.79% · h 100%
    - Y2K 크롬 프레임 11:3626: w 120.57% · left −10.14% · h 118.67% · top −9.21%
    - img9 11:3938: w 104.05% · left −1.21% · h 106.67% · top −1.98%
  - **변환 없는 CROP 36개** (Hero 하늘 포함) → Figma는 이미지를 박스에 그대로 맞춰 늘림 → `object-fit: fill` (cover로 하면 원본과 달라짐). 이 중 원본 비율과 박스 비율이 1% 넘게 다른 10개는 Figma에서도 늘어난 상태이며 그대로 재현: Vaporwave R8o3uW +5.9%, Grunge 사진 2장 −4.4/−4.2%, Webcore bHDxZF −4.3% · Sk8mO6 −4.2% · 83woL6 −3.1% · qc0Jyj −2.7%, Frutiger J3Digw −3.3% · Q6UFuT +2.9%, Grunge4 태그 −1.2%
  - **FILL 1개** (Frutiger 타이틀 11:4134) → `object-fit: cover` (비율 동일)
  - 그림자는 `filter: drop-shadow()` (투명 PNG 가장자리를 따라감, Figma와 동일)
- SVG: 내보낸 파일의 `width`/`height` 비율을 유지하고, 디자인 박스 기준으로 크기만 맞춤 (100%×100% 강제 늘리기 금지). 그림자·블러 때문에 박스보다 큰 SVG(예: 빛 번짐 원 −15.41%, 태그 −1.7%~−11.98%)는 Figma 출력의 음수 inset을 그대로 적용.
- 텍스트: Figma의 줄바꿈 위치를 그대로 하드코딩하고 `white-space: nowrap`. 폭이 줄어도 다시 흘러넘치지 않으므로 겹침이 생기지 않음.
- 레이어 순서는 Figma 순서를 그대로 따른다 (예: 태그가 카드 위에 겹치는 부분은 원본 그대로).

### 섹션 DOM 구조 (시맨틱 + 스크롤 트리거 단위)
```
<main class="stage">                       ← 폭 1920u, 가운데 정렬
  <section id="hero">                      ← 1158u, 고정(pin) 전환 구간
  <section id="timeline">                  ← 5776u, 하늘 띠(absolute)와 연도 5개가 이 안에 있음
    <div class="era" data-era="1995">      ← 시대별 래퍼(absolute top/height). 안쪽 요소는 Figma 좌표로 absolute
    ... 2000 / 2005 / 2010 / 2020
```

| 시대 | 래퍼 y 범위 (Desktop - 4 기준) | 연도 노드 | 좌측 역사 항목 | 우측 클러스터 |
|---|---|---|---|---|
| 1995 Grunge Web | 0 – 1150 | 11:3981 (y 434) | img1, img2 | Grunge1–5, G-Vector |
| 2000 Y2K Futurism | 1150 – 2200 | 11:3982 (y 1585) | img3, img4 | Y2K1–5, Y-Vector |
| 2005 Frutiger Aero | 2200 – 3450 | 11:3983 (y 2770) | img5, img6 | Frutiger1–5, F-Vector |
| 2010 Vaporwave | 3450 – 4460 | 11:3984 (y 3969) | img7 | Vaporwave1–5, V-Vector |
| 2020 Webcore | 4460 – 5776 | 11:3985 (y 5127) | img8, img9 | Webcore1–5, W-Vector |

---

## 2. 전체 에셋 목록 (빠짐없이 조회 완료)

### 2-1. 조회 방법과 결과
- 두 프레임의 최상위 자식 **60개 노드 전부**에 `get_design_context`를 호출해 에셋 URL을 받음.
- `use_figma`로 IMAGE fill 전수 조사 → **고유 래스터 이미지 39개** (원본 픽셀 크기 포함). 매니페스트의 래스터 수와 정확히 일치.
- 매니페스트의 **129개 URL 전부 HTTP 200** 확인 (2026-11-22).
- ⚠️ URL은 발급 후 **7일 뒤 만료** (약 2026-11-29). 그 뒤에 다운로드하면 같은 노드를 다시 조회해 새 URL을 받는다.

| 구분 | 개수 | 내용 |
|---|---|---|
| 래스터 (PNG 37 + JPEG 2) | 39 | 사진, 종이/크롬 텍스처, 타이틀 이미지 2개(Y2K Futurism, Frutiger Aero) |
| SVG | 90 | 라벨 바, 카드 프레임, 레이더 링·폴리곤, 태그 배경, 하이라이트 바, 빛 번짐 원, Vaporwave 타이틀(아웃라인) |
| **합계** | **129** | 전부 다운로드 가능 |

### 2-2. 섹션별 에셋 수 (상세 URL은 매니페스트)
| 섹션 | 래스터 | SVG | 비고 |
|---|---|---|---|
| Hero / 타임라인 띠 | 1 | 0 | Sky 이미지 1장을 두 곳에서 공유 (원본 1172×2762) |
| 역사 칼럼 (img1–9) | 9 | 9 | 사진 9 + 라벨 바 9 |
| 1995 Grunge | 9 | 9 | 카드 배경·사진 4·종이 태그 3·레이더 종이 / 찢어진 프레임·하이라이트 2·링 4·폴리곤·빛 번짐 |
| 2000 Y2K | 9 | 10 | 크롬 프레임 3·타이틀 이미지·사진 4·레이더 배경 / 하이라이트 3·링 4·폴리곤·태그 3(그라데이션)·빛 번짐 → 일부는 같은 파일 |
| 2005 Frutiger | 4 | 22 | 사진 3 + 타이틀 이미지 / 창 프레임·버튼·링·폴리곤·알약 태그·광택 등 |
| 2010 Vaporwave | 3 | 22 | 사진 3 / 패널 레이어·그리드+마스크·타이틀 2레이어·링·폴리곤·태그 |
| 2020 Webcore | 4 | 15 | 사진 4 / 윈도우 프레임·하이라이트 3·링·폴리곤·태그 창 3·빛 번짐 |

### 2-3. 원본 해상도 메모 (Figma 원본 픽셀 / 화면 표시 크기)
- 대부분 2배 이상이라 1920에서도 선명함 (예: img1 2748×1322 → 515×248).
- **해상도가 낮은 것** (그대로 사용, 대체하지 않음):
  - Sky 1172×2762 → Hero 1920×4526으로 약 1.64배 확대 (Figma 원본과 같은 상태)
  - img4 498×333 → 384×255 (약 1.3배)
  - Frutiger 사진 6ayCiQ 299×212 → 311×219 (1배 미만)
  - Y2K 크롬 프레임(11:3626) 428×464 → 659×725 (확대)

### 2-4. 생성 코드에서 빠지는 속성 → use_figma로 직접 확인함 (구현 때 반드시 적용)
| 대상 | 값 |
|---|---|
| 메인 타이틀 · 연도 5개 | fill `#FFFFFF`, stroke `#000000` **2px OUTSIDE** / 연도는 **rotation −90°** |
| 그룹 그림자 18개 | Grunge1 `5.96 5.96 11.91 rgba(0,0,0,.2)` · Grunge1 프레임 `0 0 4.9 rgba(0,0,0,.45)` · Frutiger 창 2개 `2.63–2.88 / 5.27–5.75 rgba(0,102,153,.45)` · Frutiger 태그 3개 `2.22 2.22 4.43 rgba(0,0,0,.3)` · Vaporwave 타이틀 `3.41 3.41 6.83 rgba(0,0,0,.25)` · 카드 안 사진 그룹 10개 `≈1.9–3.4 / 4.6–6.9 rgba(0,0,0,.45–.61)` (전체 목록은 §7 부록) |
| 역사 사진 img2–img9 | `box-shadow: 3.282 3.282 6.564 rgba(0,0,0,.45)` (img9는 2.326/4.651). img1은 그림자 없음 |
| 빛 번짐 원 | LAYER_BLUR 65 → SVG 안에 `feGaussianBlur stdDeviation 32.58` 포함, opacity .71 |

> Figma 블러 반경은 SVG 안의 `stdDeviation` 값을 그대로 쓰고, CSS `box-shadow` blur 값은 Figma radius 그대로 쓴다.

---

## 3. 바로 받을 수 있는 에셋 vs 별도 내보내기가 필요한 에셋

### ✅ 바로 다운로드 (129개) — 매니페스트 전체
구현 1단계에서 `assets/img/`, `assets/svg/`에 노드 이름 기준 파일명으로 저장한다 (예: `grunge-card-photo-1.png`, `radar-y2k-polygon.svg`).

### 🟡 별도 내보내기가 필요한 것 (1개)
| 대상 | 이유 | 방법 |
|---|---|---|
| **"Grunge Web" 타이틀** (11:3469) | Cracked Bold 웹 배포 라이선스 미확정 (§4) | Figma SVG 내보내기 (텍스트가 아웃라인 path로 변환됨). `download_assets`로 내보내기는 확인했지만, 결과물에 부모 프레임 배경(`#F5F5F5` rect, 흰색 1920×5776 rect)과 Grunge1 그룹 그림자 필터가 같이 들어감 → **글자 path만 남기고 배경 레이어를 지운 버전**을 쓰거나, Figma에서 해당 텍스트 레이어만 선택해 SVG로 직접 내보내기 |

### ⛔ 쓰지 않는 것
- Figma 스크린샷은 비교용으로만 쓰고, 화면 에셋으로는 쓰지 않음.
- 확인되지 않은 대체 이미지·아이콘 폰트·플레이스홀더는 사용하지 않음.

---

## 4. 폰트 확보 & 라이선스

| 폰트 | 사용처 | 라이선스 (확인 결과) | 확보 방법 | 결론 |
|---|---|---|---|---|
| **Anton** Regular | 메인 타이틀 185.61px / 연도 170px (lh 200px) | SIL OFL 1.1 (Google Fonts) | Google Fonts `<link>` | ✅ 웹폰트 |
| **Pretendard Variable** SemiBold · Bold | 모든 본문·라벨·설명·태그·레이더 라벨 | SIL OFL 1.1 | jsDelivr `orioncactus/pretendard` (variable dynamic-subset, 버전 고정) | ✅ 웹폰트 |
| **NeoDunggeunmo Pro** Regular | "Webcore" 타이틀 134.04px `#040695` + text-shadow 3.71/3.71/1.48 rgba(0,0,0,.25) | **SIL OFL 1.1** — 공식 저장소 `neodgm/neodgm-pro-webfont`의 LICENSE.txt 직접 확인 (© 2022 Eunbin Jeong, Reserved Font Name "NeoDunggeunmo Pro") | 공식 웹폰트 킷 v1.020: `cdn.jsdelivr.net/gh/neodgm/neodgm-pro-webfont@1.020/neodgm_pro/style.css` (woff2/woff/ttf 제공). 안정성을 위해 woff2를 로컬로 받아 쓰는 것도 OFL상 허용 | ✅ **웹폰트로 사용** |
| **Cracked Bold** Regular | "Grunge Web" 타이틀 128.69px `#261506` | ⚠️ **불명확**. DaFont에는 "Cracked Bold by rq std"가 "100% Free"로 올라와 있지만, 작가 노트는 "for license"라며 Creative Fabrica(riki-studio)로 안내함. 같은 이름의 다른 유료 폰트(Creative Market, Limited.studio)도 있어 Figma 파일에서 쓴 것이 어느 쪽인지 확정할 수 없음. 글리프도 59자뿐 | — | ⛔ **웹폰트 사용 안 함 → 장식 타이틀만 SVG** (§3). 라이선스를 보유하고 있다면 알려 주면 웹폰트로 교체 |

### 적용 규칙
- 실제 텍스트로 구현: 모든 본문, 설명, 라벨, 태그, 레이더 라벨, 연도, 메인 타이틀, "Webcore".
- 이미지/SVG로 구현 (Figma 원본이 이미 그렇거나 위 결론): "Grunge Web"(SVG 내보내기), "Y2K Futurism"(PNG), "Frutiger Aero"(PNG), "Vaporwave"(아웃라인 SVG 2레이어).
- 외곽선 텍스트: `-webkit-text-stroke: calc(4 * var(--u)) #000; paint-order: stroke fill;` → 가운데 4px 중 바깥 2px만 보이게 해서 Figma OUTSIDE 2px를 재현.
- 폰트 로딩: `font-display: block`(타이틀류)·`swap`(본문). `document.fonts.ready` 후에 `ScrollTrigger.refresh()`.

---

## 5. 스크롤 인터랙션 상세 설계 (GSAP 3 + ScrollTrigger)

### 5-0. 공통 설정
- GSAP·ScrollTrigger: cdnjs, **버전 고정** (3.12.x).
- 모든 트윈은 `transform`과 `opacity`만 사용 (레이아웃이나 블러 값은 애니메이션하지 않음).
- 역방향: 등장 애니메이션은 `toggleActions: "play none none reverse"`, 스크롤에 연동되는 연출은 `scrub` → 위로 스크롤하면 자연스럽게 되감김.
- `gsap.matchMedia()`로 `prefers-reduced-motion: reduce`이면 모든 요소를 최종 상태로 두고 트리거를 만들지 않음.
- 트리거 위치(start/end)는 **뷰포트 비율**로 지정하므로 화면 크기가 달라져도 같은 타이밍으로 느껴짐. 리사이즈 시 `ScrollTrigger.refresh()` (디바운스 200ms).
- 개발 중에는 `markers: true`로 시작·종료 지점을 보며 미세 조정, 배포 전 제거.

### ① Hero → Timeline 전환 (pin + scrub)
**아이디어**: Hero 하늘(Sky)과 타임라인 띠는 같은 이미지다. Hero를 잠시 고정한 채 하늘을 x 695–795 세로 기둥으로 좁히면, 기둥 아래쪽이 Desktop - 4의 타임라인 띠 윗부분과 맞닿아 하나의 하늘로 이어진다.

| 항목 | 값 |
|---|---|
| 트리거 | `#hero`, `start: "top top"`, `end: "+=100%"` (뷰포트 1장 분량), `pin: true`, `scrub: 0.6` |
| 하늘 좁히기 (진행률 0.15 → 0.9) | `clip-path: inset(0 0 0 0)` → `inset(0 calc(1125*u) 0 calc(695*u))` (오른쪽 1125 = 1920−795). 끝에서 기둥이 타임라인 띠와 정확히 같은 x·폭이 됨 |
| 이미지 정렬 (같은 구간) | 하늘 이미지를 `translateX(-215u)`만큼 이동 → 기둥에 보이는 부분이 타임라인 띠와 같은 이미지 열(x 910–1010)이 됨. 구름의 결이 그대로 이어짐 |
| 타이틀 (0 → 0.4) | `y: 0 → -120u`, `opacity: 1 → 0`. 외곽선 굵기는 그대로 |
| 끊김 방지 | 하늘 요소는 사라지지 않고 clip만 바뀜. 진행률 1에서 기둥 아래 끝(Hero 하단)이 Desktop - 4 띠 윗부분(y 0)과 맞닿음 → pin이 풀리면 기둥과 띠가 함께 위로 흘러가며 하나의 세로 하늘처럼 보임 |
| 역방향 | scrub이라 위로 올리면 기둥이 다시 화면 전체 하늘로 펼쳐지고 타이틀이 돌아옴 |
| 최종 상태 | 진행률 0 = Figma Desktop - 1 원본 그대로 |

> 참고: Figma에서도 Hero 하늘(4526 높이 기준)과 띠(5776 높이 기준)는 이미지 확대 비율이 달라 경계에서 구름 모양이 정확히 이어지지는 않는다. 전환으로 이 경계를 "기둥 → 띠"로 자연스럽게 연결하되, 원본 이미지 크롭은 바꾸지 않는다.

### ② 연도 숫자 강조 (scroll position → active state)
| 항목 | 값 |
|---|---|
| 트리거 | 시대 래퍼 5개 각각 `start: "top 55%"`, `end: "bottom 55%"`, `onToggle` |
| 활성 연도 | `opacity: 1`, `scale: 1` (원본 외곽선·흰 채움 그대로) |
| 비활성 연도 | `opacity: 0.22`, `scale: 0.96` (−90° 회전 기준 `transform-origin: center`) |
| 전환 | `gsap.to(..., { duration: 0.5, ease: "power2.out", overwrite: "auto" })` → 시대가 바뀔 때 이전 연도는 흐려지고 다음 연도가 선명해짐 (교차 페이드) |
| 첫 상태 | Hero 구간에서는 5개 모두 비활성. 1995 래퍼가 55% 선을 넘을 때 처음으로 활성화 |
| 역방향 | `onToggle`이 위·아래 양방향으로 호출되므로 위로 스크롤해도 맞는 연도가 강조됨 |
| 고정 여부 | 연도는 Figma 위치에 그대로 두고 고정(sticky)하지 않음 → 레이아웃 변경 없음 |

### ③ 레이더 차트 (카드 등장과 연결)
- 각 레이더의 값 다각형은 **별도 SVG 1개**(Grunge 11:3551, Y2K 11:3623, Frutiger 11:4056, Vaporwave 11:3717, Webcore 11:3866) → 원본 SVG 그대로 쓰고 `scale`만 애니메이션해서 데이터 형태를 유지.
- 확장 기준점 = 오각형 중심. 바깥 링(241×229.2, 정오각형)의 외접원 반지름 R = 229.2 / 1.809 ≈ 126.7 → 중심 = (링 x + 120.5, 링 y + 126.7). 폴리곤 박스 기준 `transform-origin`:

| 차트 | 폴리곤 박스 (x, y, w, h — Desktop - 4 기준) | transform-origin (px, 폴리곤 박스 기준) |
|---|---|---|
| Grunge | 1591.0, 189.1, 187.4 × 205.8 | 66.9u 126.7u |
| Y2K | 936.0, 1306.8, 187.5 × 183.7 | 120.5u 126.7u |
| Frutiger | 1557.8, 2451.5, 132.4 × 229.2 | 92.9u 126.7u |
| Vaporwave | 953.1, 3602.6, 186.0 × 200.3 | 93.0u 97.8u |
| Webcore | 1610.0, 4775.2, 159.2 × 200.3 | 38.7u 97.7u |

- 순서 (시대 타임라인 안에서): 패널 등장 → 링 4개 `opacity 0→1` stagger 0.06s → 축 라벨 5개 fade → **폴리곤 `scale 0→1`, `opacity 0→1`, 0.9s, `power3.out`** (끝에서 튀는 `back` 이징은 데이터 값을 넘어가 보이므로 쓰지 않음).

### ④ 미학 카드 · 역사 이미지 · 설명 · 태그 순차 등장
**시대별 마스터 타임라인 1개** (`gsap.timeline({ scrollTrigger: { trigger: era, start: "top 70%", toggleActions: "play none none reverse" } })`)

| 시점(s) | 요소 | from → to | 시간/이징 |
|---|---|---|---|
| 0.00 | 메인 카드 (Grunge1/Y2K1/Frutiger1/Vaporwave1/Webcore1) | `y: 60u, scale: 0.96, opacity: 0` → 원본 | 0.9s `power3.out` |
| 0.25 | 카드 타이틀 (SVG/PNG/텍스트) | `y: 20u, opacity: 0` | 0.6s `power2.out` |
| 0.35 | 카드 안 사진 3–4장 | `y: 24u, scale: 0.97, opacity: 0`, stagger 0.08 | 0.6s `power2.out` |
| 0.45 | 카드 설명 4–6줄 + 하이라이트 바 | 줄 단위 `y: 10u, opacity: 0`, stagger 0.05 / 하이라이트 바 `scaleX 0→1` (`transform-origin: left`) | 0.4s |
| 0.20 | 레이더 패널 | `x: 40u, opacity: 0` | 0.7s `power3.out` |
| 0.45 | 레이더 링·라벨·폴리곤 | ③ 참고 | |
| 0.60 | 키워드 태그 3개 | `y: -14u, scale: 0.85, opacity: 0`, stagger 0.1 | 0.5s `back.out(1.6)` (태그는 데이터가 아니라 탄성 허용) |

**역사 칼럼 (시대 타임라인과 별개, 항목마다 트리거)** — `ScrollTrigger.batch(".history-item", { start: "top 80%" })`

| 시점(s) | 요소 | from → to |
|---|---|---|
| 0.00 | 사진 | `y: 40u, scale: 0.97, opacity: 0` → 0.7s `power3.out` |
| 0.25 | 라벨 바 (`#4F60AA` SVG) | `clip-path: inset(0 100% 0 0)` → `inset(0 0 0 0)` 0.5s `power2.inOut` |
| 0.40 | 라벨 텍스트 | `opacity 0→1` 0.3s |
| 0.45 | 본문 줄 | `y: 16u, opacity: 0`, stagger 0.06 |

- 읽기 보장: 모든 등장은 요소가 화면 하단 20–30% 지점에 있을 때 시작해 1.5초 안에 끝남 → 화면 중앙에 오기 전에 원본 상태로 완성.

### ⑤ 빛 번짐 원 (카드보다 늦게, 은은하게)
| 항목 | 값 |
|---|---|
| 대상 | G/Y/F/V/W-Vector (426×426, SVG 자체 opacity .71 + blur 유지) |
| 트리거 | 해당 시대 래퍼, `start: "top bottom"`, `end: "bottom top"`, **`scrub: 1.2`** (지연 → 카드보다 늦게 따라옴) |
| 이동 | `y: +70u → -70u` (카드는 스크롤과 1:1, 원은 패럴랙스로 느리게) |
| 투명도 | 래퍼 진입 0–30%: `opacity 0.4 → 1`, 70–100%: `1 → 0.4` (원본 색상 유지, 배율만 조정) |
| 성능 | `will-change: transform, opacity`. 블러는 SVG 안에 이미 렌더링되므로 CSS `filter` 애니메이션 없음 |

### 5-6. 전체 흐름 & 성능 점검
```
[Hero pin 100vh] 타이틀 상승·페이드 → 하늘이 기둥으로 좁아짐
      ↓ pin 해제, 기둥 = 타임라인 띠
[1995] 연도 활성 → 빛 번짐(지연 패럴랙스) → 메인 카드 → 레이더 → 태그 / 좌측 역사 항목 개별 등장
[2000] 연도 교차 전환 → … (같은 패턴, 시대별 에셋만 다름)
[2005] → [2010] → [2020]
```
- 스크롤 트리거 개수: Hero 1 + 시대 마스터 5 + 연도 5 + 빛 번짐 5 + 역사 항목 9(batch로 묶어서 생성) = **25개**. 카드 안 사진·태그·레이더는 시대 마스터 타임라인 하나에 묶어서 요소별 트리거를 따로 만들지 않음 → 중복 계산 없음.
- 이미지: `loading="lazy"` + `decoding="async"` (Hero 하늘은 eager + `fetchpriority="high"`). 모든 이미지 로드 후 `ScrollTrigger.refresh()`.
- 중복 방지: 트윈에 `overwrite: "auto"`, 타임라인은 시대당 1개만 생성.

---

## 6. 구현 순서 (승인 후 진행)
1. **에셋 다운로드**: 매니페스트 129개 → `assets/` (URL 만료 시 같은 노드 재조회) + "Grunge Web" SVG 내보내기·배경 레이어 제거 + NeoDunggeunmo Pro woff2
2. **골격**: `index.html` · `css/base.css`(스케일 변수, 폰트) · `css/sections.css` · `js/main.js` (빌드 도구 없음, GSAP CDN)
3. **정적 마크업**: Hero → 1995 → 2000 → 2005 → 2010 → 2020 순서로 Figma 좌표 그대로 배치. 애니메이션 없이 먼저 완성
4. **정적 검증**: 1920px에서 Figma 스크린샷과 겹쳐 비교 → 1440 / 1280 / 2560에서 비율·겹침 확인
5. **인터랙션**: ① → ② → ④ → ③ → ⑤ 순서로 추가하며 `markers`로 타이밍 조정
6. **최종 점검**: 역방향 스크롤, reduced-motion, 성능(Performance 패널에서 프레임 드롭 확인)

## 6-1. 진행 현황 (2026-11-22)
- ✅ 에셋 다운로드 130개 (매니페스트 129 + Grunge 타이틀 내보내기 1) — 매니페스트와 대조: 누락 0 · 빈 파일 0 · 형식 오류 0 · HTML 미사용 0
- ✅ 폰트 로컬 저장: `assets/fonts/` Anton(latin) · Pretendard Variable · NeoDunggeunmo Pro + 각 OFL 라이선스 파일
- ✅ 정적 화면: `index.html` + `css/base.css` + `js/scale.js`. 마크업은 `tools/build_static.py`가 `tools/figma-layout.json`(use_figma로 읽은 좌표·텍스트·효과)으로 생성
- ✅ 1920 정적 검증 (헤드리스 Chrome 전체 캡처 vs Figma 내보내기)
  - Hero: 평균 오차 1.5/255, 타이틀 위치 차이 1px(세로)
  - Desktop - 4 최상위 노드 60개: 평균 오차 ≤ 12/255, 최적 정렬 차이 ±1px 이내
  - 1:1 정밀 비교 (Grunge1 · Y2K1 · Webcore1 · img1 캡션): 위치 차이 0px, 평균 오차 6.6–9.0/255 (글자 안티앨리어싱 차이)
  - 텍스트 폭: 모든 텍스트가 Figma 박스 폭의 98.7–100% (Figma 박스는 정수로 올림)
- ✅ 스케일 검증 (iframe 1280 / 1440 / 1920 / 2560): 노드 298개 위치·크기 오차 최대 0.013px, 폰트 크기 오차 0, 외곽선·그림자 동일 비율, 가로 넘침 0, 2560에서 가운데 정렬(좌측 320px)
- ✅ 폰트 수정 (Safari file:// 대응): Safari는 로컬 파일로 연 페이지에서 `@font-face url()` 요청(CORS)을 막아 시스템 폰트로 대체됨 → `tools/embed_fonts.py`가 woff2 3개를 원본 그대로 data URI로 내장한 `css/fonts.css` 생성 (2.8MB). file://·http 모두 동작
- ✅ 폰트 적용 확인 도구: `index.html?fontcheck` → 폰트별 로드 상태 + 요소별 적용 여부(계산된 font-family · FontFace.status · 글리프 커버리지 · 줄 폭) 오버레이. `document.fonts.check()`는 @font-face가 아예 없어도 true를 반환하므로 단독으로는 쓰지 않음. 결과: file:// 1920/1280 모두 89/89 적용, 폰트 제거 대조 실험 0/89
- ✅ 폰트 적용 후 재검증: 텍스트 89개 줄 수 불일치 0, 모든 줄이 Figma 박스보다 0.05~1.55px 좁음(넘침 0). 글자 잉크 위치 보정(`INK_NUDGE`): Anton 타이틀 +1px 아래, 연도 (−1, −0.5)px → 메인 타이틀·Webcore 타이틀·카드 4개 1:1 비교 위치 차이 0px
- ✅ 넓은 화면 확대 (1920px 상한 제거): 1280/1512/1920/2560/3840에서 화면 폭을 꽉 채움(좌측 여백 0, 가로 넘침 0), 페이지 높이 = 6934×폭/1920 일치, 노드 298개 비율 오차 ≤ 0.016px. Figma 대비 오차 1920 → 2560: Hero 0.73 → 1.81, Timeline 3.66 → 3.83 (/255). Hero 하늘 원본이 1172px 폭이라 2560 이상에서는 1920보다 더 부드럽게(흐리게) 보임 — 원본 이미지 한계
- ✅ 스크롤 인터랙션 구현 (`js/interactions.js`, GSAP 3.12.5 + ScrollTrigger 로컬 `js/vendor/`, 트리거 25개)
  - ① Hero: pin(뷰포트 0.9배) + scrub 0.6. 타이틀 상승·페이드 → 하늘 `clip-path`로 x 695–795 기둥 → 이미지 x −214.79u · scaleY 5776/4526로 띠와 같은 열·비율. 하늘 이미지에 띠 첫 행과 이어지는 행이 없어(최소 차이 52/255) 끝 구간(0.65→0.9)에 같은 이미지를 띠 0행 기준 상하 대칭시킨 레이어(`.sky-bridge`, JS 생성)를 페이드 인 → 이음새 없음. 맨 위로 돌아오면 투명도 0
  - ② 연도: 시대 구간 마커 5개(JS 생성, 보이지 않음) · 뷰포트 55% 기준 onToggle → 현재 1.0 / 나머지 opacity .25 + brightness .75 (0.5s)
  - ③④⑤ 시대별 타임라인 1개(트리거: 레이더 패널 top 85%, `play none none reverse`): 카드 → 타이틀 → 사진 → 하이라이트·설명 → 레이더(패널 → 링 → 라벨 → 다각형 scale 0→1, 오각형 중심 기준) → 태그 → 빛 번짐 원 페이드. 빛 번짐 원은 별도 scrub 1.2 패럴랙스 ±40u (구간 중앙에서 Figma 위치)
  - 역사 칼럼 9개: 사진 → 라벨 바 clip 와이프 → 라벨 → 본문
  - 모든 등장 트윈은 `fromTo` + 명시적 최종값(opacity 1, x/y 0, scale 1) — `invalidateOnRefresh` 시 `from()`이 숨김 상태를 도착값으로 기록하는 문제를 방지
  - `prefers-reduced-motion: reduce` → 아무 트리거도 만들지 않음 (정적 Figma 화면)
- ✅ 인터랙션 테스트: 정방향·역방향 모두 — Hero(0/30/60/100%/이후, 되돌림), 연도 5구간 ↓↑, 시대 5개 카드 클러스터(진입 후 27–28/28–29 요소가 Figma 원래 상태, 나머지 1개는 패럴랙스 중인 빛 번짐 원), 역사 9항목 3/3. 1920 · 2560 · 1512(창 크기 변경 후 재계산) 확인, 콘솔 오류 0
- 참고: Hero 고정으로 스크롤 길이가 뷰포트 높이 0.9배만큼 늘어남(콘텐츠 레이아웃·비율은 그대로)
- ✅ 그림자 안정화 (2026-11-22): `filter: drop-shadow`가 애니메이션 대상 요소·`overflow: hidden`과 같은 요소에 있어 Safari(WebKit)에서 크롭 이미지(img9, Y2K 크롬 프레임) 그림자가 잘리고, 애니메이션 중 레이어 전환 때 그림자가 깜빡임 → 노드 요소(위치·애니메이션) / `.fx`(그림자) / `.clip`(크롭) 3단으로 분리. 노드 요소의 filter 0개, `.fx` 37개, `.clip` 3개. Chrome 1920 정적 캡처 변경 전후 픽셀 차이 0. img1은 Figma에 그림자 없음(정상)
- ✅ (2026-11-24) Figma 수정분 반영 — use_figma로 두 프레임 다시 읽어 기존 레이아웃과 비교
  - 히어로: Sky 불투명도 0.8, 타이틀 y 379→307 + 효과(Inner shadow 0 0 10.2 #8CB5DF, Drop shadow 0 4 4.2 30%)
  - 새 요소: SCROLL 텍스트(39:239, Anton 46.11, 자간 16%, 그림자 0 0 9.22 27%), 안내선(39:210 → assets/svg/hero_39-210.svg)
  - 타임라인 띠: 11:3457 → 39:240, x 695·폭 100 → x 699·폭 76, 불투명도 0.8, 글로우(0 0 70.7 rgba(161,193,227,.67))
  - 연도: 170 → 115px, 위치 변경, Inner shadow 추가 / img1: 드롭섀도 3.28·3.28·6.56 45%(img2~8과 동일)
  - Inner shadow는 CSS로 직접 표현이 안 돼, 획 없는 복사본(::after) + SVG 필터 #ishadow로 구현(blur는 scale.js가 --u에 맞춤)
- ✅ (2026-11-24) 인터랙션 개편
  - 모든 등장 효과를 "요소별 스크럽"으로 통일: 각 요소의 top이 화면 92% → 68% 구간을 지나는 동안 진행(clamp)
    → 아래로 내릴 땐 항상 Y가 위인 요소부터, 위로 올리면 같은 프레임을 그대로 거꾸로 재생
  - 히어로: 타이틀 둥둥(yPercent ±1.1%, 회전 ±0.35°, Figma 위치 중심), SCROLL 안내선 그려졌다 아래로 빠지는 반복, SCROLL 글자 살짝 상하
    (반복 모션은 히어로 전환이 끝나면 일시정지), 띠 매핑(x 7.56 · scaleX 0.75976) 재계산 + 컬럼 글로우 페이드인
  - 검증(Chrome 1920·2560): 끝까지 스크롤 시 168개 대상 모두 Figma 상태, 같은 위치에서 내려올 때/올라갈 때 상태 차이 0, Y 순서 역전 0, 콘솔 오류 0, reduced-motion 시 효과 없음
- ✅ (2026-11-24) 그림자 블러 보정: CSS `filter: drop-shadow()`의 블러 값은 표준편차 σ 자체(box-/text-shadow는 2σ).
  Figma 반경 r = 2σ → drop-shadow 블러를 r/2로 수정(모든 사진·카드·태그·타임라인 띠). 띠 글로우가 2배 넓게 보이던 문제 해결,
  띠 단면 밝기 Figma와 1~2/255 차이. (text-shadow, box-shadow, layer blur `blur(r/2)`는 원래 맞음)
- ✅ (2026-11-24) 첫 화면 맞춤: 1920×1158 히어로가 대부분의 창보다 세로로 길어 SCROLL이 화면 밖에 있던 문제 →
  히어로 높이 = 창 높이(디자인 px 820~1158, `--hero-h`), 타이틀·안내선·글자 크기는 그대로, 타이틀 위 여백 : 타이틀–안내선 간격 = 307 : 95 비율 유지,
  안내선·SCROLL은 아래에서의 거리 유지. 창이 1158 이상이면 Figma 프레임 그대로. 전환(브리지·컬럼 글로우)도 히어로 높이를 따라감.
  확인: 1512×860(MacBook 14) / 2560×1300(iMac 27) 첫 화면에 SCROLL 표시, 히어로 바닥 = 띠 시작, 모든 요소 Figma 상태로 끝, 되감기 차이 0
- ✅ (2026-11-24) Safari 타임라인 띠가 다시 넓어지던 문제: WebKit은 filter(.fx) 안쪽 자식의 overflow:hidden을 무시해
  크롭 이미지가 그림자 범위(±3σ)까지 그대로 보였음(Quick Look/WebKit으로 재현). CROP 3개(띠, Y2K 프레임, img9)를
  `<img>`+`.clip` 대신 `.bgcrop` 배경 이미지로 변경(background-size 1/a·1/d, position tx/(1−a)·ty/(1−d)) → 잘라내기 자체가 필요 없음.
  Chrome·WebKit 모두 띠 폭 76 + 글로우 확인, 전환 끝 히어로 바닥 = 띠 시작, 모든 요소 Figma 상태로 끝
- ⏭ 다음: 실제 기기(MacBook·iMac Safari)에서 체감 속도·타이밍, Inner shadow(SVG 필터) 표시 확인

## 6-2. Desktop - 7 → Outro 섹션 (2026-11-24, 새 노트북에서 이어서 작업)

Figma **Desktop - 7** (53:2, 1920×1158)을 타임라인 다음 `#outro` 섹션으로 추가. 히어로 전환(넓은 하늘 → 띠)을 거꾸로 재생하는 구성.

### 작업 전 정리
- iCloud 미다운로드(dataless) 파일 8개 → 전부 로컬로 받음 (폰트 원본 · `embed_fonts.py` · `font-check.js`)
- Git 저장소 생성 + 기준 커밋 `17edf44` / 태그 **`baseline-d1-d4`** (Desktop-1 → 4 원본 상태. 되돌리기: `git checkout baseline-d1-d4 -- <파일>`)
- `.claude/launch.json`: 이전 Mac의 임시 폴더 경로 → 이 노트북의 세션 임시 폴더(`scratchpad/site`, 프로젝트 사본)를 서빙.
  macOS 보호 폴더(Desktop)에서는 미리보기 서버(python)가 파일을 읽지 못해(`Operation not permitted`) 사본을 rsync해서 씀 — 이전 Mac과 같은 방식.
  세션이 바뀌면 경로를 다시 맞춰야 함. 사이트 자체는 `index.html`을 직접 열어도 동작(file://)
- Figma Desktop - 1 / 4 재확인: 최상위 노드 58개가 `figma-layout.json`과 일치 (연도·안내선 좌표 차이는 회전 노드 표기 차이)

### 에셋 (매니페스트 `outro` 행 39개 추가, 기존 행은 그대로)
- 모든 래스터를 Figma `imageHash`(= 파일 SHA-1)로 검증
- **재사용 22개**: Sky = `hero_11-3454.png`(같은 파일), 이미지 띠 37장 중 21장이 기존 카드·사진 파일과 바이트 단위로 동일 → 새로 저장하지 않고 기존 파일 참조
- **새 파일 19개**: 띠 사진 16장 + Search 모니터 아이콘 + Top 버튼 SVG(`assets/svg/outro_53-7.svg`, 박스·테두리·그림자·화살표 포함 프레임 내보내기) + Frutiger_img6/7 표시용
- **Frutiger_img6 · img7 원본 보존**: `assets/source/outro_53-36.png`(3800×2800, 12.8MB) · `outro_53-37.png`(4000×2700, 13.6MB) — 해시 = Figma 원본, 덮어쓰지 않음.
  화면용 축소본 `assets/img/outro_53-36.png`(800×589, 0.66MB) · `outro_53-37.png`(800×540, 0.58MB). 표시 크기는 약 145×107(4K·레티나에서도 최대 약 634px) → 800px이면 충분
- 텍스트 "Search"는 이미 내장된 Anton 사용 (새 폰트 없음)

### 변경·추가한 파일
| 파일 | 내용 |
|---|---|
| `index.html` | **추가만** (삭제·수정 0줄): `css/outro.css` 링크, `#ishadow-s` 필터, `<section id="outro">` + `STATIC:OUTRO` 마커, `js/outro.js` 스크립트 |
| `css/outro.css` (새) | Outro 높이 맞춤, 하단 고정 요소, Search 글자 외곽선·inner shadow, 버튼 리셋 |
| `js/outro.js` (새) | Outro 높이 변수, 전환 ScrollTrigger 1개(별도 블록), Top 버튼 |
| `tools/build_outro.py` (새) | `figma-layout-outro.json` → `STATIC:OUTRO` 마크업 생성 (기존 `build_static.py`는 수정하지 않음) |
| `tools/figma-layout-outro.json` (새) | use_figma로 읽은 Desktop - 7 좌표·효과·크롭값 |
| `docs/asset-manifest.tsv` | `outro` 행 39개 추가 |
| `.claude/launch.json` | 미리보기 서버 경로 |
| 변경 없음 | `css/base.css`, `css/fonts.css`, `js/scale.js`, `js/interactions.js`, `tools/build_static.py`, 기존 에셋 전부 |

두 생성기를 다시 돌려도 `index.html`이 바이트 단위로 같음을 확인 (`build_static.py` → `build_outro.py` 순서).

### 레이아웃 (Figma 좌표 그대로, `calc(N * var(--u))`)
| 요소 | 구현 |
|---|---|
| Sky 53:3 | 히어로와 같은 이미지·매핑(박스 1920×4526, CROP d 0.256), 불투명도 0.3 |
| Search 53:4 | `<button aria-disabled="true">`, 클릭 동작 없음(검색 페이지 디자인 전). 흰 박스 + `box-shadow`로 테두리 0.81 INSIDE · inner shadow 10.2 #8CB5DF · 드롭섀도 0 2 3.7 |
| "Search" 53:5 | Anton 48.19 / 56.69, 외곽선 0.57 OUTSIDE(= 가운데 1.13 + `paint-order`), 텍스트 그림자, inner shadow 3.7(`::after` + `#ishadow-s`). 위로 1px 그려져 +1 보정(히어로 타이틀과 같은 Anton 보정) |
| 모니터 53:6 | `.bgcrop` (CROP a 0.711, tx 0.182) |
| 이미지 띠 53:9–44 | 36장, y 888 · 높이 107, 겹침 순서 = Figma 순서. FILL → `cover`, CROP(변환 없음) → `fill`, Frutiger_img7은 CROP(a 0.839, tx 0.162) → `.bgcrop`. 그림자 `drop-shadow(-3 1 2.15)`(blur = r/2 규칙) |
| Top 53:7 | `<button aria-label="맨 위로 이동">` 안에 프레임 SVG(번짐 영역 −3.7, −1.7) |

**높이 맞춤**: `--outro-h` = 창 높이(디자인 px, 최소 820). 히어로와 달리 **1158 상한 없음** — 페이지 끝에서 고정되므로 창보다 짧으면 전환 끝까지 스크롤할 수 없음. Search는 위에서의 거리(51), 이미지 띠·Top 버튼은 아래에서의 거리(163 · 52.4)를 유지.

**이음새 처리**: 하늘 PNG의 **마지막 픽셀 행이 완전히 투명**(알파 0)이라, 타임라인 띠 맨 아래에 약 2px 흰 줄이 있었음(이전에는 페이지 끝이라 안 보였음). Outro를 타임라인 끝에 **4 디자인px 겹치고**(`margin-top: −4u`, 그 아래는 띠의 흰 줄과 흰 배경뿐) 반전 기준선을 같은 4px만큼 올림 → 흰 줄 제거, 이음새 위아래 밝기 대칭·연속(열 평균 170→170/255), 글로우 차이 1.5/255 이하.

### 인터랙션 (`js/outro.js`, 기존 `interactions.js`와 별도 블록, 트리거 1개 추가 → 총 189개)
- 트리거: `#outro` `top top`, 고정(pin), 길이 = 창 높이 × 1.3, scrub 0.6. 끝 = 페이지 최대 스크롤(모든 해상도에서 확인)
- 진입(고정 전): Outro 하늘이 타임라인 띠 열(x 699–775)과 같은 매핑으로 이어지고, 반전 브리지와 글로우 열이 띠를 그대로 연장
- 진행률(타임라인 시간 기준, 전체 약 1.28)
  - 0 → 0.15: 반전 브리지 페이드아웃 (이때 이음새는 이미 화면 위로 지나감)
  - 0.1 → 0.8: `clip-path`로 열 → 전체 화면, 이미지 매핑을 띠 → Figma 원래 매핑으로 (`power2.inOut`), 불투명도 **0.8 → 0.3**
  - 0.1 → 0.45: 글로우(0 0 70.7 rgba(161,193,227,.536)) **1 → 0**
  - 0.8: Search 등장(y −18 → 0, 투명도) → 0.86–1.18: 이미지 띠 36장 왼쪽부터 순서대로(y 28 → 0) → 1.1: Top 버튼 → 잠깐 유지
- 역방향: scrub이라 위로 올리면 같은 프레임을 거꾸로 재생
- Top 버튼: GSAP로 맨 위까지 부드럽게 스크롤(1–2.4초, `power3.inOut`, 휠·터치·키 입력 시 중단). `js/vendor`에 ScrollToPlugin이 없어 직접 트윈. reduced-motion이면 즉시 이동
- `prefers-reduced-motion: reduce`: 트리거를 만들지 않음 → Figma 정적 화면(전환·등장 없음)

### 검증 (헤드리스 Chrome, CDP로 스크롤·캡처·DOM 측정)
- **최종 화면 vs Figma Desktop - 7 (1920×1158)**: 평균 오차 0.97/255 — 하늘 0.56, Search 4.2, 이미지 띠 4.3, Top 6.7(SVG 안티앨리어싱). reduced-motion 정적 화면 0.97
  - Search 보정 2건 (측정 근거): Figma는 박스 inner shadow를 테두리 **위에** 그림(테두리 밝기 117 vs 59/255) → 그림자 순서 변경. 48px 글자의 inner shadow는 σ 0.6–2.5 비교 결과 **σ 1.2**가 가장 가까움(오차 7.5 vs r/2 = 1.85일 때 9.0)
- **정방향 Desktop-1 → 4 → 7**: 이음새 통과, 열 → 전체 하늘 확장, 등장 순서 확인 (1920 프레임 8장, 대표 6장: [`outro-transition-1920.png`](outro-transition-1920.png))
- **역방향**: 11개 위치에서 내려갈 때와 올라올 때 Outro 요소 484개 상태(위치·크기·투명도·clip) 차이 **0**
- **Top 버튼**: 페이지 끝(9228px) → 0까지 1.68초, 도착 후 히어로 타이틀·SCROLL 투명도 1, 하늘 clip 원래대로. Search 클릭 시 아무 동작 없음(스크롤·주소 변화 없음)
- **해상도**: 1512×860 · 1920×1080 · 2560×1300 · 1920×1300 — 가로 넘침 0, 전환 끝 = 최대 스크롤, Search 위 51 · 왼쪽 58, 이미지 띠 아래 간격 163, Top 아래 52.4 · 오른쪽 70.4 (디자인 px, Figma와 동일)
- **기존 Desktop-1 → 4 비교** (백업본과 새 버전을 file://로 같은 25개 위치에서 비교, 노드 7,550개 상태):
  - 히어로 ~ 타임라인 끝 부근까지 차이 0 (히어로 둥둥 효과 같은 시간 기반 반복 모션 제외, 빛 번짐 패럴랙스 0.01px 미만 잡음)
  - 예상했던 차이 1곳: 예전에는 페이지 끝이라 `clamp()`로 압축되던 Webcore 사진(11:3912)이, 이제 아래에 Outro가 있어 정상 구간에서 등장 → 지나가는 도중 투명도 0.93 vs 0.90. **최종 상태는 같음**
  - 타임라인 끝까지 내렸을 때: 노드 298개 모두 이전과 같은 Figma 상태 (예외: 계속 스크롤되면서 패럴랙스가 이어지는 W-Vector 빛 번짐 원, 화면 밖 히어로 반복 모션)
- 콘솔 오류 0, 깨진 이미지 0

### 남은 일 / 참고
- Search 버튼: 검색 페이지 디자인이 나오면 `js/outro.js`에 이동 동작 추가, `aria-disabled` 제거
- 실제 Safari(MacBook·iMac)에서 체감 속도와 inner shadow 확인 (이번 검증은 Chrome 기준)
- Figma 레이어 이름 중복: `Webcore_img5`가 53:42와 53:44 두 곳에 있음(`img6` 없음). 코드는 노드 ID로 찾으므로 동작에는 영향 없음
- 페이지가 Outro 고정 구간(창 높이 × 1.3)만큼 길어짐

## 6-3. Outro 이미지 띠: 호버 + 중앙 확대 보기 (2026-11-24)

하단 이미지 띠 36장에 마우스를 올리면 살짝 위로 올라가고, 클릭하면 화면 중앙에 크게 띄움. 확대된 이미지의 그림자는 원래 드롭섀도에서 **오프셋만 (x 0, y 0)** 으로 바꾼 값(블러 4.3 · 색·투명도 그대로).

### 변경한 파일
| 파일 | 내용 |
|---|---|
| `tools/build_outro.py` | 썸네일에 `class="outro-thumb"`, `role="button"`, `tabindex="0"`, `aria-label`(예: "Y2K 이미지 7 크게 보기"), `data-full`(확대용 이미지), `data-shadow`(그림자 투명도) 추가. 매니페스트 `outro-large` 행을 읽음 |
| `index.html` | 생성기로 `STATIC:OUTRO` 블록만 다시 생성 (다른 부분 변경 없음) |
| `css/outro.css` | 호버 들어올림, 키보드 포커스 표시, 확대 보기(배경막·이미지·숨김 닫기 버튼) 스타일 추가 |
| `js/outro.js` | ④ 확대 보기 블록 추가 (기존 ①②③ 코드는 그대로) |
| `assets/img/outro_53-36_large.png` · `outro_53-37_large.png` (새) | Frutiger_img6/7 확대 보기용 1600px (원본 `assets/source/`에서 생성, 2.4 / 2.2MB). 띠에는 기존 800px 사본 그대로 사용 |
| `docs/asset-manifest.tsv` | `outro-large` 행 2개 추가 |

### 구현
- **호버**: 썸네일 안쪽 `.fx` 레이어(그림자 포함)를 `translateY(−14 디자인px)`, 0.28초. GSAP가 스크럽하는 바깥 요소의 transform(등장 효과)과 겹치지 않음. 겹침 순서는 Figma 그대로 유지(올린 이미지가 이웃 이미지 위로 오지 않음). 마우스가 있는 기기에서만(`hover: hover`), 키보드 포커스 시에도 같은 높이 + 파란 외곽선
- **클릭 / Enter / Space → 확대**: 썸네일 위치(올라간 상태 그대로)에서 화면 중앙으로 0.55초(`power3.inOut`) 이동. 이미지는 **원본 비율 전체**로 표시하고, 창의 72% × 74% 안에 맞춤. 원본 픽셀의 2배를 넘겨 키우지 않음(예: 450×300 → 900×600)
  - 이동 중 `object-fit: cover` → 썸네일 상자에서 원본 비율로 자연스럽게 바뀌고, 도착하면 전체 이미지
  - 그림자: `drop-shadow(−3, 1, 2.15u, 항목 투명도)` → `(0, 0, 2.15u, 같은 투명도)`로 이동과 함께 트윈. 블러 = Figma 4.3의 절반(σ, 기존 규칙), 화면 배율(--u)에 맞춤
  - 배경막: 흰색 62%가 페이드인. 원래 썸네일 자리는 비워 둠(이미지가 띠에서 빠져나온 느낌)
- **닫기**: Esc · 아무 곳이나 클릭 · Enter/Space → 썸네일 자리로 되돌아가고 포커스도 썸네일로 돌아옴
- 열려 있는 동안 페이지 스크롤(휠·터치·방향키·Space·PageUp/Down)을 막음. `overflow: hidden`은 쓰지 않음 — 스크롤바가 사라지면 `--u`(clientWidth 기준)가 바뀌어 레이아웃이 흔들리기 때문
- 접근성: `role="dialog"` · `aria-modal` · 이미지 이름, 포커스를 대화상자 안(닫기 버튼)에 유지
- 등장 전(투명도 1 미만)인 썸네일은 클릭해도 열리지 않음. 창 크기를 바꾸면 확대 이미지 위치·크기를 다시 계산
- `prefers-reduced-motion: reduce`: 호버 전환·확대 이동 없이 즉시 표시/닫기

### 테스트 (헤드리스 Chrome, 실제 마우스·키 입력 이벤트)
- 호버(1920): Y2K_img7이 14px 올라가고 이웃 Vaporwave_img1은 그대로, 커서 pointer. 겹친 이미지는 보이는 부분에서만 반응
- 클릭 → 확대: 화면 중앙 정렬(중심 오차 0px), 비율이 원본과 같음(2.719 = 2.719), 그림자 `drop-shadow(rgba(0,0,0,0.25) 0 0 2.15px)`, 배경막 1, 썸네일 숨김, 포커스 = 닫기 버튼
- 열린 상태에서 휠 600 → 스크롤 위치 변화 없음 / Esc → 닫힘, 포커스는 썸네일로 / 배경 클릭 → 닫힘
- 36장 전부 열고 닫기: 모두 열림, 원본 비율 유지, 화면 중앙(960, 540)
- 키보드(Enter로 열기 → Space로 닫기): 1512×860 · 1920×1080 · 2560×1300 모두 통과. 그림자 블러가 배율에 맞음(1.69 / 2.15 / 2.87px), 호버 높이 11.0 / 14 / 18.7px(= 14u)
  - Enter로 연 직후 같은 키 이벤트가 창 핸들러까지 올라가 바로 닫히던 버그 → 썸네일에서 `stopPropagation()`으로 수정
- reduced-motion: 즉시 열림(250ms 시점에 이미 최종 크기), 닫기 정상
- 회귀: Outro 역방향 비교 484개 상태 차이 0, Top 버튼 1.67초에 맨 위·히어로 복원 (이전과 동일)
- 화면 예시: [`outro-lightbox-1920.png`](outro-lightbox-1920.png) (호버 → 이동 중 → 열림)

## 7. 검증 기준
- 1920px 정적 상태가 Figma 스크린샷과 일치 (모든 에셋 위치·크기·그림자·외곽선)
- 모든 에셋이 로컬 파일 참조 (Figma 임시 URL 0개), 129개 + 내보내기 1개가 전부 사용됨
- 모든 애니메이션의 최종 상태 = 원본, 위로 스크롤해도 같은 상태로 되돌아옴
- 1280–2560px에서 비율 유지, 겹침·찌그러짐 없음

### 부록: 그룹 그림자 전체 (use_figma 확인값, Figma px)
| 노드 | 이름 | offset x/y · blur · color |
|---|---|---|
| 11:3463 | Grunge1 | 5.96 / 5.96 · 11.91 · rgba(0,0,0,.2) |
| 11:3465 | Grunge1 찢어진 프레임 | 0 / 0 · 4.9 · rgba(0,0,0,.45) |
| 11:3638 · 11:3640 | Y2K 사진 0pBilu · G88H7U | 1.86 / 1.86 · 4.64 · rgba(0,0,0,.61) |
| 11:3767 | Vaporwave 사진 R8o3uW | 3.41 / 3.41 · 6.83 · rgba(0,0,0,.45) |
| 11:3771 | Vaporwave 타이틀 | 3.41 / 3.41 · 6.83 · rgba(0,0,0,.25) |
| 11:3906 · 11:3908 | Webcore 사진 bHDxZF · Sk8mO6 | 3.34 / 3.34 · 6.68 · rgba(0,0,0,.45) |
| 11:3910 · 11:3912 | Webcore 사진 qc0Jyj · 83woL6 | 3.38 / 3.38 · 6.75 · rgba(0,0,0,.45) |
| 11:3989 | Frutiger2 창 | 2.63 / 2.63 · 5.27 · rgba(0,102,153,.45) |
| 11:4089 | Frutiger1 창 | 2.88 / 2.88 · 5.75 · rgba(0,102,153,.45) |
| 11:4072 · 11:4080 · 11:4135 | Frutiger 태그 3개 | 2.22 / 2.22 · 4.43 · rgba(0,0,0,.3) |
| 11:4118 | Frutiger 사진 J3Digw | 2.47 / 2.47 · 4.94 · rgba(0,0,0,.45) |
| 11:4130 | Frutiger 사진 Q6UFuT | 3.43 / 3.43 · 6.87 · rgba(0,0,0,.45) |
| 11:4132 | Frutiger 사진 6ayCiQ | 3.21 / 3.21 · 6.42 · rgba(0,0,0,.45) |

(이 외에 사각형·태그 단위 그림자는 `get_design_context` 출력에 포함되어 있어 매니페스트 노드와 함께 적용)
