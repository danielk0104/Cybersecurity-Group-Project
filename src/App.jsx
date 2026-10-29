import Landing from "./landing/Landing"
import Login from "./login/Login"
import CreateAccount from "./create_account/CreateAccount"
import Experience from "./experience/Experience"
import Home from "./home/Home"
import Lessons from "./lessons/Lessons"
import { Route, Routes } from "react-router-dom"
import Challenges from "./pages/Challenges";

function App() {
  return (
    <div className="min-h-screen shadow-md">
      <Routes>
        <Route path="/" element={<Landing />} />
        <Route path="/login" element={<Login />} />
        <Route path="/create_account" element={<CreateAccount />} />
        <Route path="/experience" element={<Experience />} />
        <Route path="/home" element={<Home />} />
        <Route path="/lessons" element={<Lessons />} />
        <Route path="/challenges" element={<Challenges />} />
      </Routes>
    </div>
  )
}

export default App
