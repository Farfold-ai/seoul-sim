export const TECH = [
    { key: "aiDoctor", field: "health", cost: 2, needs: [], title: "AI 주치의가 동네 의원에 들어왔다", who: "의료 AI 연구실" },
    { key: "autoTaxi", field: "move", cost: 3, needs: [], title: "자율주행 택시가 서울 전역을 달리기 시작했다", who: "모빌리티 스타트업" },
    { key: "satNet", field: "city", cost: 3, needs: [], title: "한국형 저궤도 위성 인터넷이 개통됐다", who: "위성 개발팀" },
    { key: "fourDay", field: "work", cost: 5, needs: [], title: "업무 자동화로 주 4일제가 시작됐다", who: "업무 자동화 연구팀" },
    { key: "flying", field: "move", cost: 8, needs: ["autoTaxi"], title: "하늘을 나는 자동차가 한강 위를 날기 시작했다", who: "도심항공 연구소" },
    { key: "fusion", field: "energy", cost: 9, needs: [], title: "첫 핵융합 발전소가 전기를 보내기 시작했다", who: "핵융합 연구단" },
    { key: "moonBase", field: "space", cost: 10, needs: ["satNet"], title: "달 기지에 첫 서울 출신 주민이 도착했다", who: "우주 탐사단" },
    { key: "longevity", field: "health", cost: 14, needs: ["aiDoctor"], title: "노화 속도를 늦추는 치료가 건강보험에 들어갔다", who: "노화 연구소" },
    { key: "elevator", field: "space", cost: 14, needs: ["moonBase", "fusion"], title: "우주 엘리베이터 착공 소식이 들려왔다", who: "궤도 건설 컨소시엄" },
    { key: "mars", field: "space", cost: 20, needs: ["elevator"], title: "화성 정착촌으로 떠나는 첫 서울 이주민이 출발했다", who: "화성 이주 사업단" },
    { key: "climate", field: "energy", cost: 22, needs: ["fusion", "satNet"], title: "기후 조절 위성이 서울 하늘의 미세먼지를 걷어 냈다", who: "기후 공학팀" },
    { key: "bci", field: "social", cost: 26, needs: ["aiDoctor"], title: "생각만으로 글을 쓰는 뇌-컴퓨터 연결이 상용화됐다", who: "뇌과학 연구소" },
    { key: "farm", field: "city", cost: 26, needs: ["fusion"], title: "강남에 100층짜리 수직 농장이 문을 열었다", who: "도시농업 회사" },
    { key: "ageless", field: "health", cost: 40, needs: ["longevity"], title: "평균 수명 110세 시대가 열렸다", who: "장수 의학 연구단" },
    { key: "hyperloop", field: "move", cost: 40, needs: ["flying", "fusion"], title: "서울–부산 하이퍼루프가 16분 만에 달렸다", who: "진공 열차 개발팀" },
    { key: "orbit", field: "space", cost: 50, needs: ["elevator"], title: "궤도 호텔에서 첫 신혼여행 예약이 꽉 찼다", who: "우주 관광 회사" },
    { key: "seaCity", field: "city", cost: 55, needs: ["farm", "climate"], title: "서해 바다 위 떠 있는 도시에 첫 주민이 입주했다", who: "해상 도시 건설단" },
    { key: "star", field: "space", cost: 80, needs: ["mars", "fusion"], title: "다른 별로 떠나는 첫 탐사선이 발사됐다", who: "성간 탐사 위원회" },
];
const DEMAND = {
    health: (p) => 0.2 + p.old * 1.5 + p.sad * 0.6,
    move: (p) => 0.2 + p.stress * 0.6 + p.crowd * 0.3,
    work: (p) => 0.1 + p.stress,
    social: (p) => p.lonely,
    energy: (p) => 0.3 + p.crowd * 0.3,
    space: (p) => p.open * 0.6,
    city: (p) => 0.1 + p.crowd * 0.5,
};
export class Lab {
    progress = {};
    unlocked = new Set();
    share = {};
    /** 이번 달 연구량(rate)을 불편이 큰 분야에 나눠 붓고, 난이도를 넘은 기술을 돌려준다 */
    month(rate, pain) {
        const open = new Map(); // 분야마다 지금 연구할 수 있는 가장 쉬운 기술
        for (const t of TECH)
            if (!this.unlocked.has(t.key) && t.needs.every((k) => this.unlocked.has(k)) && !(open.get(t.field)?.cost <= t.cost))
                open.set(t.field, t);
        let sum = 0;
        for (const f of open.keys())
            sum += DEMAND[f](pain);
        const done = [];
        this.share = {};
        for (const [f, t] of open) {
            const s = DEMAND[f](pain) / (sum || 1);
            this.share[f] = s;
            if ((this.progress[t.key] = (this.progress[t.key] ?? 0) + rate * s) >= t.cost) {
                this.unlocked.add(t.key);
                done.push(t);
            }
        }
        return done;
    }
}
/** 한 달 연구량: 연구하는 주민(20–64세 회사원 · 프리랜서 중 호기심 많은 사람) 비율 × 덜 지친 정도 × 쌓인 기술. 기준 해마다 약 3 */
export const researchRate = (researchShare, avgStress, unlocked, speed) => speed * (researchShare / 0.18) * (1 - avgStress / 200) * (1 + 0.04 * unlocked) * 3 / 12;
// 자체 점검: 연도 없이도 불편이 큰 분야가 먼저 열린다
if (globalThis.process?.argv?.includes("--selftest-tech")) {
    const a = new Lab(), b = new Lab(), calm = { stress: 0.1, lonely: 0.1, sad: 0.1, old: 0.1, open: 0.5, crowd: 0 };
    let ya = 0, yb = 0;
    for (let m = 1; m <= 600 && !(ya && yb); m++) {
        if (!ya && a.month(0.25, { ...calm, stress: 0.9 }).some((t) => t.key === "fourDay"))
            ya = m;
        if (!yb && b.month(0.25, calm).some((t) => t.key === "fourDay"))
            yb = m;
    }
    console.assert(ya > 0 && ya < yb, "스트레스가 크면 주 4일제가 더 빨리 나와야 한다", ya, yb);
    console.log("tech selftest", ya < yb ? "OK" : "FAIL", { 스트레스_높음_달: ya, 스트레스_낮음_달: yb });
}
