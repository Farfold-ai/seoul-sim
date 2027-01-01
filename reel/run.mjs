// node run.mjs            → 100년을 돌려 results/latest.json에 저장
// node run.mjs --check    → 저장해 둔 릴스 결과와 모든 연도 · 사건이 같은지 검사
// 옵션: --seed 7  --people 10000  --slots 16(주민을 담는 칸 = 처음 주민 × slots)
import assert from "node:assert/strict";
import { readFileSync, writeFileSync } from "node:fs";
import { parseArgs } from "node:util";
import { MassWorld } from "./mass.mjs";

const { values: o } = parseArgs({ options: { check: { type: "boolean" }, seed: { type: "string", default: "7" }, people: { type: "string", default: "10000" }, slots: { type: "string", default: "16" } } });
const run = (population, seed, slots) => {
  const w = new MassWorld({ population, seed, slots, extraversion: 0.5, volatility: 0.5, marriage: 0.5, birth: 0.4, workload: 0.5, tech: 1, migration: 0.5 });
  while (w.m < 1200) w.month();
  return { slots: w.C, used: w.n, rows: w.rows, events: w.events };
};
const file = (name) => new URL(`./results/${name}.json`, import.meta.url);

if (o.check) {
  const slots = Number(o.slots);
  assert.ok(slots === 4 || slots === 16, "--check는 저장된 결과가 있는 --slots 4 또는 16만 됩니다");
  const same = JSON.parse(JSON.stringify(run(10000, 7, slots)));
  assert.deepEqual(same, JSON.parse(readFileSync(file(`seed7-slots${slots}`), "utf8")));
  console.log(`PASS: slots ${slots} 결과가 저장본과 같습니다. 마지막 해 주민 ${same.rows.at(-1).alive.toLocaleString()}명`);
} else {
  const [people, seed, slots] = [o.people, o.seed, o.slots].map(Number);
  for (const v of [people, seed, slots]) assert.ok(Number.isInteger(v) && v > 0, "옵션은 1 이상의 정수로 적어 주세요");
  const out = run(people, seed, slots);
  writeFileSync(file("latest"), JSON.stringify(out));
  console.table(out.rows.filter((r) => r.year % 10 === 6).map(({ year, alive, births, deaths, inflow, happy, stress }) => ({ 연도: year, 주민: alive, 출생: births, 사망: deaths, 이사: inflow, 행복: happy, 스트레스: stress })));
  for (const e of out.events.filter((e) => e.kind === "tech")) console.log(`${e.year}년 ${e.month}월  ${e.text}`);
  const blocked = out.rows.reduce((a, r) => a + r.capped, 0);
  if (blocked) console.warn(`주의: 주민을 담는 칸이 모자라 ${blocked}번 막혔습니다. --slots를 늘려 다시 돌리세요.`);
}
