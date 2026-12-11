import { lazy, Suspense, useState } from 'react';
import './index.css';
import Login from './Components/Login';

const LandingPage = lazy(() => import('./Components/LandingPage'));

const getInitialUser = () => {
  try {
    const saved = localStorage.getItem('popin_active_user');
    return saved ? JSON.parse(saved) : null;
  } catch {
    return null;
  }
};

const App = () => {
  const [currentUser, setCurrentUser] = useState(getInitialUser);

  const handleLoginSuccess = (userData) => {
    localStorage.setItem('popin_active_user', JSON.stringify(userData));
    setCurrentUser(userData);
  };

  const handleLogout = () => {
    localStorage.removeItem('popin_active_user');
    setCurrentUser(null);
  };

  return (
    <div>
      <Suspense fallback={null}>
        {currentUser ? (
          <LandingPage user={currentUser} onLogout={handleLogout} />
        ) : (
          <Login onLoginSuccess={handleLoginSuccess} />
        )}
      </Suspense>
    </div>
  );
};

export default App;