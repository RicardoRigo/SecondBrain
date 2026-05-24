import { useState } from 'react'
import Home from './pages/Home'
import Login from './pages/Login'
import { getStoredUser, logout } from './services/api'

function App() {
  const [usuario, setUsuario] = useState(() => getStoredUser())

  function handleLogout() {
    logout()
    setUsuario(null)
  }

  return (
    <div className="relative min-h-screen">
      <div
        className={
          usuario
            ? 'min-h-screen'
            : 'pointer-events-none min-h-screen select-none blur-sm'
        }
      >
        <Home locked={!usuario} onLogout={handleLogout} usuario={usuario} />
      </div>

      {!usuario && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/35 p-6 backdrop-blur-md">
          <Login onLogin={(data) => setUsuario(data.usuario)} />
        </div>
      )}
    </div>
  )
}

export default App
