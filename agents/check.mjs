import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
const read = path => JSON.parse(readFileSync(new URL(path,import.meta.url),'utf8'))
assert.deepEqual(read('./output/results.json'),read('./reference.json'))
console.log('PASS · 100년 인구, 행동, 연구 제안과 개발 기록이 기준 실행과 같습니다.')
