
import Login from "./login/Login"
import Home from "./home/Home"
import CreateAccount from "./pages/CreateAccount"
import { Route, Routes } from "react-router-dom"

function App() {
  return (
    <div className="bg-white min-h-screen shadow-md">
      <Routes>
        <Route path="/" element={<Login />} />
        <Route path="/home" element={<Home />} />
        <Route path="/experience" element={<CreateAccount />} />
      </Routes>
    </div>
  )
}

export default App
