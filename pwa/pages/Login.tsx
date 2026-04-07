import React, { useState } from 'react';
import { api } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../components/ToastProvider';
import logo from '../../images/kamareddy police logo.png';

const Login: React.FC = () => {
  const [checkpostId, setCheckpostId] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const { login } = useAuth();
  const { showToast } = useToast();

  const handleLogin = async () => {
    if (!checkpostId || !password) {
      showToast('Enter Checkpost ID and password.', 'error');
      return;
    }

    if (!navigator.onLine) {
      showToast('No internet connection. Please reconnect.', 'info');
      return;
    }

    setLoading(true);
    try {
      const result = await api.login(checkpostId, password);

      // Store auth using context
      login(result.token);

      // Store checkpost info
      sessionStorage.setItem('checkpostId', result.checkpost.checkpost_id);
      sessionStorage.setItem('checkpostName', result.checkpost.name);

      // Navigate
      window.location.href = '/vehicle-entry';
    } catch (err: any) {
      console.error(err);
      if (err.message === 'Unauthorized') showToast('Invalid credentials.', 'error');
      else if (err.message === 'NETWORK_OFFLINE') showToast('No internet connection.', 'info');
      else showToast('Login failed. Check credentials or try later.', 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex flex-col items-center justify-center min-h-screen bg-background-light dark:bg-background-dark p-4">

      {/* Logo */}
      <div className="flex flex-col items-center mb-6">
        <div className="w-28 h-28 sm:w-32 sm:h-32 flex items-center justify-center 
                        bg-white rounded-full 
                        shadow-md ring-4 ring-black-700/70">
          <img
            src={logo}
            alt="Kamareddy Police Logo"
            className="w-20 sm:w-20 md:w-24 h-auto"
          />
        </div>

        <h1 className="mt-4 text-2xl sm:text-3xl font-bold text-white text-center">
          KAVACH V1 Login
        </h1>
      </div>

      {/* Login Form */}
      <div className="flex flex-col w-full max-w-sm gap-4">
        <input
          type="text"
          placeholder="Checkpost ID"
          value={checkpostId}
          onChange={(e) => setCheckpostId(e.target.value)}
          className="p-4 rounded-xl border border-gray-300 dark:border-gray-700 bg-white dark:bg-surface-dark text-gray-900 dark:text-white"
        />
        <input
          type="password"
          placeholder="Password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className="p-4 rounded-xl border border-gray-300 dark:border-gray-700 bg-white dark:bg-surface-dark text-gray-900 dark:text-white"
        />
        <button
          onClick={handleLogin}
          disabled={loading}
          className="bg-primary text-white py-4 rounded-xl font-bold hover:bg-blue-600 disabled:opacity-50 transition-colors"
        >
          {loading ? 'Logging in...' : 'Login'}
        </button>
      </div>
    </div>
  );
};

export default Login;
