import Landing from "./landing/Landing"
import Login from "./login/Login"
import CreateAccount from "./create_account/CreateAccount"
import Home from "./home/Home"
import Lessons from "./lessons/Lessons"
import LessonPage from "./lessons/LessonPage"
import Challenges from "./challenges/Challenges"
import ForgotPassword from "./forgot_password/ForgotPassword"
import ResetPassword from "./reset_password/ResetPassword" //Added forgot password page for users - Nadine
import Profile from "./profile/Profile"
import { Route, Routes } from "react-router-dom"

function App() {
  return (
    <div className="min-h-screen shadow-md">
      <Routes>
        <Route path="/" element={<Landing />} />
        <Route path="/login" element={<Login />} />
        <Route path="/create_account" element={<CreateAccount />} />
        <Route path="/home" element={<Home />} />
        <Route path="/lessons" element={<Lessons />} />
        <Route path="/lessons/:id" element={<LessonPage />} />
        <Route path="/challenges" element={<Challenges />} />
        <Route path="/profile" element={<Profile />} />
        {/* Password recovery pages - Nadine */}
        <Route path="/forgot-password" element={<ForgotPassword />} />
        <Route path="/reset-password" element={<ResetPassword />} />
      </Routes>
    </div>
  )
}

export default App
