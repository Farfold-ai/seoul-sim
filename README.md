<div align="center">

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/banner-dark.jpg">
  <img alt="SEOUL SIM: 1만 명을 서울에 살게 하고 100년을 돌렸습니다. 창마다 불이 켜진 서울 미니어처 그림" src="docs/banner-light.jpg" width="100%">
</picture>

<br/>

[![Node.js 22+](https://img.shields.io/badge/Node.js-22+-5fa04e?style=flat-square&logo=nodedotjs&logoColor=white)](https://nodejs.org/)
[![설치할 패키지 0개](https://img.shields.io/badge/설치할_패키지-0개-1f2937?style=flat-square)](#바로-돌려-보기)
[![API 키 필요 없음](https://img.shields.io/badge/API_키-필요_없음-1f2937?style=flat-square)](#바로-돌려-보기)
[![MIT](https://img.shields.io/badge/license-MIT-d9a23b?style=flat-square)](LICENSE)
[![Stars](https://img.shields.io/github/stars/Farfold-ai/seoul-sim?style=flat-square&logo=github&color=d9a23b)](https://github.com/Farfold-ai/seoul-sim/stargazers)

[![Instagram @farfold.lab](https://img.shields.io/badge/Instagram-@farfold.lab-e4405f?style=for-the-badge&logo=instagram&logoColor=white)](https://www.instagram.com/farfold.lab/)

**[바로 돌려 보기](#바로-돌려-보기)** &nbsp;·&nbsp;
**[100년 결과](#100년을-돌린-결과)** &nbsp;·&nbsp;
**[어떻게 돌아가나요](#어떻게-돌아가나요)** &nbsp;·&nbsp;
**[내 서울 만들기](#내-서울-만들기)** &nbsp;·&nbsp;
**[규칙 바꾸기](#규칙-바꾸기)** &nbsp;·&nbsp;
**[막혔을 때](#막혔을-때)**

</div>

---

## 2편 · 서울 1만 명의 100년을 다시 돌렸습니다

**[기술 18개의 연월과 주민 제안 48개 보기](motion/RESULTS.md)** · [연구 모형과 지도 사용법](motion/README.md) · [전체 코드 내려받기](https://github.com/Farfold-ai/seoul-sim/archive/refs/heads/main.zip)

2026년 1월에 시작해 **2125년 12월 말 20,418명**이 남았습니다. 달 기지는 2042년 5월, 두 번 재설계한 비행 자동차는 그 다음 달에 모의 심사를 통과했습니다. 1편에서 준비한 18개와 주민이 조합한 48개 중 45개가 통과해 모두 63개입니다.

주민별 경량 학습 모델이 휴식·교류·연구를 선택합니다. 연구는 정해진 응용 대상과 특성을 조합해 가상 부하와 비용을 비교합니다. 실제 기술의 실현 가능성이나 미래 인구를 예측하지 않습니다. 외부 AI API나 GPU는 필요 없습니다.

### 2편 지도 실행

Node.js 22.12.0에서 검증했습니다. 처음 받는 경우 아래 두 명령을 실행하세요.

```bash
git clone https://github.com/Farfold-ai/seoul-sim.git
cd seoul-sim
```

이미 받았다면 저장소 폴더에서 `git pull --ff-only`로 갱신하세요. ZIP을 받았다면 압축을 푼 폴더에서 시작합니다.

```bash
node motion/run.mjs
node motion/run.mjs --trace
node motion/verify.mjs
node motion/serve.mjs
```

검사가 끝나면 [내 컴퓨터에서 지도 열기](http://127.0.0.1:8765/)를 누르세요. 서버는 이 컴퓨터에서만 열립니다. 터미널에서 Ctrl+C를 누르면 종료됩니다.

## 1편 · 1만 명을 풀어놨더니, 2038년에 주 4일제가 나왔습니다

아래는 기존 `reel/` 실험입니다. 2편에서는 주민별 행동 학습, 연구 자원 1.6배, 여섯 단계 심사와 추가 제안을 적용해 연도와 최종 인구가 달라집니다.

언제 나올지는 정해 주지 않았습니다. 가상 주민 1만 명을 서울에 살게 하고 100년을 돌렸을 뿐입니다.

| | |
|---|---|
| **2038년** | 주 4일제가 시작됐습니다 |
| **2057년** | 첫 서울 출신 주민이 달 기지에 도착했습니다 |
| **2119년** | 다른 별로 떠나는 탐사선이 발사됐습니다 |
| **2126년** | 1만 명이던 주민이 30,383명이 됐습니다 |

정해 준 것은 기술 후보와 난이도, 사람이 살아가는 규칙뿐입니다. **시드 번호를 바꾸면 다른 100년이 나옵니다.** 당신의 서울에서는 무엇이 먼저 나올까요?

<p align="center"><img alt="서울 25개 구의 불빛 점과 주민 수가 100년 동안 바뀌는 재생 화면" src="docs/seoul-play.gif" width="90%"></p>

<p align="center"><sub><code>starter/</code>의 재생 화면입니다. 점 하나가 주민 20명이고, 작은 버전이라 주민 수는 아래 결과와 다릅니다.</sub></p>

### 한눈에 보기

| | |
|---|---|
| **주민** | 10,000명에서 시작. 나이 · 사는 구 · 직업 · 성격 5가지 · 감정을 가집니다 |
| **시간** | 2026년부터 100년, 한 달씩 1,200번 계산 |
| **기술** | 후보와 난이도만 정해 두고, 나오는 해는 결과로 나옵니다 |
| **걸리는 시간** | 우리 PC에서 20~25초 |
| **비용** | 0원. 돌릴 때 AI를 부르지 않습니다 |
| **같은 시드** | 몇 번을 돌려도 같은 결과 |

> [!IMPORTANT]
> 주민은 **LLM이 아니라 정해 둔 규칙과 확률**로 움직입니다. 규칙과 수치는 만든 사람이 정한 가정이고, 실제 서울의 통계나 예측이 아닙니다.

## 바로 돌려 보기

**새 실험 · [주민 1만 명이 각자 학습하는 서울](agents/README.md)** — 저장소 최상위에서 `node agents/run.mjs`를 실행하면 모델 초기화부터 100년 계산과 검사까지 한 번에 진행됩니다. 아래 릴스 버전과는 별개 실험입니다.

[Node.js](https://nodejs.org/) 22 이상이 필요합니다.

```bash
git clone https://github.com/Farfold-ai/seoul-sim
cd seoul-sim/reel
node run.mjs              # 100년 계산, 10년마다 표로 출력
node run.mjs --seed 8     # 다른 서울
```

> [!TIP]
> **설치 없이 보기만 하려면** 위쪽 **Code → Download ZIP**으로 내려받아 압축을 풀고 `starter/index.html`을 더블클릭하세요. 100년이 브라우저에서 재생됩니다.

## 100년을 돌린 결과

`reel/`을 시드 7로 돌린 결과입니다. 주민은 10,000명에서 **30,383명**이 됐습니다.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/residents-dark.png">
  <img alt="2026년 10,000명에서 2126년 30,383명까지 해마다의 주민 수를 건물 높이로 그린 그림" src="docs/residents-light.png" width="100%">
</picture>

| 100년 동안 | |
|---|---|
| 태어남 | 7,488명 |
| 이사 옴 | 36,282명 |
| 세상을 떠남 | 23,387명 |
| 결혼 | 5,870쌍 |

<details>
<summary><b>기술 18개가 나온 해 펼쳐 보기</b></summary>

<br/>

| 순서 | 기술 | 나온 때 |
|---|---|---|
| 1 | AI 주치의가 동네 의원에 들어왔다 | 2027년 3월 |
| 2 | 자율주행 택시가 서울 전역을 달리기 시작했다 | 2031년 9월 |
| 3 | 노화 속도를 늦추는 치료가 건강보험에 들어갔다 | 2036년 10월 |
| 4 | 업무 자동화로 주 4일제가 시작됐다 | 2038년 12월 |
| 5 | 한국형 저궤도 위성 인터넷이 개통됐다 | 2039년 12월 |
| 6 | 첫 핵융합 발전소가 전기를 보내기 시작했다 | 2040년 11월 |
| 7 | 하늘을 나는 자동차가 한강 위를 날기 시작했다 | 2047년 10월 |
| 8 | 달 기지에 첫 서울 출신 주민이 도착했다 | 2057년 7월 |
| 9 | 평균 수명 110세 시대가 열렸다 | 2062년 5월 |
| 10 | 생각만으로 글을 쓰는 뇌-컴퓨터 연결이 상용화됐다 | 2068년 1월 |
| 11 | 기후 조절 위성이 서울 하늘의 미세먼지를 걷어 냈다 | 2069년 9월 |
| 12 | 우주 엘리베이터 착공 소식이 들려왔다 | 2072년 9월 |
| 13 | 강남에 100층짜리 수직 농장이 문을 열었다 | 2080년 8월 |
| 14 | 서울–부산 하이퍼루프가 16분 만에 달렸다 | 2085년 11월 |
| 15 | 화성 정착촌으로 떠나는 첫 서울 이주민이 출발했다 | 2086년 12월 |
| 16 | 서해 바다 위 떠 있는 도시에 첫 주민이 입주했다 | 2100년 8월 |
| 17 | 궤도 호텔에서 첫 신혼여행 예약이 꽉 찼다 | 2104년 11월 |
| 18 | 다른 별로 떠나는 첫 탐사선이 발사됐다 | 2119년 11월 |

</details>

시드 하나의 결과라서 시드를 바꾸면 연도와 주민 수가 달라집니다. 해마다의 숫자는 [reel/RESULTS.md](reel/RESULTS.md)에 있습니다. 아래 명령은 내 PC의 결과가 저장본과 똑같은지 검사합니다.

```bash
node run.mjs --check
```

## 어떻게 돌아가나요

**에이전트 기반 모델(Agent-Based Model, ABM)** 입니다. 도시 전체를 공식 하나로 계산하지 않고, 주민 한 명 한 명에게 같은 규칙을 준 뒤 그 행동이 쌓여 도시의 결과가 나오게 합니다. 결혼 · 출생 · 사망처럼 확실하지 않은 일은 매달 확률로 정합니다(몬테카를로 방법).

한 달마다 아래를 반복합니다. 100년이면 1,200번입니다.

1. **일하고 만난다** · 일이 많으면 스트레스가 쌓이고, 외로울수록 사람을 더 자주 만납니다
2. **친해지고 결혼한다** · 성격이 비슷하면 친해지고, 안 만나면 멀어집니다
3. **태어나고 떠난다** · 부부에게 아이가 생기고, 60세부터 사망 확률이 올라갑니다
4. **연구가 쌓인다** · 주민이 불편해하는 분야로 연구가 더 많이 갑니다
5. **기술이 나온다** · 난이도를 넘으면 발명되고, 바뀐 삶으로 다음 달을 시작합니다

예를 들어 스트레스가 높으면 일 분야 연구가 늘고, 주 4일제가 나오면 한 달에 일하는 날이 21일에서 16일로 줄어 스트레스가 내려갑니다. 그러면 연구는 다른 분야로 옮겨 갑니다.

<details>
<summary><b>코드에 들어 있는 알고리즘 펼쳐 보기</b></summary>

<br/>

| 하는 일 | 알고리즘 |
|---|---|
| 같은 시드면 같은 결과 | Mulberry32 난수 생성기 |
| 나이가 들수록 사망 확률이 급하게 오름 | 곰퍼츠(Gompertz) 형태의 지수 함수 |
| 비슷한 사람끼리 친해짐 | 동질성(homophily): 성격 차이로 궁합 계산 |
| 만남이 부족하면 갑자기 외로워짐 | S자 곡선(힐 함수) |
| 감정이 서서히 변함 | 지수 평활: 매달 목표치에 조금씩 다가감 |
| 기술이 나오는 순서 | 선행 조건이 있는 기술 트리와 연구량 누적 |
| 같은 구 주민을 빨리 찾음 | 계수 정렬 |

`reel/mass.mjs`와 `reel/tech.mjs` 기준입니다. `starter/`는 같은 생각을 더 단순한 규칙으로 옮긴 것입니다.

</details>

## 내 서울 만들기

빈 폴더에서 코딩 AI를 열고 지시문 4개를 **순서대로** 붙여 넣습니다.

| 순서 | 지시문 | 생기는 것 |
|---|---|---|
| 1 | [주민 만들기](prompts/1-people.txt) | 성격과 감정이 다른 주민 1만 명 |
| 2 | [100년 돌리기](prompts/2-hundred-years.txt) | 만남 · 결혼 · 출생 · 이사 규칙과 자동 검사 |
| 3 | [기술 넣기](prompts/3-tech.txt) | 결과로 나오는 기술 8개 |
| 4 | [지도에서 재생하기](prompts/4-map.txt) | 25개 구를 불빛으로 보는 화면 |

이렇게 만들어진 결과물이 [`starter/`](starter)입니다. OpenAI Codex에서 차례대로 실행해 확인했습니다. AI가 코드를 매번 조금씩 다르게 쓰므로 주민 수와 연도는 달라집니다.

## 규칙 바꾸기

한 번에 하나만 바꾸고 앞 결과와 비교하면 무엇이 달라졌는지 보입니다.

| 바꾸고 싶은 것 | 방법 |
|---|---|
| 처음 주민 수 | `node run.mjs --people 3000` |
| 결혼 · 출생 · 이사 정도 | `reel/run.mjs`의 `MassWorld` 설정 |
| 기술 종류와 난이도 | `reel/tech.mjs`의 `TECH` |
| 작은 버전의 설정 | `starter/sim.mjs`의 `CONFIG`와 `TECH` |

## 막혔을 때

| 증상 | 할 일 |
|---|---|
| `node`를 찾을 수 없음 | Node.js를 설치하고 터미널을 새로 엽니다 |
| `칸이 모자라 … 막혔습니다` 안내 | 주민을 담는 자리가 다 찼습니다. `--slots 32`처럼 늘려 다시 돌립니다 |
| `starter` 화면에 주민이 없음 | `index.html`과 `result.js`가 같은 폴더에 있는지 보고, `node sim.mjs`를 실행합니다 |
| `--check`가 실패함 | 규칙을 바꿨다면 정상입니다. 저장본은 처음 규칙의 결과입니다 |

## 폴더

```text
motion/    2편 · 주민 이동 지도, 기술 심사, 결과 검증
agents/    주민별 학습과 조합을 따로 실험하는 버전
reel/      1편의 결과를 낸 엔진 (기술 18개)
starter/   지시문 4개로 만든 작은 버전 (기술 8개, 재생 화면)
prompts/   코딩 AI에 붙여 넣는 지시문
```

---

<div align="center">

직접 돌려 본 서울은 몇 명이 됐나요? 다음에 돌려 볼 것은 [@farfold.lab](https://www.instagram.com/farfold.lab/)에 올립니다.

<sub>맨 위 그림은 AI로 만들었습니다 · MIT License · <a href="https://farfold.kr">farfold.kr</a></sub>

</div>
