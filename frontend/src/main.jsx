import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import { WebAppDataProvider } from './context/WebAppDataContext.jsx'
import { LanguageProvider } from './context/LanguageContext.jsx'
import './index.css'
import './App.css'
import App from './App.jsx'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <LanguageProvider>
      <WebAppDataProvider>
        <BrowserRouter>
          <App />
        </BrowserRouter>
      </WebAppDataProvider>
    </LanguageProvider>
  </StrictMode>,
)
