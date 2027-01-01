import assert from 'node:assert/strict';
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';
import { performance } from 'node:perf_hooks';

export const CONFIG = Object.freeze({
  seed: 7,
  population: 10000,
  startYear: 2026,
  years: 100,
  immigrationRate: 0.02, // 매년 초기 인구의 2%, 22~35세가 유입된다.
  friendshipDecay: 2,
  datingThreshold: 60,
  datingChance: 0.12,
  marriageChance: 0.08,
  birthChance: 0.012, // 두 배우자가 20~45세일 때 부부당 월별 확률
});

export const TECH = Object.freeze([
  { name: 'AI 주치의', field: '건강', difficulty: 2, prerequisites: [] },
  { name: '자율주행 택시', field: '이동', difficulty: 3, prerequisites: [] },
  { name: '위성 인터넷', field: '도시', difficulty: 3, prerequisites: [] },
  { name: '주 4일제', field: '일', difficulty: 5, prerequisites: [] },
  { name: '하늘을 나는 자동차', field: '이동', difficulty: 8, prerequisites: ['자율주행 택시'] },
  { name: '핵융합 발전소', field: '에너지', difficulty: 9, prerequisites: [] },
  { name: '달 기지', field: '우주', difficulty: 10, prerequisites: ['위성 인터넷'] },
  { name: '노화 늦추는 치료', field: '건강', difficulty: 14, prerequisites: ['AI 주치의'] },
].map((tech) => Object.freeze({ ...tech, prerequisites: Object.freeze(tech.prerequisites) })));

function researchProfile(residents) {
  let capacity = 0;
  let stress = 0;
  let seniors = 0;
  for (const resident of residents) {
    stress += resident.emotions.스트레스 / 100;
    if (resident.ageMonths >= 60 * 12) seniors++;
    if (resident.ageMonths >= 20 * 12 && resident.ageMonths < 65 * 12) {
      capacity += resident.personality.호기심 * (1 - resident.emotions.스트레스 / 100);
    }
  }
  const averageStress = residents.length ? stress / residents.length : 0;
  const seniorShare = residents.length ? seniors / residents.length : 0;
  return {
    // 연구 가능 주민 8천 명, 호기심 0.5, 스트레스 50이면 도시 전체가 연 난이도 3을 연구한다.
    amount: (3 / 12) * capacity / 2000,
    weights: { 건강: 1 + 4 * seniorShare, 이동: 1 + 4 * averageStress,
      일: 1 + 4 * averageStress, 도시: 1, 에너지: 1, 우주: 1 },
  };
}

function advanceResearch(progress, discovered, profile, year, month) {
  // 월초에 선행 조건을 만족한 후보만 연구한다. 새로 열린 후보는 다음 달부터 시작한다.
  const eligible = TECH.filter((tech) => !discovered.has(tech.name)
    && tech.prerequisites.every((name) => discovered.has(name)));
  const fields = new Map();
  for (const tech of eligible) fields.set(tech.field, (fields.get(tech.field) ?? 0) + 1);
  const totalWeight = [...fields.keys()].reduce((sum, field) => sum + profile.weights[field], 0);
  const inventions = [];
  for (const tech of eligible) {
    // 분야별로 먼저 배분하고, 같은 분야의 후보끼리 나눈다.
    const share = profile.amount * profile.weights[tech.field] / totalWeight / fields.get(tech.field);
    const accumulated = (progress.get(tech.name) ?? 0) + share;
    progress.set(tech.name, accumulated);
    if (accumulated >= tech.difficulty) {
      discovered.add(tech.name);
      inventions.push({ name: tech.name, field: tech.field, year, month });
    }
  }
  return inventions;
}

function technologyEffects(discovered) {
  return {
    workDays: discovered.has('주 4일제') ? 16 : 21,
    agingDelayYears: discovered.has('노화 늦추는 치료') ? 6 : 0,
  };
}

function workStressTarget(resident, workDays) {
  const employed = resident.ageMonths >= 20 * 12 && resident.ageMonths < 65 * 12
    && ['회사원', '자영업', '프리랜서'].includes(resident.job);
  return employed ? 30 * workDays / 21 : 30;
}

const DISTRICTS = Object.freeze([
  '종로구', '중구', '용산구', '성동구', '광진구',
  '동대문구', '중랑구', '성북구', '강북구', '도봉구',
  '노원구', '은평구', '서대문구', '마포구', '양천구',
  '강서구', '구로구', '금천구', '영등포구', '동작구',
  '관악구', '서초구', '강남구', '송파구', '강동구',
]);
const GENDERS = Object.freeze(['여성', '남성']);
const JOBS = Object.freeze(['회사원', '자영업', '프리랜서', '무직', '은퇴']);
const PERSONALITY_KEYS = Object.freeze(['호기심', '성실', '외향', '친절', '예민']);
const EMOTION_KEYS = Object.freeze(['기쁨', '슬픔', '외로움', '스트레스']);
const clamp = (value) => Math.max(0, Math.min(100, value));

// 모든 무작위 선택은 실행별로 독립적인 Mulberry32에서 나온다.
function createRandom(seed) {
  let state = seed >>> 0;
  return function random() {
    state = (state + 0x6D2B79F5) >>> 0;
    let value = Math.imul(state ^ (state >>> 15), state | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
}

// 연간 위험을 월별 위험으로 변환한다. 60세 이후 8년마다 위험이 2배.
function deathProbability(ageMonths, agingDelayYears = 0) {
  const age = ageMonths / 12 - agingDelayYears;
  const annualRisk = age < 60 ? 0.001 : Math.min(0.95, 0.006 * 2 ** ((age - 60) / 8));
  return 1 - (1 - annualRisk) ** (1 / 12);
}

function friendshipScore(edge, month, decay) {
  // 만난 달에는 감소하지 않는다. 그 뒤 만나지 않은 달마다 감소한다.
  return Math.max(0, edge.strength - decay * Math.max(0, month - edge.lastMet - 1));
}

function similarity(a, b) {
  let difference = 0;
  for (const key of PERSONALITY_KEYS) difference += Math.abs(a.personality[key] - b.personality[key]);
  return 1 - difference / PERSONALITY_KEYS.length;
}

function canDate(a, b, score, threshold) {
  return a.alive && b.alive && a !== b && a.ageMonths >= 240 && b.ageMonths >= 240
    && !a.partner && !b.partner && score >= threshold;
}

function canMarry(resident, month) {
  return resident.partner?.alive && !resident.married && month - resident.datingSince > 12;
}

export function simulate(overrides = {}) {
  const config = { ...CONFIG, ...overrides };
  for (const key of ['population', 'years', 'startYear', 'seed']) {
    assert(Number.isSafeInteger(config[key]) && config[key] >= 0, key + ' must be a nonnegative integer');
  }
  for (const key of ['immigrationRate', 'datingChance', 'marriageChance', 'birthChance']) {
    assert(Number.isFinite(config[key]) && config[key] >= 0 && config[key] <= 1, 'Invalid ' + key);
  }
  assert(Number.isFinite(config.friendshipDecay) && config.friendshipDecay > 0);
  assert(Number.isFinite(config.datingThreshold) && config.datingThreshold >= 0 && config.datingThreshold <= 100);
  const random = createRandom(config.seed);
  const integer = (min, max) => min + Math.floor(random() * (max - min + 1));
  const pick = (array) => array[integer(0, array.length - 1)];
  // 상한이나 빈자리 검사가 없는 가변 길이 배열. 사망 시에는 끝 원소로 빈칸을 채운다.
  const residents = [];
  const districts = DISTRICTS.map(() => []);
  const annual = [];
  const researchProgress = new Map();
  const discovered = new Set();
  const inventions = [];
  // 한 달 나이마다 같은 사망 확률을 반복 계산하지 않는다.
  const deathRisks = Float64Array.from({ length: 73 * 12 + config.years * 12 + 1 },
    (_, ageMonths) => deathProbability(ageMonths));
  let nextId = 1;

  function addResident(ageMonths, districtIndex = integer(0, DISTRICTS.length - 1)) {
    const resident = {
      id: nextId++,
      ageMonths,
      age: ageMonths / 12,
      district: DISTRICTS[districtIndex],
      districtIndex,
      districtSlot: districts[districtIndex].length,
      gender: pick(GENDERS),
      job: ageMonths < 216 ? '학생' : pick(JOBS),
      personality: Object.fromEntries(PERSONALITY_KEYS.map((key) => [key, integer(0, 1000) / 1000])),
      emotions: Object.fromEntries(EMOTION_KEYS.map((key) => [key, integer(0, 100)])),
      alive: true,
      contacts: [],
      contactById: new Map(),
      partner: null,
      married: false,
      datingSince: -1,
      lastBirth: -Infinity,
      metThisMonth: false,
    };
    residents.push(resident);
    districts[districtIndex].push(resident);
    return resident;
  }

  for (let i = 0; i < config.population; i++) addResident(integer(18, 72) * 12);

  function removeResident(index) {
    const resident = residents[index];
    resident.alive = false;
    if (resident.partner) {
      const partner = resident.partner;
      partner.partner = null;
      partner.married = false;
      partner.datingSince = -1;
      partner.emotions.슬픔 = clamp(partner.emotions.슬픔 + 35);
      partner.emotions.스트레스 = clamp(partner.emotions.스트레스 + 20);
      resident.partner = null;
    }
    resident.contacts.length = 0;
    resident.contactById.clear();
    const district = districts[resident.districtIndex];
    const lastNeighbor = district.pop();
    if (lastNeighbor !== resident) {
      district[resident.districtSlot] = lastNeighbor;
      lastNeighbor.districtSlot = resident.districtSlot;
    }
    const lastResident = residents.pop();
    if (lastResident !== resident) residents[index] = lastResident;
  }

  function meet(a, b, month) {
    if (!b || a === b || !b.alive) return;
    let edge = a.contactById.get(b.id);
    if (!edge) {
      edge = { a, b, strength: 0, lastMet: month, likeness: similarity(a, b) };
      a.contacts.push(edge);
      b.contacts.push(edge);
      a.contactById.set(b.id, edge);
      b.contactById.set(a.id, edge);
    }
    const likeness = edge.likeness;
    const gain = likeness >= 0.65 ? 12 + 12 * likeness : -4;
    edge.strength = clamp(friendshipScore(edge, month, config.friendshipDecay) + gain);
    edge.lastMet = month;
    a.metThisMonth = b.metThisMonth = true;
    for (const person of [a, b]) {
      person.emotions.외로움 = clamp(person.emotions.외로움 - 5);
      person.emotions.기쁨 = clamp(person.emotions.기쁨 + (likeness >= 0.65 ? 2 : -1));
      person.emotions.스트레스 = clamp(person.emotions.스트레스 + (likeness >= 0.65 ? -1 : 2));
    }
    if (canDate(a, b, edge.strength, config.datingThreshold) && random() < config.datingChance) {
      a.partner = b;
      b.partner = a;
      a.datingSince = b.datingSince = month;
    }
  }

  for (let yearIndex = 0; yearIndex < config.years; yearIndex++) {
    const row = {
      year: config.startYear + yearIndex,
      population: 0,
      births: 0,
      deaths: 0,
      immigrants: 0,
      marriages: 0,
      averageJoy: 0,
      averageStress: 0,
      workDays: 21,
      agingDelayYears: 0,
    };
    for (let monthInYear = 0; monthInYear < 12; monthInYear++) {
      const month = yearIndex * 12 + monthInYear;
      // 월말 발명의 효과는 다음 달부터 적용한다. 연간 행에는 12월에 적용된 값을 기록한다.
      const { workDays, agingDelayYears } = technologyEffects(discovered);
      row.workDays = workDays;
      row.agingDelayYears = agingDelayYears;
      // 월초: 나이 증가 → 사망 → 1월 유입 → 만남 → 결혼/출생 → 감정 변화 → 연구.
      for (let i = residents.length - 1; i >= 0; i--) {
        const resident = residents[i];
        resident.ageMonths++;
        resident.age = resident.ageMonths / 12;
        resident.metThisMonth = false;
        const riskAgeMonths = Math.max(0, resident.ageMonths - agingDelayYears * 12);
        if (random() < deathRisks[riskAgeMonths]) {
          removeResident(i);
          row.deaths++;
        }
      }
      if (monthInYear === 0) {
        row.immigrants = Math.round(config.population * config.immigrationRate);
        for (let i = 0; i < row.immigrants; i++) addResident(integer(22 * 12, 36 * 12 - 1));
      }

      // 친분 점수는 조회 시 월별 감쇠를 적용하고, 끊긴 연락처의 메모리 정리는 연 1회 한다.
      // 전체 주민 쌍이나 모든 친분을 매달 순회하지 않는다.
      if (monthInYear === 0) {
        for (const resident of residents) {
          const contacts = resident.contacts;
          for (let i = contacts.length - 1; i >= 0; i--) {
            const edge = contacts[i];
            if (!edge.a.alive || !edge.b.alive || friendshipScore(edge, month, config.friendshipDecay) <= 0) {
              resident.contactById.delete(edge.a === resident ? edge.b.id : edge.a.id);
              contacts[i] = contacts[contacts.length - 1];
              contacts.pop();
            }
          }
        }
      }
      for (const resident of residents) {
        const neighbors = districts[resident.districtIndex];
        if (neighbors.length < 2) continue;
        // 월별로 먼저 만남을 청할 확률. 상대에게 선택되어 추가로 만날 수도 있다.
        const meetingChance = 0.1 + 0.6 * resident.personality.외향 + 0.3 * resident.emotions.외로움 / 100;
        if (random() >= meetingChance) continue;
        let other;
        if (resident.contacts.length && random() < 0.7) {
          const edge = pick(resident.contacts);
          other = edge.a === resident ? edge.b : edge.a;
        }
        if (!other || !other.alive) {
          // 자신을 제외한 구 주민을 균등하게 고른다.
          let slot = integer(0, neighbors.length - 2);
          if (slot >= resident.districtSlot) slot++;
          other = neighbors[slot];
        }
        meet(resident, other, month);
      }

      // 부부/연인은 작은 ID 쪽에서 한 번만 처리한다. 신생아는 다음 달부터 만남에 참여한다.
      const beforeBirths = residents.length;
      for (let i = 0; i < beforeBirths; i++) {
        const resident = residents[i];
        const partner = resident.partner;
        if (!partner || resident.id > partner.id) continue;
        if (canMarry(resident, month) && random() < config.marriageChance) {
          resident.married = partner.married = true;
          row.marriages++;
        }
        // 성별에 관계없이 부부의 출생 사건을 모델링하는 가상 규칙이다.
        if (resident.married && resident.ageMonths >= 240 && resident.ageMonths < 552
          && partner.ageMonths >= 240 && partner.ageMonths < 552
          && month - Math.max(resident.lastBirth, partner.lastBirth) >= 12
          && random() < config.birthChance) {
          addResident(0, resident.districtIndex);
          resident.lastBirth = partner.lastBirth = month;
          row.births++;
        }
      }
      for (const resident of residents) {
        const emotions = resident.emotions;
        emotions.외로움 = clamp(emotions.외로움 + (resident.metThisMonth ? 0.5 : 3));
        emotions.기쁨 = clamp(emotions.기쁨 + (50 - emotions.기쁨) * 0.04
          + (resident.partner ? 0.6 : 0) - emotions.외로움 * 0.012);
        emotions.스트레스 = clamp(emotions.스트레스 + (workStressTarget(resident, workDays) - emotions.스트레스) * 0.04
          + emotions.외로움 * 0.01 - (resident.partner ? 0.3 : 0));
        emotions.슬픔 = clamp(emotions.슬픔 + (emotions.외로움 * 0.5 - emotions.슬픔) * 0.04);
      }
      if (discovered.size < TECH.length) {
        inventions.push(...advanceResearch(researchProgress, discovered, researchProfile(residents),
          row.year, monthInYear + 1));
      }
    }
    row.population = residents.length;
    // 연말 생존 주민을 구별로 집계한다. 난수를 사용하지 않아 기존 결과를 유지한다.
    row.districtPopulations = Object.fromEntries(
      DISTRICTS.map((name, index) => [name, districts[index].length]));
    for (const resident of residents) {
      row.averageJoy += resident.emotions.기쁨;
      row.averageStress += resident.emotions.스트레스;
    }
    // 감정 평균은 매년 12월 말 생존 주민 기준. 빈 도시의 평균은 0으로 기록한다.
    row.averageJoy = residents.length ? Number((row.averageJoy / residents.length).toFixed(4)) : 0;
    row.averageStress = residents.length ? Number((row.averageStress / residents.length).toFixed(4)) : 0;
    annual.push(row);
  }
  return { config, initialPopulation: config.population, annual, inventions };
}

function checkInventions(result) {
  const seen = new Map();
  let previousMonth = -1;
  for (const invention of result.inventions) {
    const tech = TECH.find((candidate) => candidate.name === invention.name);
    assert(tech, '알 수 없는 기술: ' + invention.name);
    assert(!seen.has(tech.name), '중복 발명: ' + tech.name);
    assert.equal(invention.field, tech.field);
    assert(Number.isInteger(invention.year) && invention.year >= result.config.startYear
      && invention.year < result.config.startYear + result.config.years);
    assert(Number.isInteger(invention.month) && invention.month >= 1 && invention.month <= 12);
    const month = (invention.year - result.config.startYear) * 12 + invention.month - 1;
    assert(month >= previousMonth, '발명 기록의 시간 순서 오류');
    for (const prerequisite of tech.prerequisites) {
      assert(seen.has(prerequisite) && seen.get(prerequisite) < month,
        tech.name + ': 필요한 기술보다 먼저 나왔습니다: ' + prerequisite);
    }
    seen.set(tech.name, month);
    previousMonth = month;
  }
}

function checkAccounting(result) {
  let previous = result.initialPopulation;
  assert.equal(result.annual.length, result.config.years);
  for (const row of result.annual) {
    assert.equal(previous + row.births + row.immigrants - row.deaths, row.population,
      row.year + ': 인구 수지 불일치');
    for (const key of ['population', 'births', 'deaths', 'immigrants', 'marriages']) {
      assert(Number.isSafeInteger(row[key]) && row[key] >= 0, row.year + ': ' + key);
    }
    assert(row.averageJoy >= 0 && row.averageJoy <= 100);
    assert(row.averageStress >= 0 && row.averageStress <= 100);
    assert.deepEqual(Object.keys(row.districtPopulations), [...DISTRICTS]);
    for (const count of Object.values(row.districtPopulations)) {
      assert(Number.isSafeInteger(count) && count >= 0, row.year + ': 구별 주민 수');
    }
    assert.equal(Object.values(row.districtPopulations).reduce((sum, count) => sum + count, 0),
      row.population, row.year + ': 구별 주민 수 합계 불일치');
    previous = row.population;
  }
}

function selftest() {
  const first = simulate();
  const second = simulate();
  assert.deepEqual(first, second, '같은 seed의 100년 결과가 달라졌습니다.');
  checkAccounting(first);
  checkAccounting(second);
  checkInventions(first);
  checkInventions(second);
  assert.equal(first.inventions.length, TECH.length, '기본 100년 실행에서 모든 기술이 발명되어야 합니다.');
  assert.throws(() => checkInventions({ ...first, inventions: [
    { name: '달 기지', field: '우주', year: 2026, month: 1 },
  ] }), /필요한 기술보다 먼저/);
  assert(first.annual.some((row) => row.workDays === 16));
  assert(first.annual.some((row) => row.agingDelayYears === 6));
  assert.equal(first.annual[0].year, 2026);
  assert.equal(first.annual.at(-1).year, 2125);
  for (const key of ['births', 'deaths', 'immigrants', 'marriages']) {
    assert(first.annual.some((row) => row[key] > 0), key + ' 사건이 한 번도 발생하지 않았습니다.');
  }
  const growth = simulate({ population: 100, years: 5, immigrationRate: 1 });
  checkAccounting(growth);
  assert(growth.annual.at(-1).population > 100, '초기 배열 크기보다 인구가 늘어나야 합니다.');
  assert.equal(growth.annual.reduce((sum, row) => sum + row.immigrants, 0), 500);
  const empty = simulate({ population: 0, years: 2 });
  checkAccounting(empty);
  assert.equal(empty.annual.at(-1).population, 0);
  assert.deepEqual(empty.inventions, []);
  const singleton = simulate({ population: 1, years: 2, immigrationRate: 0 });
  checkAccounting(singleton);
  const a = { alive: true, ageMonths: 239, partner: null };
  const b = { alive: true, ageMonths: 240, partner: null };
  assert.equal(canDate(a, b, 100, 60), false);
  a.ageMonths = 240;
  assert.equal(canDate(a, b, 60, 60), true);
  assert.equal(canDate(a, b, 59, 60), false);
  a.partner = b;
  a.datingSince = 0;
  assert.equal(canMarry(a, 12), false);
  assert.equal(canMarry(a, 13), true);
  assert.equal(friendshipScore({ strength: 60, lastMet: 0 }, 4, 2), 54);
  assert(deathProbability(80 * 12) > deathProbability(60 * 12));
  assert(deathProbability(60 * 12) > deathProbability(59 * 12));
  assert.equal(deathProbability(66 * 12, 6), deathProbability(60 * 12));
  assert.equal(deathProbability(80 * 12, 6), deathProbability(74 * 12));
  assert.equal(deathProbability(66 * 12 - 1, 6), deathProbability(59 * 12));
  assert(deathProbability(80 * 12, 6) < deathProbability(80 * 12));

  const researcher = { ageMonths: 40 * 12, personality: { 호기심: 0.5 }, emotions: { 스트레스: 50 }, job: '회사원' };
  const baseline = researchProfile(Array(8000).fill(researcher));
  assert.equal(baseline.amount * 12, 3, '연간 연구량 기준');
  const curious = { ...researcher, personality: { 호기심: 1 } };
  const relaxed = { ...researcher, emotions: { 스트레스: 0 } };
  assert(researchProfile([curious]).amount > researchProfile([researcher]).amount);
  assert(researchProfile([relaxed]).amount > researchProfile([researcher]).amount);
  assert(researchProfile([researcher, researcher]).amount > researchProfile([researcher]).amount);
  assert.equal(researchProfile([{ ...researcher, ageMonths: 20 * 12 - 1 }]).amount, 0);
  assert(researchProfile([{ ...researcher, ageMonths: 20 * 12 }]).amount > 0);
  assert(researchProfile([{ ...researcher, ageMonths: 65 * 12 - 1 }]).amount > 0);
  assert.equal(researchProfile([{ ...researcher, ageMonths: 65 * 12 }]).amount, 0);
  assert.equal(researchProfile([{ ...researcher, emotions: { 스트레스: 100 } }]).amount, 0);
  assert(baseline.weights.일 > researchProfile([relaxed]).weights.일);
  assert(baseline.weights.이동 > researchProfile([relaxed]).weights.이동);
  assert(researchProfile([{ ...researcher, ageMonths: 60 * 12 }]).weights.건강 > baseline.weights.건강);

  const progress = new Map();
  const discovered = new Set();
  advanceResearch(progress, discovered, baseline, 2026, 1);
  assert.equal(discovered.size, 0);
  assert(progress.get('주 4일제') > progress.get('위성 인터넷'));
  assert.equal(progress.has('달 기지'), false, '선행 기술이 없으면 연구하지 않아야 합니다.');
  assert(Math.abs([...progress.values()].reduce((sum, value) => sum + value, 0) - baseline.amount) < 1e-12);
  const firstBatch = advanceResearch(progress, discovered, { ...baseline, amount: 1000 }, 2026, 2);
  assert(firstBatch.every((invention) => TECH.find((tech) => tech.name === invention.name).prerequisites.length === 0));
  assert.equal(discovered.has('달 기지'), false);
  const secondBatch = advanceResearch(progress, discovered, { ...baseline, amount: 1000 }, 2026, 3);
  assert.equal(discovered.size, TECH.length);
  checkInventions({ ...first, inventions: [...firstBatch, ...secondBatch] });
  assert.deepEqual(technologyEffects(new Set()), { workDays: 21, agingDelayYears: 0 });
  assert.deepEqual(technologyEffects(discovered), { workDays: 16, agingDelayYears: 6 });
  assert(workStressTarget(researcher, 16) < workStressTarget(researcher, 21));
  assert.equal(workStressTarget({ ...researcher, job: '무직' }, 16), 30);
  console.log('SELFTEST PASS: 같은 seed 100년 결과 일치, 인구 수지/확장, 빈 도시, 연애/결혼 경계, 연구량/배분/연령, 선행 기술 순서, 근무일/노화 효과 검증');
}

function main() {
  const started = performance.now();
  const args = process.argv.slice(2);
  if (args.includes('--selftest')) {
    assert.equal(args.length, 1, '사용법: node sim.mjs [--selftest]');
    selftest();
  } else {
    assert.equal(args.length, 0, '사용법: node sim.mjs [--selftest]');
    const result = simulate();
    checkAccounting(result);
    checkInventions(result);
    const outputPath = fileURLToPath(new URL('./result.json', import.meta.url));
    const scriptPath = fileURLToPath(new URL('./result.js', import.meta.url));
    const serialized = JSON.stringify(result, null, 2);
    writeFileSync(outputPath, serialized + '\n', 'utf8');
    writeFileSync(scriptPath, 'window.RESULT = ' + serialized + ';\n', 'utf8');
    console.log('서울 가상 주민 시뮬레이션: ' + result.config.startYear + '~'
      + (result.config.startYear + result.config.years - 1) + ', seed=' + result.config.seed);
    console.table(result.annual.filter((_, index) => (index + 1) % 10 === 0)
      .map((row) => ({ 연도: row.year, 경과년: row.year - result.config.startYear + 1, 주민수: row.population })));
    console.table(result.inventions.map((invention, index) => ({
      순서: index + 1, 기술: invention.name, 분야: invention.field, 연도: invention.year, 월: invention.month,
    })));
    console.log('저장: ' + outputPath);
    console.log('저장: ' + scriptPath);
  }
  console.log('실행 시간: ' + ((performance.now() - started) / 1000).toFixed(3) + '초');
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main();
