<div align="center">

**한국어** &nbsp; / &nbsp; [English](README.en.md)

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/banner-dark.jpg">
  <img alt="SEOUL SIM: 1만 명을 서울에 살게 하고 100년을 돌렸습니다. 창마다 불이 켜진 서울 미니어처 그림" src="docs/banner-light.jpg" width="100%">
</picture>

<br/>

[![Node.js 22.12.0](https://img.shields.io/badge/Node.js-22.12.0-5fa04e?style=flat-square&logo=nodedotjs&logoColor=white)](https://nodejs.org/)
[![설치할 패키지 0개](https://img.shields.io/badge/설치할_패키지-0개-1f2937?style=flat-square)](#pc에서-실행하기)
[![API 키 필요 없음](https://img.shields.io/badge/API_키-필요_없음-1f2937?style=flat-square)](#pc에서-실행하기)
[![MIT](https://img.shields.io/badge/license-MIT-d9a23b?style=flat-square)](LICENSE)
[![Stars](https://img.shields.io/github/stars/Farfold-ai/seoul-sim?style=flat-square&logo=github&color=d9a23b)](https://github.com/Farfold-ai/seoul-sim/stargazers)

[![Instagram @farfold.lab](https://img.shields.io/badge/Instagram-@farfold.lab-e4405f?style=for-the-badge&logo=instagram&logoColor=white)](https://www.instagram.com/farfold.lab/)

**[빠른 실행](#pc에서-실행하기)** &nbsp; · &nbsp; **[에이전트 구성](#에이전트-구성)** &nbsp; · &nbsp; **[설정 실험](#설정을-바꿔-실험하기)** &nbsp; · &nbsp; **[100년 결과](#100년의-기록)** &nbsp; · &nbsp; **[코드 지도](#코드-지도)** &nbsp; · &nbsp; **[문제 해결](#문제-해결)**

</div>

# 서울 100년 시뮬레이션

**서울 25개 구에 가상 주민 1만 명을 살게 하면, 달 기지와 하늘을 나는 자동차 중 어느 쪽이 먼저 나올까요?**

주민마다 다른 성격과 행동 모델을 부여하고 매달 이동, 만남, 연구를 계산합니다. 지도에서 한 주민의 삶을 따라가거나, 연구 기록을 열어 누가 어떤 아이디어를 제안했는지 확인할 수 있습니다.

<img src="docs/seoul-play.gif" alt="2026년부터 2125년까지 서울 지도 위에서 주민 수와 연구 심사 통과 건수가 변하는 모습" width="100%">

<div align="center">

**10,000명 → 20,418명** &nbsp; · &nbsp; **결혼 5,253쌍** &nbsp; · &nbsp; **행동 15,228,078건** &nbsp; · &nbsp; **연구 통과 63개**

[전체 연구 연표](motion/RESULTS.md) &nbsp; · &nbsp; [기술 66개 CSV](motion/technologies.csv) &nbsp; · &nbsp; [계산 원리](motion/README.md)

</div>

## PC에서 실행하기

[Git](https://git-scm.com/downloads)과 [Node.js](https://nodejs.org/en/download)를 준비하세요. 기준 결과는 Node.js 22.12.0에서 확인했습니다. GPU, AI API 키, 별도 패키지 설치가 필요 없습니다.

### 01  ·  코드 받기

```bash
git clone https://github.com/Farfold-ai/seoul-sim.git
cd seoul-sim
```

이미 복제했다면 저장소 폴더에서 `git pull --ff-only`로 갱신하세요.

### 02  ·  주민 생성과 100년 계산

```bash
node motion/run.mjs
node motion/run.mjs --trace
node motion/verify.mjs
```

첫 명령이 주민을 만들고 1,200개월을 계산합니다. 두 번째는 같은 조건으로 다시 돌려 교제한 주민의 첫 만남을 추적합니다. 마지막 명령은 이동·인구·연구 기록과 기준 파일 9개를 대조합니다.

```text
PASS { alive: 20418, decisions: 15228078, approved: 63, files: 9 }
```

### 03  ·  서울 지도 열기

```bash
node motion/serve.mjs
```

**[내 PC에서 지도 열기 ↗](http://127.0.0.1:8765/)**

| 보고 싶은 것 | 지도에서 해 볼 일 |
|---|---|
| 도시의 100년 | **30초 요약**을 누르고 연월과 주민 수를 살펴보세요. |
| 한 주민의 변화 | **주민 기록**에서 ID를 선택해 시작과 마지막의 행동 가중치를 비교하세요. |
| 한 기술의 탄생 | **AI 제안**에서 `242`를 검색해 달 암석 용융로의 제안과 심사 시점을 비교하세요. |
| 연구가 늦어진 이유 | **연구 기록**에서 하늘을 나는 자동차의 재설계 두 건을 확인하세요. |

지도는 내 컴퓨터에서만 열립니다. 종료하려면 터미널에서 Ctrl+C를 누르세요.

## 에이전트 구성

한 명이 에이전트 하나입니다. **1만 명이 각자 24개의 행동 가중치를 갖고 시작**합니다. 한 프로그램이 이 값을 주민별로 갱신하며 외부 언어 모델을 호출하지 않습니다.

```mermaid
flowchart LR
  A["개인 상태 8개"] --> B{"매달 행동 선택"}
  B --> C["휴식"]
  B --> D["교류와 이동"]
  B --> E["연구와 제안"]
  C --> F["기분 변화와 연구 보상"]
  D --> F
  E --> F
  F --> G["개인 가중치 갱신"]
  G --> A
```

| 설정 | 기본값 |
|---|---|
| 시작 주민 | 서울 25개 구에 사는 18~72세 10,000명 |
| 계산 기간 | 2026년 1월부터 2125년 12월까지 매월 한 번 |
| 난수 시드 | 도시 7, 행동 학습 991 |
| 주민별 행동 모델 | 입력 8개 × 행동 3개로 가중치 24개 |
| 연구 참여 연령 | 20세 이상 65세 미만 |
| 연구 자원 배율 | 1.6 |

입력은 나이, 스트레스, 외로움, 개방성, 외향성, 정서적 불안정성, 기쁨과 기본값 하나입니다. 7세부터 매달 각 행동의 점수를 선택 확률로 바꿔 한 가지를 고릅니다. 연구 연령 밖에서는 휴식과 교류만 고릅니다.

<details>
<summary><b>한 달 동안 주민은 어떻게 움직이고 배우나요?</b></summary>

1. **선택** · 행동마다 입력 8개에 개인 가중치를 곱해 더합니다. 세 점수를 확률로 바꾸고 하나를 뽑습니다.
2. **이동** · 교류를 고르면 외향성에 따라 인접 구로 이동할 수 있습니다. 연구자는 과제가 배정된 분야의 거점으로 갑니다.
3. **관계** · 같은 구에서 활동한 주민끼리 만납니다. 교제 12개월이 지나면 친밀도와 확률에 따라 결혼하고 이사할 수 있습니다.
4. **학습** · 기분 변화와 연구 보상이 평소보다 좋으면 그 상황에서 선택한 행동의 확률을 높이는 방향으로 가중치를 조정합니다.

[입력과 학습 계산](motion/run.mjs) · [생활과 관계](motion/agents/mass.mjs) · [이동과 과제 배정](motion/agents/travel.mjs)

</details>

## 설정을 바꿔 실험하기

1. 기본 지도를 열어 둔 채 새 터미널에서 `seoul-sim` 폴더를 열고 아래 실험 명령 중 하나를 실행하세요.
2. 터미널에 `http://127.0.0.1:8766/`가 나타나면 새 브라우저 탭에서 [실험 결과 보기](http://127.0.0.1:8766/)를 여세요.
3. 다른 조건을 시험하려면 방금 명령을 입력한 터미널에서 Ctrl+C를 누르고 새 명령을 실행하세요. 주소가 다시 나타나면 실험 결과 탭에서 F5를 누르세요.

| 질문 | 실행 명령 | 최종 주민 | 통과 |
|---|---|---:|---:|
| 초기 과제 18개로 시작하면? | 위의 기본 실행 | 20,418명 | 63개 |
| 초기 과제를 주지 않으면? | `node motion/experiment.mjs --no-initial` | 18,676명 | 48개 |
| 연구 자원만 1.0배로 줄이면? | `node motion/experiment.mjs --tech=1.0` | 14,148명 | 44개 |

**초기 과제 0개**로 시작하면 첫 달부터 연구에 참여한 주민들이 응용 대상 90종과 분야별 특성을 조합합니다. 초기 기술을 배정하지 않아도 제안할 수 있지만 아이디어의 재료와 조합 규칙은 미리 정의돼 있습니다.

[실험별 명령과 비교 방법 →](docs/experiments.md) · [기본 설정 파일](motion/config/scenario.mjs)

## 100년의 기록

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/residents-dark.svg">
  <img src="docs/residents-light.svg" alt="연말 주민 수가 2045년 10,157명에서 2125년 20,418명으로 증가한 연도별 그래프" width="100%">
</picture>

처음 10,000명에 출생 3,479명과 전입 30,590명을 더하고 사망 23,651명을 빼면 **20,418명**입니다. 인구 증가에 가장 큰 영향을 준 요인은 전입입니다.

연구를 시작할 때 18개 과제를 준비했습니다. 이후 주민들이 조합해 제안하고 채택된 과제는 48개였습니다. **초기 18개와 주민 제안 45개가 모의 심사를 통과**했고, 나머지 3개는 검증이나 배정을 기다리며 100년을 마쳤습니다.

| 모의 심사 통과 | 연구 기록 |
|---|---|
| 2028.07 | AI 주치의가 증상과 진료 기록을 정리합니다. |
| 2035.04 | 핵융합 발전이 심사를 통과해 후속 연구의 선행 조건을 충족합니다. |
| 2042.05 → 06 | 달 기지가 먼저, 두 번 재설계한 비행 자동차가 한 달 뒤에 통과합니다. |
| 2047.03 | 주민 242번이 2038년에 제안한 달 암석 용융로가 통과합니다. |

연구는 제안, 타당성 검토, 가상 실험, 설계 검토와 재설계, 독립 검증, 상용화 판단을 거칩니다. 연월은 가상의 부하와 비용 조건을 통과한 시점입니다. 실제 기술의 실현 가능성이나 서울의 미래를 예측하지 않습니다.

## 코드 지도

| 폴더 | 역할 | 먼저 읽을 파일 |
|---|---|---|
| [motion/](motion/) | 시뮬레이션과 실험 실행 | [기본 실행](motion/run.mjs) · [조건 비교](motion/experiment.mjs) |
| [config/](motion/config/) | 시드, 인구, 연구 자원 | [scenario.mjs](motion/config/scenario.mjs) |
| [agents/](motion/agents/) | 주민, 관계, 이동 | [mass.mjs](motion/agents/mass.mjs) · [travel.mjs](motion/agents/travel.mjs) |
| [research/](motion/research/) | 초기 과제, 제안, 심사 | [seeds.mjs](motion/research/seeds.mjs) · [tech.mjs](motion/research/tech.mjs) · [review.mjs](motion/research/review.mjs) |
| [map/](motion/map/) | 지도와 로컬 서버 | [화면](motion/map/index.html) · [서버](motion/serve.mjs) |
| [verification/](motion/verification/) | 기준값과 검증 | [기준 파일](motion/verification/reference.json) · [검사](motion/verify.mjs) |
| [docs/](docs/) | 실험 가이드와 시각 자료 | [설정 바꾸기](docs/experiments.md) |

<details>
<summary><b>결과 파일은 어디에 저장되나요?</b></summary>

첫 실행에서 `motion/output/`을 생성합니다. 실험은 그 아래 `experiments/`에 조건별로 저장됩니다. 같은 조건으로 재실행하면 해당 결과를 덮어씁니다.

| 파일 | 내용 |
|---|---|
| `settings.json` | 적용한 설정과 입력 항목 |
| `initial.json` · `agents.json` | 시작과 마지막의 개인 상태와 행동 가중치 |
| `months.json` · `travel.bin` | 월별 행동과 구 사이의 이동 |
| `journal.json` · `first.json` | 가족 사건과 첫 만남 |
| `proposals.json` · `results.json` | 주민 제안, 연도별 인구, 연구 심사 내역 |

</details>

## 문제 해결

| 증상 | 확인할 내용 |
|---|---|
| `node` 명령을 찾지 못합니다 | Node.js 설치 후 터미널을 다시 열고 `node --version`을 확인하세요. |
| `journal.json`을 찾지 못합니다 | `--trace` 실행 전에 `node motion/run.mjs`를 먼저 실행하세요. |
| 지도 주소에 연결되지 않습니다 | 터미널을 열어 둔 상태에서 계산이 끝나면 표시되는 주소 전체를 브라우저 주소창에 복사하세요. |
| 검증 결과가 다릅니다 | 기본 설정과 Node.js 22.12.0을 확인하세요. 실험 모드는 설정별 기록을 검사하고 기본 파일 9개와의 비교는 생략합니다. |

[MIT License](LICENSE) · [FARFOLD](https://www.instagram.com/farfold.lab/)
