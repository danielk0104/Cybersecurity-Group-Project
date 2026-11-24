// Resend email service for CyberQuest password resets.

async function sendPasswordResetEmail(email, resetLink) {
    const response = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
            "Authorization": `Bearer ${process.env.RESEND_API_KEY}`,
            "Content-Type": "application/json"
        },
        body: JSON.stringify({
            from: "CyberQuest <onboarding@resend.dev>",
            to: [email],
            subject: "CyberQuest Password Reset",
            html: `
                <h2>Reset your password</h2>
                <p>You have requested to reset your CyberQuest password.</p>
                <p><a href="${resetLink}">Reset Password</a></p>
                <p>This link expires in 15 minutes.</p>
                <p>If you did not request this, please ignore this email.</p>
            `
        })
    });

    if (!response.ok) {
        throw new Error(`Failed to send email: ${response.status}`);
    }

    return response.json();
}
module.exports = sendPasswordResetEmail;