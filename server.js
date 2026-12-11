import express from 'express';
import cors from 'cors';
import nodemailer from 'nodemailer';
import fs from 'fs';

const app = express();
app.use(cors());
app.use(express.json());


const SMTP_EMAIL = 'YOUR_GMAIL@gmail.com'; 
const SMTP_APP_PASSWORD = 'YOUR_16_DIGIT_APP_PASSWORD'; 

const transporter = nodemailer.createTransport({
  service: 'gmail',
  auth: {
    user: SMTP_EMAIL,
    pass: SMTP_APP_PASSWORD,
  },
});

// Simple local JSON file to save registered users so accounts persist
const USERS_FILE = './users.json';
const getUsers = () => {
  if (!fs.existsSync(USERS_FILE)) return [];
  return JSON.parse(fs.readFileSync(USERS_FILE, 'utf-8'));
};
const saveUsers = (users) => {
  fs.writeFileSync(USERS_FILE, JSON.stringify(users, null, 2));
};


const otpStore = new Map();

async function sendVerificationCode(email, name) {
  const code = Math.floor(100000 + Math.random() * 900000).toString();
  
  // Save OTP for 5 minutes
  otpStore.set(email, {
    code,
    expiresAt: Date.now() + 5 * 60 * 1000,
  });

  console.log(`\n========================================`);
  console.log(`🔐 POPIN 2FA CODE FOR ${email}: ${code}`);
  console.log(`========================================\n`);


  if (SMTP_EMAIL !== 'YOUR_GMAIL@gmail.com') {
    await transporter.sendMail({
      from: `"PopIn Security" <${SMTP_EMAIL}>`,
      to: email,
      subject: `${code} is your PopIn verification code`,
      html: `
        <div style="font-family: Arial, sans-serif; background: #090214; color: #fff; padding: 32px; border-radius: 14px; max-width: 440px; margin: auto; border: 1px solid #581c87;">
          <h2 style="color: #e879f9; margin-top: 0;">PopIn 2-Step Verification</h2>
          <p style="color: #cbd5e1; font-size: 14px;">Hi ${name || 'Creator'},</p>
          <p style="color: #cbd5e1; font-size: 14px;">Use the 6-digit security code below to complete your sign-in:</p>
          <div style="background: #1e0538; border: 1px solid #a855f7; padding: 16px; text-align: center; font-size: 28px; font-weight: bold; letter-spacing: 8px; border-radius: 10px; margin: 24px 0; color: #ffffff;">
            ${code}
          </div>
          <p style="color: #94a3b8; font-size: 12px;">This code expires in 5 minutes.</p>
        </div>
      `,
    });
  }
}


app.post('/api/signup', async (req, res) => {
  try {
    const { email, name, password } = req.body;
    const users = getUsers();

    if (users.find((u) => u.email === email)) {
      return res.status(400).json({ error: 'Account already exists! Switch to Log in.' });
    }

    // Save new user
    users.push({ email, name, password });
    saveUsers(users);

    // Send 6-digit 2FA code via SMTP
    await sendVerificationCode(email, name);

    res.json({ message: 'Verification code sent to your email!' });
  } catch (err) {
    console.error('SMTP Error:', err.message);
    res.status(500).json({ error: 'Failed to send email. Check SMTP credentials or terminal.' });
  }
});

app.post('/api/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    const users = getUsers();

    const user = users.find((u) => u.email === email && u.password === password);
    if (!user) {
      return res.status(401).json({ error: 'Invalid email or password!' });
    }

    // Send 6-digit 2FA code via SMTP
    await sendVerificationCode(user.email, user.name);

    res.json({ message: '2FA code sent to your email!' });
  } catch (err) {
    console.error('SMTP Error:', err.message);
    res.status(500).json({ error: 'Failed to send email. Check SMTP credentials or terminal.' });
  }
});

// ==========================================
// 4. VERIFY 2FA CODE ENDPOINT (Step 2)
// ==========================================
app.post('/api/verify-otp', (req, res) => {
  const { email, code } = req.body;
  const record = otpStore.get(email);

  if (!record) {
    return res.status(400).json({ error: 'No code found. Please request a new one.' });
  }

  if (Date.now() > record.expiresAt) {
    otpStore.delete(email);
    return res.status(400).json({ error: 'Verification code expired! Please try again.' });
  }

  if (record.code !== code) {
    return res.status(400).json({ error: 'Incorrect 6-digit verification code!' });
  }

  // Code is valid! Clear OTP and log user in
  otpStore.delete(email);
  const users = getUsers();
  const user = users.find((u) => u.email === email);

  res.json({
    success: true,
    user: { email: user?.email, name: user?.name || 'Creator' },
  });
});

app.listen(5000, () => {
  console.log('✅ PopIn Auth & SMTP Server running on http://localhost:5000');
});