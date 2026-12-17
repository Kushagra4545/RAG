import { Fragment, useEffect, useState } from 'react'
import { requestApi } from '../services/api'

const metrics = { hit_rate: 'Hit Rate', recall: 'Recall', mrr: 'MRR' }
const percent = new Intl.NumberFormat('en-US', { style: 'percent', minimumFractionDigits: 2 })
const mrr = new Intl.NumberFormat('en-US', { minimumFractionDigits: 4 })

function format(metric, value) {
  if (metric === 'mrr') return mrr.format(value)
  return value === 1 ? '100%' : percent.format(value)
}

function ScoreTable({ title, level, data }) {
  return <div className="panel mt-6 overflow-x-auto p-5">
    <table className="w-full text-right text-sm whitespace-nowrap tabular-nums [&_td]:pl-5">
      <caption className="mb-4 text-left text-xl font-semibold">{title}</caption>
      <thead className="muted">
        <tr>
          <th scope="col" className="pb-3 text-left">Top K</th>
          {Object.values(metrics).map(label =>
            <Fragment key={label}>
              <th scope="col" className="pb-3 pl-5">Previous {label}</th>
              <th scope="col" className="accent pb-3 pl-5">New {label}</th>
            </Fragment>
          )}
        </tr>
      </thead>
      <tbody>
        {Object.entries(data.before[level]).map(([rank, scores]) =>
          <tr key={rank} className="border-t">
            <th scope="row" className="py-3 text-left">{rank}</th>
            {Object.keys(metrics).map(metric =>
              <Fragment key={metric}>
                <td className="muted">{format(metric, scores[metric])}</td>
                <td className="accent font-bold">{format(metric, data.after[rank][level][metric])}</td>
              </Fragment>
            )}
          </tr>
        )}
      </tbody>
    </table>
  </div>
}

export function Benchmark() {
  const [data, setData] = useState(null)

  useEffect(() => {
    requestApi('/benchmark')
      .then(setData)
      .catch(err => setData({ error: err.message }))
  }, [])

  return <main className="container py-12">
    <h1>StudyRAG <span className="accent">benchmark</span></h1>
    {!data && <p role="status">Loading scores…</p>}
    {data?.error && <p role="alert">{data.error}</p>}
    {data?.before && <>
      <p className="muted mt-2">Scores across {data.answerable_questions} answerable questions. MRR means mean reciprocal rank.</p>
      <ScoreTable title="Document retrieval" level="document" data={data}/>
      <ScoreTable title="Page retrieval" level="page" data={data}/>
      <p className="muted mt-4 text-sm">Document scores use the top K distinct documents. Page scores use the top K chunks.</p>
    </>}
  </main>
}
