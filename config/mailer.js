const nodemailer = require("nodemailer");

let transporter = null;

function getTransporter() {
    if (transporter) return transporter;

    const { EMAIL_USER, EMAIL_PASS } = process.env;

    if (!EMAIL_USER || !EMAIL_PASS) {
        return null;
    }

    transporter = nodemailer.createTransport({
        service: "gmail",
        auth: {
            user: EMAIL_USER,
            pass: EMAIL_PASS, // must be a Gmail "App Password", not your regular Gmail password
        },
    });

    return transporter;
}

/**
 * Sends a password-reset OTP email.
 * @param {string} to - recipient email address
 * @param {string} otp - the 6-digit code (plaintext, only ever sent here — never stored plaintext)
 * @returns {Promise<void>}
 */
async function sendOTPEmail(to, otp) {
    const t = getTransporter();

    if (!t) {
        const err = new Error(
            "Email is not configured. Set EMAIL_USER and EMAIL_PASS in your .env file."
        );
        err.code = "NO_EMAIL_CONFIG";
        throw err;
    }

    await t.sendMail({
        from: `"PromptLab" <${process.env.EMAIL_USER}>`,
        to,
        subject: "Your PromptLab password reset code",
        text: `Your password reset code is ${otp}. It expires in 10 minutes. If you didn't request this, you can safely ignore this email.`,
        html: `
            <div style="font-family: sans-serif; max-width: 420px; margin: 0 auto; padding: 24px;">
                <h2 style="color: #1a2332;">Reset your PromptLab password</h2>
                <p style="color: #4a5568; font-size: 15px;">Use this code to reset your password. It expires in 10 minutes.</p>
                <div style="font-family: monospace; font-size: 32px; font-weight: 700; letter-spacing: 6px; background: #f6f8f8; padding: 16px 20px; border-radius: 8px; text-align: center; margin: 20px 0;">
                    ${otp}
                </div>
                <p style="color: #8899a6; font-size: 13px;">If you didn't request this, you can safely ignore this email — your password won't change.</p>
            </div>
        `,
    });
}

module.exports = { sendOTPEmail };
