import { useState } from 'react'
import HomePage from './pages/HomePage'
import EncryptPage from './pages/EncryptPage'
import DecryptPage from './pages/DecryptPage'

function App() {
  const [currentPage, setCurrentPage] = useState('home')

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#0f001f] via-[#1a0033] to-[#0a001f]">
      {currentPage === 'home' && <HomePage setCurrentPage={setCurrentPage} />}
      {currentPage === 'encrypt' && <EncryptPage setCurrentPage={setCurrentPage} />}
      {currentPage === 'decrypt' && <DecryptPage setCurrentPage={setCurrentPage} />}
    </div>
  )
}

export default App