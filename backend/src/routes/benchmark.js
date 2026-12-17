import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { production } from '../config.js'
import snapshot from './benchmarkSummary.json' with { type: 'json' }

// Previous StudyRAG V2 run with the MiniLM-L6 reranker.
const before = {
  document: {
    '@1': { hit_rate: 0.6, recall: 0.5875, mrr: 0.6 },
    '@3': { hit_rate: 0.925, recall: 0.9, mrr: 0.7541666666666667 },
    '@5': { hit_rate: 0.975, recall: 0.96875, mrr: 0.7666666666666667 },
  },
  page: {
    '@3': { hit_rate: 0.7125, recall: 0.65625, mrr: 0.5166666666666667 },
    '@5': { hit_rate: 0.8375, recall: 0.7875, mrr: 0.5447916666666667 },
    '@10': { hit_rate: 0.925, recall: 0.875, mrr: 0.5579464285714286 },
  },
}

export function getBenchmark(req, res) {
  const path = resolve(import.meta.dirname, '../../../Rag-Engine/evaluation/results/dataset_final_report.json')
  try {
    const { answerable_questions, summary } = production ? snapshot : JSON.parse(readFileSync(path))
    for (const [level, rows] of Object.entries(before)) {
      for (const [rank, scores] of Object.entries(rows)) {
        if (Object.keys(scores).some(key => !Number.isFinite(summary?.[rank]?.[level]?.[key]))) {
          return res.status(422).json({ error: 'StudyRAG comparison is incomplete.' })
        }
      }
    }
    res.json({ answerable_questions, before, after: summary })
  } catch {
    res.status(404).json({ error: 'No saved evaluation. Run a benchmark to see scores here.' })
  }
}
