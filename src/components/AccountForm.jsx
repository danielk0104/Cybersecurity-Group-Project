import { useState } from "react"

//Account form function section changed - Nadine
function AccountForm({ email, setEmail, pass, setPass }) {
//Rest of code below by Daniel
    return (
        <div>
            {/* [Daniel] Field for email address */}
            <div className="flex flex-col p-5">
                <h3 className="text-xl font-semibold">Email Address</h3>
                <input
                    type="email"
                    value={email}
                    required
                    maxLength="100"
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="Enter email address"
                    className="bg-white rounded-lg p-3 mt-3 border-2 border-gray-500"
                />
            </div>

            {/* [Daniel] Field for password */}
            <div className="flex flex-col p-5">
                <h3 className="text-xl font-semibold">Password</h3>
                <input
                    type="password"
                    value={pass}
                    required
                    maxLength="100"
                    onChange={(e) => setPass(e.target.value)}
                    placeholder="Enter password"
                    className="bg-white rounded-lg p-3 mt-3 border-2 border-gray-500"
                />
            </div>
        </div>
    )
}
export default AccountForm