import Login from "./login/Login"
import Home from "./home/Home"
import { Route, Routes } from "react-router-dom"

// [Daniel] List of pages for the web app; used for navigation
const pages = (
  <div>
    <Routes>
      <Route path="/" element={<Login />} />
      <Route path="/home" element={<Home />} />
    </Routes>
  </div>
)

// [Daniel] The main app. Individual pages are separated into their own files
function App() {
  return (
    <div className="bg-white min-h-screen shadow-md">
      {pages}
    </div>
  )
}

export default App