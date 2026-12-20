import { useState } from 'react';
import Login from './Components/Login';
import LandingPage from './Components/LandingPage';

const loadStoredUser = () => {
  try {
    const raw = localStorage.getItem('popin_user');
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
};

function App() {
  const [user, setUser] = useState(loadStoredUser);
  const [showLogin, setShowLogin] = useState(false);

  const handleLogin = (userData) => {
    setUser(userData);
    setShowLogin(false);
    try {
      localStorage.setItem('popin_user', JSON.stringify(userData));
    } catch {
      // Ignore storage quota errors
    }
  };

  const handleLogout = () => {
    setUser(null);
    try {
      localStorage.removeItem('popin_user');
    } catch {
      // Ignore storage errors
    }
  };

  if (showLogin) {
    return (
      <Login
        onLoginSuccess={handleLogin}
        onCancel={() => setShowLogin(false)}
      />
    );
  }

  return (
    <LandingPage
      user={user}
      onLogout={handleLogout}
      onOpenLogin={() => setShowLogin(true)}
    />
  );
}

export default App;