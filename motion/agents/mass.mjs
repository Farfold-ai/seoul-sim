// 서울 시뮬레이션 엔진: 성격 · 감정 · 만남 · 연애 · 결혼 · 출산 · 수명 · 연구를 한 달 단위로 계산한다.
// 주민 한 명 = 타입 배열의 한 칸. 칸 수는 처음 주민 × slots(기본 16)이고, 다 차면 출생 · 유입이 막혀 capped에 센다.
// 같은 시드 + 같은 가정이면 같은 결과. LLM 호출 없음.
import { Lab, researchRate } from "../research/tech.mjs";
const SUR = "김이박최정강조윤장임한오서신권황안송류홍".split("");
const GIV = ["민준", "서연", "도윤", "지우", "하준", "서윤", "은우", "하은", "시우", "지아", "주원", "수아", "유준", "채원", "지호", "다은", "이안", "예린", "선우", "소율", "건우", "유나", "현우", "민서"];
const D = 25, K = 8; // 구 25개, 주민마다 친구 칸 8개
const KID = 0, STU = 1, OFF = 2, SELF = 3, FREE = 4, NOJOB = 5, RET = 6;
function rng(seed) {
    let a = seed >>> 0;
    return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const spark = (a, b) => (Math.imul(Math.min(a, b) * 73856093 ^ Math.max(a, b) * 19349663, 0x9e3779b1) >>> 0) % 100 < 15;
const cl = (v) => (v < 0 ? 0 : v > 100 ? 100 : v);
export class MassWorld {
    sc;
    r;
    C;
    n = 0;
    m = 0;
    startYear = 2026;
    lab = new Lab();
    pop0;
    age;
    open;
    cons;
    extra;
    agree;
    neuro;
    joy;
    sad;
    anger;
    lone;
    stress;
    pfr;
    cont;
    alive;
    sex;
    dist;
    job;
    status;
    partner;
    since;
    fid;
    fv;
    events = []; journal=[]; first=[];
    rows = [];
    heroes = [];
    y = { births: 0, deaths: 0, inflow: 0, marriages: 0, breakups: 0, capped: 0 };
    dStart = new Int32Array(D + 1);
    dIds;
    constructor(sc) {
        this.sc = sc;
        this.r = rng(sc.seed);
        this.pop0 = sc.population;
        const C = this.C = sc.population * (sc.slots ?? 16) + 64, F = () => new Float32Array(C);
        this.age = F();
        this.open = F();
        this.cons = F();
        this.extra = F();
        this.agree = F();
        this.neuro = F();
        this.joy = F();
        this.sad = F();
        this.anger = F();
        this.lone = F();
        this.stress = F();
        this.pfr = F();
        this.cont = F();
        this.alive = new Uint8Array(C);
        this.sex = new Uint8Array(C);
        this.dist = new Uint8Array(C);
        this.job = new Uint8Array(C);
        this.status = new Uint8Array(C);
        this.partner = new Int32Array(C).fill(-1);
        this.since = new Int32Array(C);
        this.fid = new Int32Array(C * K).fill(-1);
        this.fv = new Int16Array(C * K);
        this.dIds = new Int32Array(C);
        for (let i = 0; i < sc.population; i++)
            this.spawn(18 + Math.floor(this.r() * 55), -1);
        this.event(`AI 서울이 열렸습니다. 주민 ${sc.population.toLocaleString()}명`, "world");
    }
    get year() { return this.startYear + Math.floor(this.m / 12); }
    has(k) { return this.lab.unlocked.has(k); }
    name(i) { return SUR[i % SUR.length] + GIV[Math.floor(i / SUR.length) % GIV.length]; }
    mood(i) { return cl(40 + this.joy[i] * 0.7 - this.sad[i] * 0.4 - this.anger[i] * 0.3 - this.lone[i] * 0.3 - this.stress[i] * 0.3); }
    event(text, kind) { this.events.push({ year: this.year, month: (this.m % 12) + 1, text, kind }); }
    spawn(age, mom) {
        if (this.n >= this.C) {
            this.y.capped++;
            return -1;
        }
        const r = this.r, i = this.n++, t = (m) => cl(m * 100 + (r() - 0.5) * 70) / 100;
        this.age[i] = age;
        this.alive[i] = 1;
        this.sex[i] = r() < 0.5 ? 0 : 1;
        this.dist[i] = mom >= 0 ? this.dist[mom] : Math.floor(r() * D);
        this.open[i] = t(0.5);
        this.cons[i] = t(0.5);
        this.extra[i] = t(this.sc.extraversion);
        this.agree[i] = t(0.55);
        this.neuro[i] = t(this.sc.volatility);
        this.joy[i] = 50;
        this.sad[i] = 20;
        this.anger[i] = 10;
        this.lone[i] = 40;
        this.stress[i] = 30;
        this.assignJob(i);
        return i;
    }
    assignJob(i) {
        const a = this.age[i];
        if (a < 7)
            this.job[i] = KID;
        else if (a < 19)
            this.job[i] = STU;
        else if (a >= 65)
            this.job[i] = RET;
        else {
            const x = this.r();
            this.job[i] = x < 0.62 ? OFF : x < 0.8 ? SELF : x < 0.92 ? FREE : NOJOB;
        }
    }
    compat(a, b) {
        return 1 - (Math.abs(this.open[a] - this.open[b]) + Math.abs(this.agree[a] - this.agree[b]) + Math.abs(this.cons[a] - this.cons[b])) / 3;
    }
    slot(a, b) { for (let k = a * K; k < a * K + K; k++)
        if (this.fid[k] === b)
            return k; return -1; }
    setFr(a, b, v) {
        for (const [x, y] of [[a, b], [b, a]]) {
            let k = this.slot(x, y);
            if (k < 0) {
                k = x * K;
                for (let q = x * K; q < x * K + K; q++)
                    if (this.fid[q] < 0 || Math.abs(this.fv[q]) < Math.abs(this.fv[k]))
                        k = q;
                this.fid[k] = y;
            }
            this.fv[k] = v;
        }
    }
    single(i) { const p = this.partner[i]; this.status[i] = 0; this.partner[i] = -1; if (p >= 0 && this.partner[p] === i) {
        this.status[p] = 0;
        this.partner[p] = -1;
    } }
    /** 한 달 진행 */
    month() {
        const r = this.r, sc = this.sc, N = this.n, A = this;
        const {relief,contact,life}=this.lab.effects;
        // 구별 주민 목록(낯선 사람 고르기용, 계수 정렬)
        const cnt = new Int32Array(D + 1);
        for (let i = 0; i < N; i++)
            if (A.alive[i] && A.age[i] >= 7)
                cnt[A.loc[i] + 1]++;
        for (let d = 0; d < D; d++)
            cnt[d + 1] += cnt[d];
        this.dStart.set(cnt);
        const pos = cnt.slice();
        for (let i = 0; i < N; i++)
            if (A.alive[i] && A.age[i] >= 7)
                A.dIds[pos[A.loc[i]]++] = i;
        A.cont.fill(0, 0, N);
        // 1) 일 · 스트레스 · 만남
        for (let i = 0; i < N; i++) {
            if (!A.alive[i] || A.age[i] < 7)
                continue;
            const j0 = A.job[i], working = j0 === STU || j0 === OFF || j0 === SELF, n = A.neuro[i];
            const action = this.action[i];
            const target = cl((working ? -20 + 30 * (0.5 + sc.workload) * (0.6 + n) - relief : 0) + (action===0?-6:action===2?4:0));
            A.stress[i] += (target - A.stress[i]) * 0.6;
            const outings = (3 + 9 * A.extra[i] + 6 * A.lone[i] / 100) * (A.stress[i] > 70 ? 0.7 : 1) * (action===1?1.3:0.9)*(1+contact);
            const talks = outings * 1.2, k = Math.min(4, Math.max(1, Math.round(talks))), w = talks / k;
            for (let t = 0; t < k; t++) {
                let b = -1;
                if (r() < 0.6) {
                    const q = i * K + Math.floor(r() * K);
                    if (A.fid[q] >= 0 && A.fv[q] > 0 && A.loc[A.fid[q]]===A.loc[i])
                        b = A.fid[q];
                }
                if (b < 0) {
                    const lo = this.dStart[A.loc[i]], hi = this.dStart[A.loc[i] + 1];
                    b = A.dIds[lo + Math.floor(r() * (hi - lo))];
                }
                if (b === i || !A.alive[b])
                    continue;
                if(A.loc[i]!==A.loc[b])throw Error('remote encounter')
                A.encounters++;
                if(A.tracked?.size && spark(i,b)){
                    const key=Math.min(i,b)*A.C+Math.max(i,b);
                    if(A.tracked.delete(key))A.first.push([this.m,'meet',i,b,A.loc[i]]);
                }
                const comp = this.compat(i, b), warm = comp * 0.6 + A.agree[b] * 0.4 + (this.mood(b) - 50) / 200;
                const fight = A.anger[i] > 60 && A.neuro[b] > 0.6 && r() < 0.35;
                const delta = fight ? -12 : Math.round((warm - 0.55) * 12 + (r() - 0.5) * 6);
                const s0 = this.slot(i, b), fr = Math.max(-100, Math.min(100, (s0 < 0 ? 0 : A.fv[s0]) + delta * w));
                this.setFr(i, b, Math.round(fr));
                if (fight) {
                    A.anger[i] += 10 * w;
                    A.anger[b] += 15 * w;
                    A.sad[b] += 8 * w;
                }
                else {
                    const g = w * Math.max(0, 2 + delta / 3);
                    A.cont[i] += g;
                    A.cont[b] += g;
                    A.joy[i] += 2 * w;
                    A.joy[b] += w;
                }
                if (!fight && fr > 85 && A.status[i] === 0 && A.status[b] === 0 && A.sex[i] !== A.sex[b] && A.age[i] >= 20 && A.age[b] >= 20
                    && Math.abs(A.age[i] - A.age[b]) < 12 && spark(i, b) && r() < (0.01 + comp * 0.02) * w) {
                    A.status[i] = A.status[b] = 1;
                    A.partner[i] = b;
                    A.partner[b] = i;
                    A.since[i] = A.since[b] = this.m;
                    A.journal.push([this.m,'date',i,b,A.loc[i],fr]);
                    A.pfr[i] = A.pfr[b] = fr;
                }
            }
        }
        // 2) 연애 · 결혼 · 감정 · 나이 · 출생 · 사망 · 연구용 평균
        let nA = 0, sS = 0, sL = 0, sD = 0, sO = 0, sOld = 0, res = 0;
        for (let i = 0; i < N; i++) {
            if (!A.alive[i])
                continue;
            const p = A.partner[i];
            if (A.status[i] === 1 && p > i && A.alive[p]) { // 데이트(한 쌍에 한 번): 한 달 약 9번
                const dates = A.loc[i]===A.loc[p]?9:4, fr = A.pfr[i] + dates * ((this.compat(i, p) > 0.6 ? 3 : -2) - (A.anger[i] > 60 || A.anger[p] > 60 ? 6 : 0));
                A.pfr[i] = A.pfr[p] = Math.min(100, fr);
                A.cont[i] += 8 * dates;
                A.cont[p] += 8 * dates;
                if (fr < 40) {
                    this.single(i);
                    A.sad[i] += 30;
                    A.sad[p] += 30;
                    this.y.breakups++; A.journal.push([this.m,'split',i,p]);
                }
                else if (this.m - A.since[i] >= 12 && fr > 90 && r() < 1 - Math.pow(1 - (0.004 + sc.marriage * 0.02), dates)) {
                    A.status[i] = A.status[p] = 2;
                    A.since[i] = A.since[p] = this.m;
                    A.journal.push([this.m,'marry',i,p,A.dist[i],A.dist[p]]);
                    A.dist[p] = A.dist[i];
                    this.y.marriages++;
                }
            }
            if (A.status[i] === 2)
                A.cont[i] += 20;
            if (A.age[i] >= 7) {
                const need = (A.status[i] === 2 ? 0.28 : 1) * (1.2 - A.extra[i]), lt = 100 / (1 + Math.pow(A.cont[i] / (89 * need), 3.4)); // 만남이 필요보다 적으면 가파르게 외로워진다(상세 엔진처럼 두 무리로 갈림)
                A.lone[i] += 0.5 * (lt - A.lone[i]);
                const st = A.lone[i] > 70 ? 25 + 60 * (0.5 + A.neuro[i]) * (A.lone[i] - 70) / 30 : 25;
                A.sad[i] = cl(A.sad[i] + 0.4 * (st - A.sad[i]));
                A.anger[i] = cl(A.anger[i] * 0.3);
                A.joy[i] = cl(A.joy[i] + 0.5 * (25 + Math.min(15, A.cont[i] * 0.1) + (A.status[i] ? 8 : 0) - A.stress[i] * 0.25 - A.joy[i]));
            }
            const before = Math.floor(A.age[i]);
            A.age[i] += 1 / 12;
            const now = Math.floor(A.age[i]);
            if (now !== before && (now === 7 || now === 19 || now === 65))
                this.assignJob(i);
            if (A.job[i] === OFF && A.stress[i] > 88 && A.cons[i] < 0.5 && r() < 0.2)
                A.job[i] = NOJOB;
            else if (A.job[i] === NOJOB && r() < 0.26)
                this.assignJob(i);
            if (A.status[i] === 2 && A.sex[i] === 0 && A.age[i] < 42 && p >= 0 && r() < 1 - Math.pow(1 - sc.birth * 0.0012 * (this.mood(i) / 50), 30)) {
                if (this.spawn(0, i) >= 0){
                    this.y.births++; A.journal.push([this.m,'birth',i,p,this.n-1,A.dist[i]]);
                }
            }
            const dr = A.age[i] < 60 ? 0.00002 : Math.exp((A.age[i] - 95 - life) / 8) / 365;
            if (r() < 1 - Math.pow(1 - Math.min(1, dr), 30)) {
                A.journal.push([this.m,'death',i]);
                A.alive[i] = 0;
                this.y.deaths++;
                if (p >= 0) {
                    A.sad[p] = cl(A.sad[p] + 50);
                    this.single(i);
                }
                continue;
            }
            nA++;
            sS += A.stress[i];
            sL += A.lone[i];
            sD += A.sad[i];
            sO += A.open[i];
            if (A.age[i] >= 60)
                sOld++;
            if (A.action[i]===2 && A.age[i] >= 20 && A.age[i] < 65)
                res++;
        }
        // 친분은 만나지 않으면 옅어진다
        for (let q = 0; q < N * K; q++)
            if (A.fid[q] >= 0) {
                const v = A.fv[q];
                if (v <= 2)
                    A.fid[q] = -1;
                else
                    A.fv[q] = v - (v > 0 ? 2 : 0);
            }
        // 발명: 연도표 없이 주민 불편과 연구량으로
        const n = Math.max(1, nA), pain = { stress: sS / n / 100, lonely: sL / n / 100, sad: sD / n / 100, old: sOld / n, open: sO / n, crowd: Math.max(0, n / this.pop0 - 1) };
        this.lastPain=pain;
        this.research={res,n,stress:sS/n,prior:this.lab.unlocked.size}
        for (const t of this.lab.month(researchRate(res / n, sS / n, this.lab.unlocked.size, sc.tech), pain,this))
            this.invent(t);
        this.m++;
        if (this.m % 12 === 0)
            this.newYear();
    }
    invent(t) {
        this.events.push({year:this.year,month:this.m%12+1,key:t.key,title:t.title,kind:'tech',contributor:this.lab.lead[t.key]});
    }
    newYear() {
        const A = this, r = this.r, N = this.n;
        let alive = 0;
        for (let i = 0; i < N; i++)
            alive += A.alive[i];
        const inflow = Math.round(alive * 0.03 * this.sc.migration * (1 + Math.min(18,this.lab.unlocked.size) * 0.04) * (0.8 + r() * 0.4));
        for (let k = 0; k < inflow; k++)
            if (this.spawn(22 + Math.floor(r() * 14), -1) >= 0)
                 {this.y.inflow++; this.journal.push([this.m-1,'arrival',this.n-1,this.dist[this.n-1]]);}
        let al = 0, mar = 0, dat = 0, kids = 0, old = 0, sL = 0, sH = 0, sS = 0, hi = 0, fr = 0;
        for (let i = 0; i < this.n; i++) {
            if (!A.alive[i])
                continue;
            al++;
            if (A.status[i] === 2)
                mar++;
            else if (A.status[i] === 1)
                dat++;
            if (A.age[i] < 7)
                kids++;
            if (A.age[i] >= 65)
                old++;
            sL += A.lone[i];
            sH += this.mood(i);
            sS += A.stress[i];
            if (A.lone[i] > 70)
                hi++;
            for (let q = i * K; q < i * K + K; q++)
                if (A.fid[q] >= 0 && A.fv[q] >= 60)
                    fr++;
        }
        const n = Math.max(1, al);
        this.rows.push({ year: this.year, alive: al, married: mar, dating: dat, kids, old, ...this.y, lonely: +(sL / n).toFixed(1), happy: +(sH / n).toFixed(1),
            stress: +(sS / n).toFixed(1), lonelyHigh: +(hi / n * 100).toFixed(1), friends: +(fr / n).toFixed(2) });
        this.y = { births: 0, deaths: 0, inflow: 0, marriages: 0, breakups: 0, capped: 0 };
    }
}
