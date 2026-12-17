import { app } from './src/app.js'
import { production, ragEngineUrl } from './src/config.js'
import { startRagEngine } from './src/services/ragEngine.js'

const port = Number(process.env.PORT || 3000)
const host = production ? '0.0.0.0' : '127.0.0.1'
const server = app.listen(port, host, error => {
  if (error) {
    console.error(error.code === 'EADDRINUSE'
      ? `Port ${port} is in use. Stop the existing server before running npm start again.`
      : error.message)
    process.exitCode = 1
    return
  }

  console.log(`Listening on http://${host}:${server.address().port}`)
  if (ragEngineUrl) return

  const ragProcess = startRagEngine()
  ragProcess.once('close', () => {
    console.error('FastAPI stopped. Check the error above and make sure port 8000 is free.')
    server.close()
    process.exitCode = 1
  })
})
