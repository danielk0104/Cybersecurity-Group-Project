import Login from "./login/Login"
import Experience from "./experience/Experience"
import { Route, Routes } from "react-router-dom"

function App() {
  return (
    <div className="min-h-screen shadow-md">
      <Routes>
        <Route path="/" element={<Login />} />
        <Route path="/experience" element={<Experience />} />
      </Routes>
    </div>
  )
}

export default App
