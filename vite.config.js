import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import handler from './api/chat.js'

// ponytail: 로컬 dev에서 Vercel 함수(api/chat.js)를 그대로 서빙 — 별도 dev 서버 없이 동일 핸들러 재사용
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
          res.status = (code) => ((res.statusCode = code), res)
          res.json = (obj) => {
            res.setHeader('Content-Type', 'application/json')
            res.end(JSON.stringify(obj))
          }
          handler(req, res)
        })
      })
    },
  }
}

export default defineConfig(({ mode }) => {
  // .env의 GEMINI_API_KEY를 dev 미들웨어(process.env)에서도 쓸 수 있게 주입
  const env = loadEnv(mode, process.cwd(), '')
  if (env.GEMINI_API_KEY && !process.env.GEMINI_API_KEY) {
    process.env.GEMINI_API_KEY = env.GEMINI_API_KEY
  }
  return { plugins: [react(), localApi()] }
})
