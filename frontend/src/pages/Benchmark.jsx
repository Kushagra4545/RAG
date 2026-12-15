import { useEffect, useState } from 'react'
import { requestApi } from '../services/api'

export function Benchmark() {
  const [data, setData] = useState(null)

  useEffect(() => {
    requestApi('/benchmark')
      .then(setData)
      .catch(err => setData({ error: err.message }))
  }, [])

  return <main className="container py-12">
    <h1>Retrieval benchmark</h1>
    <p className="muted my-5">Saved engine evaluation · {data?.strategy}</p>
    {data?.error && <p role="alert">{data.error}</p>}
    {data?.summary && <div className="panel p-6">
      <p>Scores cover {data.evaluated} completed questions. {data.failed} failed and were excluded.</p>
      <table className="w-full text-left mt-6">
        <thead>
          <tr><th>Top k</th><th>Hit rate</th><th>MRR</th><th>nDCG</th></tr>
        </thead>
        <tbody>
          {Object.entries(data.summary).map(([rank, scores]) =>
            <tr key={rank} className="border-t">
              <td className="py-4">{rank}</td>
              <td>{(scores.hit_rate * 100).toFixed(1)}%</td>
              <td>{scores.mrr.toFixed(3)}</td>
              <td>{scores.ndcg.toFixed(3)}</td>
            </tr>)}
        </tbody>
      </table>
    </div>}
  </main>
}
