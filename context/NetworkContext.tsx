import React, { createContext, useContext, useEffect, useState, ReactNode } from 'react';

// ---------------------- TYPES ----------------------
type NetworkState = {
  online: boolean;
  effectiveType: string;
};

// ---------------------- CONTEXT ----------------------
const NetworkContext = createContext<NetworkState>({
  online: true,
  effectiveType: 'unknown',
});

// ---------------------- PROVIDER ----------------------
type NetworkProviderProps = {
  children: ReactNode;
};

export const NetworkProvider: React.FC<NetworkProviderProps> = ({ children }) => {
  const [online, setOnline] = useState<boolean>(navigator.onLine);
  const [effectiveType, setEffectiveType] = useState<string>('unknown');

  useEffect(() => {
    // Update online status
    const updateOnlineStatus = () => setOnline(navigator.onLine);

    window.addEventListener('online', updateOnlineStatus);
    window.addEventListener('offline', updateOnlineStatus);

    // Network Information API (if supported)
    const conn = (navigator as any).connection;
    let connListener: (() => void) | null = null;

    if (conn) {
      setEffectiveType(conn.effectiveType || 'unknown');
      connListener = () => setEffectiveType(conn.effectiveType || 'unknown');
      conn.addEventListener('change', connListener);
    }

    // Cleanup listeners
    return () => {
      window.removeEventListener('online', updateOnlineStatus);
      window.removeEventListener('offline', updateOnlineStatus);
      if (conn && connListener) conn.removeEventListener('change', connListener);
    };
  }, []);

  return (
    <NetworkContext.Provider value={{ online, effectiveType }}>
      {children}
    </NetworkContext.Provider>
  );
};

// ---------------------- CUSTOM HOOK ----------------------
export const useNetwork = (): NetworkState => {
  return useContext(NetworkContext);
};
