import { useState, useRef, useEffect, lazy, Suspense } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import emailjs from '@emailjs/browser';

const Canvas3D = lazy(() => import('./Canvas3D'));

const EMAILJS_SERVICE_ID = import.meta.env.VITE_EMAILJS_SERVICE_ID || 'service_x1mpr2g';
const EMAILJS_TEMPLATE_ID = import.meta.env.VITE_EMAILJS_TEMPLATE_ID || 'template_o1on9ml';
const EMAILJS_PUBLIC_KEY = import.meta.env.VITE_EMAILJS_PUBLIC_KEY || 'FXweS2YUalz3wggFM';
const OTP_EXPIRY_MS = 15 * 60 * 1000; // 15 minutes

const getSavedUsers = () => {
  try {
    const raw = localStorage.getItem('popin_users');
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
};

const Login = ({ onLoginSuccess, onCancel }) => {
  const [mode, setMode] = useState('signup'); // 'signup' | 'login' | '2fa'
  const [prevMode, setPrevMode] = useState('signup');
  const [email, setEmail] = useState('');
  const [name, setName] = useState('');
  const [password, setPassword] = useState('');
  const [otp, setOtp] = useState(['', '', '', '', '', '']);
  const [generatedOtp, setGeneratedOtp] = useState('');
  const [otpExpiresAt, setOtpExpiresAt] = useState(null);
  const [error, setError] = useState('');
  const [infoMessage, setInfoMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const otpRefs = useRef([]);

  // Auto-focus first OTP input when 2FA step opens
  useEffect(() => {
    if (mode === '2fa') {
      const timer = setTimeout(() => {
        otpRefs.current[0]?.focus();
      }, 100);
      return () => clearTimeout(timer);
    }
  }, [mode]);

  // STEP 1: Verify Credentials & Send Real 6-Digit OTP to Mailbox via EmailJS
  const handleAuthSubmit = async (e) => {
    e.preventDefault();
    const cleanEmail = email.trim().toLowerCase();
    const cleanName = name.trim();

    if (!cleanEmail || !password || (mode === 'signup' && !cleanName)) {
      setError('Please fill in all fields to continue.');
      return;
    }

    setError('');
    setInfoMessage('');
    setLoading(true);

    // Check saved accounts in localStorage safely
    const savedUsers = getSavedUsers();
    let resolvedName = cleanName || cleanEmail.split('@')[0];

    if (mode === 'signup') {
      const existing = savedUsers.find((u) => u.email.toLowerCase() === cleanEmail);
      if (existing) {
        // Update user if they are re-testing signup with the same email
        existing.name = cleanName;
        existing.password = password;
      } else {
        savedUsers.push({ email: cleanEmail, name: cleanName, password });
      }
      localStorage.setItem('popin_users', JSON.stringify(savedUsers));
      resolvedName = cleanName;
    } else {
      const existingUser = savedUsers.find(
        (u) => u.email.toLowerCase() === cleanEmail && u.password === password
      );
      if (!existingUser) {
        setError('Invalid email or password! Please check your credentials or Sign up first.');
        setLoading(false);
        return;
      }
      // Restore the user's saved name so it isn't lost on login
      resolvedName = existingUser.name || cleanEmail.split('@')[0];
      setName(resolvedName);
    }

    // Generate 6-digit OTP code & 15-minute expiry timestamp
    const code = Math.floor(100000 + Math.random() * 900000).toString();
    const expiresAt = Date.now() + OTP_EXPIRY_MS;
    const expiryTime = new Date(expiresAt).toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
    });

    try {
      await emailjs.send(
        EMAILJS_SERVICE_ID,
        EMAILJS_TEMPLATE_ID,
        {
          // Covers both standard & EmailJS default One-Time Password template variables
          email: cleanEmail,
          to_email: cleanEmail,
          user_email: cleanEmail,
          to_name: resolvedName,
          user_name: resolvedName,
          passcode: code,
          otp_code: code,
          code: code,
          time: expiryTime,
        },
        EMAILJS_PUBLIC_KEY
      );

      setGeneratedOtp(code);
      setOtpExpiresAt(expiresAt);
      setPrevMode(mode);
      setInfoMessage(`6-digit verification code sent to ${cleanEmail}! Check your inbox.`);
      setOtp(['', '', '', '', '', '']);
      setMode('2fa');
    } catch (err) {
      console.error('EmailJS Error:', err);
      setError(
        err?.text ||
          'Could not send email. In EmailJS -> Email Templates, make sure "To Email" is set to {{email}} and saved!'
      );
    } finally {
      setLoading(false);
    }
  };

  const handleOtpChange = (index, value) => {
    if (!/^\d*$/.test(value)) return;
    const nextOtp = [...otp];
    nextOtp[index] = value.slice(-1);
    setOtp(nextOtp);

    if (value && index < 5) {
      otpRefs.current[index + 1]?.focus();
    }
  };

  // Allow pasting all 6 digits at once from clipboard
  const handleOtpPaste = (e) => {
    e.preventDefault();
    const pastedDigits = e.clipboardData
      .getData('text')
      .replace(/\D/g, '')
      .slice(0, 6);

    if (!pastedDigits) return;

    const nextOtp = ['', '', '', '', '', ''];
    pastedDigits.split('').forEach((digit, idx) => {
      nextOtp[idx] = digit;
    });
    setOtp(nextOtp);

    const focusIndex = Math.min(pastedDigits.length, 5);
    otpRefs.current[focusIndex]?.focus();
  };

  const handleOtpKeyDown = (index, e) => {
    if (e.key === 'Backspace' && !otp[index] && index > 0) {
      otpRefs.current[index - 1]?.focus();
    }
  };

  // STEP 2: Verify the 6-Digit Code Entered by the User
  const handle2FASubmit = (e) => {
    e.preventDefault();
    const enteredCode = otp.join('').trim();
    if (enteredCode.length !== 6) {
      setError('Please enter all 6 digits of your verification code.');
      return;
    }

    if (otpExpiresAt && Date.now() > otpExpiresAt) {
      setError('This verification code has expired. Please go back and request a new code.');
      return;
    }

    if (enteredCode !== String(generatedOtp).trim()) {
      setError('Incorrect 6-digit verification code! Please check your email.');
      return;
    }

    const cleanEmail = email.trim().toLowerCase();
    const finalName = name.trim() || cleanEmail.split('@')[0] || 'Creator';

    if (typeof onLoginSuccess !== 'function') {
      setInfoMessage('');
      setError('App.jsx is missing or misnaming the onLoginSuccess prop.');
      return;
    }

    setError('');
    try {
      onLoginSuccess({ email: cleanEmail, name: finalName });
      setInfoMessage('Verified! If you stay on this screen, App.jsx did not close Login.');
    } catch (err) {
      console.error('onLoginSuccess error:', err);
      setInfoMessage('');
      setError(`App.jsx error: ${err?.message || 'Unknown error'}`);
    }
  };

  return (
    <div className="popin-page">
      <style>{`
        .popin-page {
          position: relative;
          width: 100%;
          min-height: 100vh;
          overflow-x: hidden;
          background: radial-gradient(circle at 55% 50%, #2a0a4a 0%, #120424 45%, #06020c 100%);
          color: #ffffff;
          display: flex;
          flex-direction: column;
          justify-content: space-between;
        }

        .top-glow-bar {
          position: fixed;
          top: 0;
          left: 0;
          right: 0;
          height: 6px;
          background: linear-gradient(90deg, #581c87, #d946ef, #581c87);
          z-index: 40;
        }

        .pi-header {
          position: relative;
          z-index: 30;
          display: flex;
          justify-content: space-between;
          align-items: center;
          padding: 28px 64px;
        }

        .pi-logo {
          font-size: 17px;
          font-weight: 800;
          letter-spacing: 0.4px;
          display: flex;
          align-items: center;
          gap: 8px;
        }

        .pi-logo span {
          color: #e879f9;
        }

        .pi-nav {
          display: flex;
          gap: 42px;
          font-size: 13px;
        }

        .pi-nav a {
          color: #ffffff;
          text-decoration: none;
          opacity: 0.85;
          transition: opacity 0.2s;
        }

        .pi-nav a:hover {
          opacity: 1;
        }

        .mobile-menu-btn {
          display: none;
          background: rgba(255, 255, 255, 0.08);
          border: 1px solid rgba(255, 255, 255, 0.25);
          color: #fff;
          border-radius: 8px;
          padding: 6px 10px;
          font-size: 13px;
          cursor: pointer;
        }

        .pi-main {
          position: relative;
          z-index: 20;
          flex: 1;
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding: 20px 64px 40px 80px;
          gap: 40px;
        }

        .pi-form-wrapper {
          position: relative;
          z-index: 25;
          width: 100%;
          max-width: 340px;
        }

        .pi-title {
          font-size: 38px;
          font-weight: 700;
          letter-spacing: -0.5px;
          text-align: center;
          margin-bottom: 6px;
        }

        .pi-desc {
          align-self: flex-end;
          max-width: 350px;
          margin-bottom: 30px;
          font-size: 11.5px;
          line-height: 1.68;
          color: rgba(255, 255, 255, 0.86);
          text-align: left;
          text-shadow: 0 2px 12px rgba(0, 0, 0, 0.9);
        }

        @media (max-width: 1024px) {
          .pi-header {
            padding: 24px 32px;
          }
          .pi-main {
            flex-direction: column;
            justify-content: center;
            padding: 20px 32px 40px;
            gap: 48px;
          }
          .pi-form-wrapper {
            max-width: 380px;
            background: rgba(10, 3, 22, 0.45);
            backdrop-filter: blur(12px);
            padding: 28px 24px;
            border-radius: 18px;
            border: 1px solid rgba(255, 255, 255, 0.12);
          }
          .pi-desc {
            align-self: center;
            text-align: center;
            max-width: 460px;
            margin-bottom: 10px;
          }
        }

        @media (max-width: 640px) {
          .pi-header {
            padding: 20px 20px;
          }
          .pi-nav {
            display: none;
          }
          .mobile-menu-btn {
            display: block;
          }
          .pi-main {
            padding: 12px 18px 32px;
            gap: 32px;
          }
          .pi-title {
            font-size: 28px;
          }
          .pi-form-wrapper {
            padding: 24px 18px;
          }
          .pi-desc {
            font-size: 11px;
            padding: 0 8px;
          }
        }
      `}</style>

      <div className="top-glow-bar" />
      <Suspense fallback={null}>
        <Canvas3D is2FA={mode === '2fa'} />
      </Suspense>

      <header className="pi-header">
        <div
          className="pi-logo"
          onClick={onCancel ? () => onCancel() : undefined}
          style={onCancel ? { cursor: 'pointer' } : undefined}
        >
          Pop<span>In</span>
        </div>

        <nav className="pi-nav">
          <a href="#about" onClick={(e) => e.preventDefault()}>About</a>
          <a href="#home" onClick={(e) => { e.preventDefault(); onCancel?.(); }}>Home</a>
          <a href="#contacts" onClick={(e) => e.preventDefault()}>Contacts</a>
          <a href="#support" onClick={(e) => e.preventDefault()}>Support</a>
        </nav>

        <button
          type="button"
          className="mobile-menu-btn"
          onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
        >
          {mobileMenuOpen ? '✕' : '☰ Menu'}
        </button>
      </header>

      {mobileMenuOpen && (
        <div
          style={{
            position: 'relative',
            zIndex: 35,
            display: 'flex',
            justifyContent: 'center',
            gap: '24px',
            padding: '12px 20px',
            background: 'rgba(12, 4, 26, 0.9)',
            borderBottom: '1px solid rgba(255,255,255,0.12)',
            fontSize: '13px',
          }}
        >
          <a href="#about" onClick={(e) => { e.preventDefault(); setMobileMenuOpen(false); }} style={{ color: '#fff', textDecoration: 'none' }}>About</a>
          <a href="#home" onClick={(e) => { e.preventDefault(); setMobileMenuOpen(false); onCancel?.(); }} style={{ color: '#fff', textDecoration: 'none' }}>Home</a>
          <a href="#contacts" onClick={(e) => { e.preventDefault(); setMobileMenuOpen(false); }} style={{ color: '#fff', textDecoration: 'none' }}>Contacts</a>
          <a href="#support" onClick={(e) => { e.preventDefault(); setMobileMenuOpen(false); }} style={{ color: '#fff', textDecoration: 'none' }}>Support</a>
        </div>
      )}

      <div className="pi-main">
        <div className="pi-form-wrapper">
          <AnimatePresence mode="wait">
            {mode !== '2fa' ? (
              <motion.div
                key={mode}
                initial={{ opacity: 0, x: -25 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 25 }}
                transition={{ duration: 0.35 }}
              >
                <h1 className="pi-title">
                  {mode === 'signup' ? 'Sign up account' : 'Log in account'}
                </h1>
                <p
                  style={{
                    fontSize: '12.5px',
                    color: '#a78bfa',
                    textAlign: 'center',
                    marginBottom: '22px',
                    opacity: 0.85,
                  }}
                >
                  {mode === 'signup'
                    ? 'Enter your personal data to create your PopIn account'
                    : 'Enter your credentials to access your PopIn space'}
                </p>

                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'center',
                    gap: '14px',
                    marginBottom: '20px',
                  }}
                >
                  <a
                    href="https://www.instagram.com/usman.ali.609/?hl=en"
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{ ...socialBtnStyle, textDecoration: 'none', display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}
                    title="Instagram"
                    aria-label="Instagram"
                  >
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <rect x="2" y="2" width="20" height="20" rx="5" ry="5" />
                      <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
                      <line x1="17.5" y1="6.5" x2="17.51" y2="6.5" />
                    </svg>
                  </a>

                  <a
                    href="https://github.com/UsmanAli309"
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{ ...socialBtnStyle, textDecoration: 'none', display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}
                    title="GitHub"
                    aria-label="GitHub"
                  >
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
                      <path d="M12 0C5.37 0 0 5.37 0 12c0 5.31 3.435 9.795 8.205 11.385.6.105.825-.255.825-.57 0-.285-.015-1.23-.015-2.235-3.015.555-3.795-.735-4.035-1.41-.135-.345-.72-1.41-1.23-1.695-.42-.225-1.02-.78-.015-.795.945-.015 1.62.87 1.845 1.23 1.08 1.815 2.805 1.305 3.495.99.105-.78.42-1.305.765-1.605-2.67-.3-5.46-1.335-5.46-5.925 0-1.305.465-2.385 1.23-3.225-.12-.3-.54-1.53.12-3.18 0 0 1.005-.315 3.3 1.23.96-.27 1.98-.405 3-.405s2.04.135 3 .405c2.295-1.56 3.3-1.23 3.3-1.23.66 1.65.24 2.88.12 3.18.765.84 1.23 1.905 1.23 3.225 0 4.605-2.805 5.625-5.475 5.925.435.375.81 1.095.81 2.22 0 1.605-.015 2.895-.015 3.3 0 .315.225.69.825.57A12.02 12.02 0 0024 12c0-6.63-5.37-12-12-12z" />
                    </svg>
                  </a>
                </div>

                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '12px',
                    marginBottom: '20px',
                  }}
                >
                  <div style={{ flex: 1, height: '1px', background: 'rgba(255,255,255,0.15)' }} />
                  <span style={{ fontSize: '11px', color: '#c4b5fd', opacity: 0.7 }}>or</span>
                  <div style={{ flex: 1, height: '1px', background: 'rgba(255,255,255,0.15)' }} />
                </div>

                {error && (
                  <p style={{ color: '#f87171', fontSize: '12px', textAlign: 'center', marginBottom: '12px' }}>
                    {error}
                  </p>
                )}

                <form onSubmit={handleAuthSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                  <input
                    type="email"
                    placeholder="ex.,usmanjamshed111@gmail.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    style={pillInputStyle}
                    required
                  />

                  {mode === 'signup' && (
                    <input
                      type="text"
                      placeholder="ex.,Usman Ali"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      style={pillInputStyle}
                      required
                    />
                  )}

                  <input
                    type="password"
                    placeholder="Password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    style={pillInputStyle}
                    required
                  />

                  <motion.button
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    type="submit"
                    disabled={loading}
                    style={{ ...whiteSubmitBtnStyle, opacity: loading ? 0.6 : 1 }}
                  >
                    {loading ? 'Sending OTP to Gmail...' : mode === 'signup' ? 'Sign up' : 'Log in'}
                  </motion.button>
                </form>

                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'center',
                    alignItems: 'center',
                    gap: '10px',
                    marginTop: '18px',
                    fontSize: '11.5px',
                    color: '#cbd5e1',
                  }}
                >
                  <span>
                    {mode === 'signup' ? 'Already have an account?' : "Don't have an account?"}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setMode(mode === 'signup' ? 'login' : 'signup');
                      setError('');
                    }}
                    style={{
                      background: 'transparent',
                      color: '#ffffff',
                      border: '1px solid rgba(255, 255, 255, 0.45)',
                      borderRadius: '6px',
                      padding: '3px 10px',
                      fontSize: '11px',
                      fontWeight: 600,
                      cursor: 'pointer',
                    }}
                  >
                    {mode === 'signup' ? 'Log in' : 'Sign up'}
                  </button>
                </div>
              </motion.div>
            ) : (
              <motion.div
                key="2fa"
                initial={{ opacity: 0, x: 25 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -25 }}
                transition={{ duration: 0.35 }}
              >
                <h1 className="pi-title" style={{ fontSize: '32px' }}>
                  2-Step Security
                </h1>
                <p
                  style={{
                    fontSize: '12.5px',
                    color: '#c4b5fd',
                    textAlign: 'center',
                    marginBottom: '16px',
                  }}
                >
                  Enter the 6-digit code sent to <strong>{email}</strong>
                </p>

                {infoMessage && (
                  <p style={{ color: '#4ade80', fontSize: '12px', textAlign: 'center', marginBottom: '12px' }}>
                    {infoMessage}
                  </p>
                )}

                {error && (
                  <p style={{ color: '#f87171', fontSize: '12px', textAlign: 'center', marginBottom: '12px' }}>
                    {error}
                  </p>
                )}

                <form onSubmit={handle2FASubmit}>
                  <div
                    onPaste={handleOtpPaste}
                    style={{
                      display: 'grid',
                      gridTemplateColumns: 'repeat(6, 1fr)',
                      gap: '8px',
                      marginBottom: '22px',
                    }}
                  >
                    {otp.map((digit, index) => (
                      <input
                        key={index}
                        ref={(el) => (otpRefs.current[index] = el)}
                        type="text"
                        inputMode="numeric"
                        maxLength={1}
                        value={digit}
                        onChange={(e) => handleOtpChange(index, e.target.value)}
                        onKeyDown={(e) => handleOtpKeyDown(index, e)}
                        style={{
                          width: '100%',
                          height: '48px',
                          textAlign: 'center',
                          fontSize: '18px',
                          fontWeight: 700,
                          color: '#ffffff',
                          background: 'rgba(18, 5, 36, 0.55)',
                          backdropFilter: 'blur(8px)',
                          border: '1px solid rgba(255, 255, 255, 0.45)',
                          borderRadius: '10px',
                          outline: 'none',
                        }}
                      />
                    ))}
                  </div>

                  <motion.button
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    type="submit"
                    style={whiteSubmitBtnStyle}
                  >
                    Verify & Enter PopIn
                  </motion.button>

                  <button
                    type="button"
                    onClick={() => {
                      setMode(prevMode);
                      setError('');
                    }}
                    style={{
                      width: '100%',
                      background: 'transparent',
                      border: 'none',
                      color: '#c4b5fd',
                      fontSize: '12px',
                      marginTop: '16px',
                      cursor: 'pointer',
                    }}
                  >
                    ← Back to account details
                  </button>
                </form>
              </motion.div>
            )}
          </AnimatePresence>

          {onCancel && (
            <button
              type="button"
              onClick={onCancel}
              style={{
                display: 'block',
                width: '100%',
                background: 'transparent',
                border: 'none',
                color: '#c4b5fd',
                fontSize: '12px',
                cursor: 'pointer',
                marginTop: '14px',
                textAlign: 'center',
                opacity: 0.85,
              }}
            >
              ← Back to Home
            </button>
          )}
        </div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.2 }}
          className="pi-desc"
        >
          PopIn is your interactive digital space to connect, create, and bring bold ideas
          to life. Whether you're a developer, designer, creator, or visionary, PopIn
          delivers real-time 3D experiences, seamless collaboration tools, and two-step
          verified security to help you build and share your world. Pop in, collaborate
          with creators, and turn your imagination into reality.
        </motion.div>
      </div>
    </div>
  );
};

const socialBtnStyle = {
  width: '40px',
  height: '36px',
  borderRadius: '8px',
  border: '1px solid rgba(255, 255, 255, 0.4)',
  background: 'rgba(255, 255, 255, 0.03)',
  color: '#ffffff',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  cursor: 'pointer',
};

const pillInputStyle = {
  width: '100%',
  padding: '11px 16px',
  borderRadius: '9px',
  border: '1px solid rgba(255, 255, 255, 0.45)',
  background: 'rgba(15, 4, 30, 0.45)',
  backdropFilter: 'blur(8px)',
  color: '#ffffff',
  fontSize: '13px',
  outline: 'none',
};

const whiteSubmitBtnStyle = {
  position: 'relative',
  zIndex: 26,
  pointerEvents: 'auto',
  width: '100%',
  padding: '12px',
  marginTop: '8px',
  borderRadius: '9px',
  border: 'none',
  background: '#ffffff',
  color: '#090214',
  fontWeight: 700,
  fontSize: '13px',
  cursor: 'pointer',
  boxShadow: '0 8px 25px rgba(255, 255, 255, 0.18)',
};

export default Login;