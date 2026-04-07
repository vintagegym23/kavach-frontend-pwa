import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import logo from '../images/kamareddy police logo.png';


type NavbarProps = {
  title?: string;
};

const Navbar: React.FC<NavbarProps> = ({ title = 'KAVACH V1' }) => {
  const [open, setOpen] = useState(false);
  const navigate = useNavigate();

  // Read from sessionStorage (single source of truth)
  const checkpostId = sessionStorage.getItem('checkpostId');
  const checkpostName = sessionStorage.getItem('checkpostName');

  // PWA install prompt (fires on Android Chrome when app is installable)
  const [installPrompt, setInstallPrompt] = useState<any>(null);
  const [installed, setInstalled] = useState(false);

  useEffect(() => {
    const handleBeforeInstall = (e: Event) => {
      e.preventDefault();
      setInstallPrompt(e);
    };
    const handleInstalled = () => {
      setInstalled(true);
      setInstallPrompt(null);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstall);
    window.addEventListener('appinstalled', handleInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstall);
      window.removeEventListener('appinstalled', handleInstalled);
    };
  }, []);

  const handleInstall = async () => {
    if (!installPrompt) return;
    installPrompt.prompt();
    const { outcome } = await installPrompt.userChoice;
    if (outcome === 'accepted') {
      setInstallPrompt(null);
    }
  };

  const handleLogout = () => {
    // Atomic logout: clear everything and redirect
    sessionStorage.clear();
    navigate('/login', { replace: true });
  };

  return (
    <>
      {/* Top Bar */}
      <header className="sticky top-0 z-30 flex items-center justify-between p-4 bg-background-light dark:bg-background-dark border-b border-gray-200 dark:border-border-dark">
        <button
          onClick={() => setOpen(true)}
          className="flex size-10 items-center justify-center rounded-full hover:bg-black/5 dark:hover:bg-white/10"
          aria-label="Open menu"
        >
          <span className="material-symbols-outlined text-[28px]">
            menu
          </span>
        </button>

        <h1 className="text-lg font-bold">{title}</h1>

        <div className="w-12 h-12 rounded-full bg-white ring-1 ring-black-900/60 shadow-sm flex items-center justify-center">
  <img
    src={logo}
    alt="Kamareddy Police Logo"
    className="w-10 h-auto"
  />
</div>

      </header>

      {/* Overlay */}
      {open && (
        <div
          className="fixed inset-0 bg-black/40 z-40"
          onClick={() => setOpen(false)}
        />
      )}

      {/* Side Drawer */}
      <aside
        className={`fixed top-0 left-0 h-full w-72 bg-background-light dark:bg-background-dark z-50 transform transition-transform ${
          open ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="p-4 border-b border-gray-200 dark:border-border-dark">
          <h2 className="text-lg font-bold text-gray-900 dark:text-white">Checkpost</h2>
          <p className="text-sm text-gray-600 dark:text-gray-300">
            {checkpostId || '—'}
          </p>
          <p className="text-xs text-gray-500 dark:text-gray-400">
            {checkpostName || ''}
          </p>
        </div>

        <nav className="flex flex-col p-4 gap-3">
          <button
            onClick={() => {
              navigate('/vehicle-entry');
              setOpen(false);
            }}
            className="flex items-center gap-3 p-3 rounded-lg text-gray-900 dark:text-white hover:bg-gray-100 dark:hover:bg-white/10"
          >
            <span className="material-symbols-outlined">home</span>
            Home
          </button>

          <button
            onClick={() => {
              navigate('/history');
              setOpen(false);
            }}
            className="flex items-center gap-3 p-3 rounded-lg text-gray-900 dark:text-white hover:bg-gray-100 dark:hover:bg-white/10"
          >
            <span className="material-symbols-outlined">history</span>
            History
          </button>

          <button
            onClick={() => {
              navigate('/tickets');
              setOpen(false);
            }}
            className="flex items-center gap-3 p-3 rounded-lg text-gray-900 dark:text-white hover:bg-gray-100 dark:hover:bg-white/10"
          >
            <span className="material-symbols-outlined">confirmation_number</span>
            Raise a Ticket
          </button>

          {/* ── Install / Download ── */}
          <div className="border-t border-gray-200 dark:border-border-dark pt-3 flex flex-col gap-2">

            {/* Native PWA install — shown on Android Chrome when app is installable */}
            {installPrompt && !installed && (
              <button
                onClick={handleInstall}
                className="flex items-center gap-3 p-3 rounded-lg bg-primary/10 text-primary hover:bg-primary/20 font-medium"
              >
                <span className="material-symbols-outlined">install_mobile</span>
                Install App
              </button>
            )}

            {/* Already installed confirmation */}
            {installed && (
              <div className="flex items-center gap-3 p-3 rounded-lg bg-green-500/10 text-green-500 text-sm font-medium">
                <span className="material-symbols-outlined text-[20px]">check_circle</span>
                App Installed
              </div>
            )}

            {/* APK download — always visible as fallback */}
            <a
              href="/kavach.apk"
              download="KAVACH-v1.apk"
              onClick={() => setOpen(false)}
              className="flex items-center gap-3 p-3 rounded-lg text-gray-900 dark:text-white hover:bg-gray-100 dark:hover:bg-white/10"
            >
              <span className="material-symbols-outlined">android</span>
              Download APK
            </a>
          </div>

          <button
            onClick={handleLogout}
            className="flex items-center gap-3 p-3 rounded-lg text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20"
          >
            <span className="material-symbols-outlined">logout</span>
            Logout
          </button>
        </nav>
      </aside>
    </>
  );
};

export default Navbar;
