import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import handler from './api/chat.js'

// 로컬 dev에서 Vercel 서버리스 함수(api/chat.js)를 동일 핸들러로 서빙 (SSE 스트리밍 포함)
function localApi() {
  return {
    name: 'local-api',
    configureServer(server) {
      server.middlewares.use('/api/chat', (req, res) => {
        let body = ''
        req.on('data', (c) => (body += c))
        req.on('end', () => {
          try {
            req.body = body ? JSON.parse(body) : {}
          } catch {
            req.body = {}
          }
          res.status = (code) => {
            res.statusCode = code
            return res
          }
          res.json = (obj) => {
            if (!res.headersSent) res.setHeader('Content-Type', 'application/json; charset=utf-8')
            res.end(JSON.stringify(obj))
          }
          handler(req, res)
        })
      })
    },
  }
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  if (env.GEMINI_API_KEY && !process.env.GEMINI_API_KEY) {
    process.env.GEMINI_API_KEY = env.GEMINI_API_KEY
  }
  if (env.ALLOWED_ORIGIN && !process.env.ALLOWED_ORIGIN) {
    process.env.ALLOWED_ORIGIN = env.ALLOWED_ORIGIN
  }
  return {
    plugins: [react(), localApi()],
    test: {
      environment: 'node',
    },
  }
})
