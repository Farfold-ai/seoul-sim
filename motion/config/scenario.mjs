// Reference scenario. Population and slots are fixed by the baseline checks.
export const cfg = {
  population: 10000,
  seed: 7,
  slots: 20,
  extraversion: 0.5,
  volatility: 0.5,
  marriage: 0.5,
  birth: 0.4,
  workload: 0.5,
  tech: 1.6,
  migration: 0.5
}

// Individual behavior initialization and action sampling.
export const policySeed = 991

const variant = process.env.SEOUL_VARIANT && JSON.parse(process.env.SEOUL_VARIANT)
export const experimental = Boolean(variant)
export const initialResearch = variant?.initial ?? true
if (experimental) {
  if (!Number.isInteger(variant.seed) || !Number.isFinite(variant.tech)) throw Error('Invalid experiment')
  cfg.seed = variant.seed
  cfg.tech = variant.tech
  cfg.initialResearch = initialResearch
}
export const outputDir = experimental
  ? `output/experiments/${initialResearch ? 'initial' : 'residents'}-seed${cfg.seed}-tech${cfg.tech}`
  : 'output'
