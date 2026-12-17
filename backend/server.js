import { app } from './src/app.js'
import { startRagEngine } from './src/services/ragEngine.js'

const server = app.listen(3000, '127.0.0.1', error => {
  if (error) {
    console.error(error.code === 'EADDRINUSE'
      ? 'Port 3000 is in use. Stop the existing server before running npm start again.'
      : error.message)
    process.exitCode = 1
    return
  }

  // Only the Express process that owns port 3000 should launch FastAPI.
  const ragProcess = startRagEngine()
  ragProcess.once('close', () => {
    console.error('FastAPI stopped. Check the error above and make sure port 8000 is free.')
    server.close()
    process.exitCode = 1
  })
  console.log('http://127.0.0.1:3000')
})
