import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'

export function getBenchmark(req, res) {
  const path = resolve(import.meta.dirname, '../../../Rag-Engine/evaluation/results/final_result.json')
  try {
    const { evaluated, failed, strategy, summary } = JSON.parse(readFileSync(path))
    res.json({ evaluated, failed, strategy, summary })
  } catch {
    res.status(404).json({ error: 'No saved evaluation. Run a benchmark to see scores here.' })
  }
}
