import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './estilos/estilos.css'
import { App } from './App'
import './prototipo/prototipo.js'

createRoot(document.getElementById('react')!).render(<StrictMode><App /></StrictMode>)
