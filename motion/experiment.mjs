// Run one variant in its own directory, with the baseline left intact.
import {spawnSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'
const cwd=fileURLToPath(new URL('.',import.meta.url))
const args=process.argv.slice(2)
const flags=['--no-initial','--open','--check-only']
if(!args.every(x=>flags.includes(x)||/^--(seed|tech)=\d+(\.\d+)?$/.test(x)) ||
   new Set(args.map(x=>x.split('=')[0])).size!==args.length ||
   args.includes('--open')&&args.includes('--check-only')) throw Error('Use --no-initial, --tech=1.0, --seed=8, --open or --check-only')
const number=(key,d)=>Number(args.find(x=>x.startsWith('--'+key+'='))?.split('=')[1]??d)
const seed=number('seed',7),tech=number('tech',1.6),initial=!args.includes('--no-initial')
if(!Number.isInteger(seed)||seed<1||seed>2147483647||tech<0.5||tech>2)throw Error('seed 1..2147483647, tech 0.5..2')
if(initial&&seed===7&&tech===1.6)throw Error('Choose a change, e.g. node motion/experiment.mjs --no-initial')
const env={...process.env,SEOUL_VARIANT:JSON.stringify({seed,tech,initial})}
function run(...commands){
 const r=spawnSync(process.execPath,commands,{cwd,env,stdio:'inherit'})
 if(r.error)throw r.error
 if(r.status!==0)process.exit(r.status??1)
}
if(!args.includes('--open')){
 run('run.mjs')
 run('run.mjs','--trace')
 run('verify.mjs')
}
if(!args.includes('--check-only'))run('serve.mjs')
