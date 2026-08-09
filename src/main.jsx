import { createRoot } from 'react-dom/client'
import App from './App.jsx'
import './index.css'

// ponytail: StrictMode 미사용 — dev 이중 mount가 진단 인사말을 중복 append함
createRoot(document.getElementById('root')).render(<App />)
