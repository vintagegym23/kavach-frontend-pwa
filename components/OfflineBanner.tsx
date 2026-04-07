import React, { useEffect, useState } from 'react';
import { useNetwork } from '../context/NetworkContext';

const OfflineBanner: React.FC = () => {
  const { online } = useNetwork();
  const [visible, setVisible] = useState(false);
  const [status, setStatus] = useState<'offline' | 'online'>('offline');

  useEffect(() => {
    if (!online) {
      setStatus('offline');
      setVisible(true);
    } else {
      setStatus('online');
      setVisible(true);
      const timer = setTimeout(() => setVisible(false), 3000);
      return () => clearTimeout(timer);
    }
  }, [online]);

  if (!visible) return null;

  return (
    <div
      className={`fixed top-0 left-0 w-full text-center py-2 z-[9999] font-semibold text-sm transition-all ${
        status === 'offline'
          ? 'bg-red-600 text-white'
          : 'bg-green-600 text-white'
      }`}
    >
      {status === 'offline'
        ? '⚠ You are offline. Some features may not work.'
        : '✓ Back Online. Sync restored.'}
    </div>
  );
};

export default OfflineBanner;
