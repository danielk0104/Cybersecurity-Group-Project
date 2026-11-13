import Landing from "./landing/Landing"
import Login from "./login/Login"
import CreateAccount from "./create_account/CreateAccount"
import Experience from "./experience/Experience"
import Home from "./home/Home"
import Lessons from "./lessons/Lessons"
import { Route, Routes } from "react-router-dom"
import Challenges from "./pages/Challenges";
import ForgotPassword from "./forgot_password/ForgotPassword"
import ResetPassword from "./reset_password/ResetPassword" //Added forgot password page for users - Nadine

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
        {/* Password recovery pages - Nadine */}
        <Route path="/forgot-password" element={<ForgotPassword />} />
        <Route path="/reset-password" element={<ResetPassword />} />
      </Routes>
    </div>
  )
}

export default App
