import { createRoot } from 'react-dom/client'
import './styles/themes.css'
import './styles/app.css'
import { App } from './App'

const container = document.getElementById('root')
if (!container) throw new Error('找不到 #root 容器')

createRoot(container).render(<App />)
