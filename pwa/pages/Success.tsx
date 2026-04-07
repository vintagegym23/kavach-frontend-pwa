// pages/Success.tsx
import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Navbar from '../../components/Navbar';
import { useToast } from '../../components/ToastProvider';

// Utility to check online status
const useOnlineStatus = () => {
  const [online, setOnline] = useState(navigator.onLine);
  useEffect(() => {
    const handleOnline = () => setOnline(true);
    const handleOffline = () => setOnline(false);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);
  return online;
};

const Success: React.FC = () => {
  const navigate = useNavigate();
  const online = useOnlineStatus();
  const { showToast } = useToast();

  const rawResult = sessionStorage.getItem('challanResult');
  const vehicleNumber = sessionStorage.getItem('currentVehicleNumber');
  const [redirecting, setRedirecting] = useState(false);

  // Safe redirect if session expired
  useEffect(() => {
    if (!rawResult || !vehicleNumber) {
      setRedirecting(true);
      showToast('Session expired. Redirecting to vehicle entry...', 'info');
      const timer = setTimeout(() => navigate('/vehicle-entry'), 1500);
      return () => clearTimeout(timer);
    }
  }, [rawResult, vehicleNumber, navigate, showToast]);

  if (!rawResult || !vehicleNumber) {
    return (
      <div className="flex h-screen w-full items-center justify-center text-gray-400">
        Session expired. Redirecting to vehicle entry...
      </div>
    );
  }

  // Parse challan safely
  let challan: any;
  try {
    challan = JSON.parse(rawResult);
  } catch (err) {
    console.error('Failed to parse challanResult:', err);
    showToast('Session corrupted. Restarting flow.', 'error');
    navigate('/vehicle-entry');
    return null;
  }

  const pendingAmountValue = Number(challan.totalPendingAmount || 0);
  const isCleared = pendingAmountValue <= 0;

  const result = {
    status: isCleared ? 'CLEARED' : 'FLAGGED',
    vehicleNumber,
    pendingAmount: `₹${pendingAmountValue.toLocaleString('en-IN', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })}`,
    timestamp: new Date().toLocaleString(),
    officerName: 'On-Duty Officer',
    checkpostId: 'CURRENT_CHECKPOST',
  };

  // Reset flow and clear all session keys
  const resetFlow = () => {
    const keysToClear = ['currentLogId', 'currentVehicleNumber', 'challanResult'];
    keysToClear.forEach((key) => sessionStorage.removeItem(key));
    navigate('/vehicle-entry');
  };

  return (
    <div className="relative flex h-full min-h-screen w-full flex-col overflow-hidden bg-background-light dark:bg-background-dark font-display text-white">
      <Navbar title="KAVACH V1" />

      <div className="flex-1 overflow-y-auto pb-32 px-4">
        {/* Status */}
        <div className="pt-8 pb-6 flex flex-col items-center justify-center">
          <div className="relative flex items-center justify-center mb-6 w-full max-w-xs">
            <div
              className={`absolute inset-0 ${
                isCleared ? 'bg-success/20' : 'bg-red-500/20'
              } rounded-full`}
              style={{ backdropFilter: 'blur(12px)' }}
            ></div>
            <div
              className={`relative bg-background-dark border-4 ${
                isCleared ? 'border-success' : 'border-red-500'
              } rounded-full p-6 flex items-center justify-center`}
            >
              <span
                className={`material-symbols-outlined ${
                  isCleared ? 'text-success' : 'text-red-500'
                } text-[64px]`}
                style={{ fontVariationSettings: "'FILL' 1" }}
              >
                {isCleared ? 'check_circle' : 'warning'}
              </span>
            </div>
          </div>

          <h1 className="text-white text-4xl font-black tracking-wider uppercase">
            {result.status}
          </h1>
          <p className="text-[#94a3b8] text-sm font-medium text-center">
            {isCleared
              ? 'Vehicle is safe to proceed'
              : 'Vehicle flagged for violations'}
          </p>
        </div>

        {/* Vehicle Plate */}
        <div className="py-2 flex justify-center">
          <div className="bg-surface-dark border-2 border-[#334155] rounded-lg p-4 flex flex-col items-center shadow-lg w-full max-w-sm">
            <p className="text-[#94a3b8] text-xs font-bold tracking-widest uppercase mb-1">
              Vehicle Number
            </p>
            <h2 className="text-white text-[32px] font-black tracking-wider font-mono text-center">
              {result.vehicleNumber}
            </h2>
          </div>
        </div>

        {/* Summary */}
        <div className="mt-4">
          <h3 className="text-sm font-bold uppercase tracking-wider mb-3 opacity-80">
            Transaction Summary
          </h3>
          <div className="grid grid-cols-2 gap-2 bg-surface-dark rounded-xl border border-[#334155]">
            <SummaryItem label="Checkpost ID" value={result.checkpostId} />
            <SummaryItem
              label="Pending Amount"
              value={result.pendingAmount}
              highlight={!isCleared}
            />
            <SummaryItem label="Timestamp" value={result.timestamp} />
            <SummaryItem label="Officer" value={result.officerName} />
          </div>
        </div>

        {/* Sync Status */}
        <div className="py-4 flex justify-center">
          <div className="h-16 rounded-xl bg-surface-dark border border-[#334155] flex items-center justify-center px-4">
            <div className="flex gap-2 items-center text-[#94a3b8]">
              <span className="material-symbols-outlined text-sm">
                {online ? 'cloud_done' : 'cloud_off'}
              </span>
              <span className="text-xs font-medium">
                {online
                  ? 'Log synced to central server'
                  : 'Offline. Log will sync when online'}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Footer Actions */}
      <div className="fixed bottom-0 left-0 w-full bg-background-dark/95 backdrop-blur-md border-t border-[#334155] p-4 flex flex-col gap-3 z-50">
        <button
          onClick={resetFlow}
          className="h-14 rounded-xl bg-primary hover:bg-blue-600 text-white font-bold shadow-lg"
          aria-label="Start new vehicle entry"
        >
          New Vehicle Entry
        </button>
        <button
          onClick={() => navigate('/history')}
          className="h-10 rounded-xl border border-[#334155] text-[#94a3b8] hover:bg-[#1e293b]"
          aria-label="View history"
        >
          View History
        </button>
      </div>
    </div>
  );
};

export default Success;

/* ---------- SummaryItem Component ---------- */
const SummaryItem = ({
  label,
  value,
  highlight = false,
}: {
  label: string;
  value: string;
  highlight?: boolean;
}) => (
  <div
    className={`p-4 border border-[#334155] ${
      highlight ? 'text-red-500 font-bold' : 'text-white'
    }`}
  >
    <p className="text-xs uppercase text-[#94a3b8] mb-1">{label}</p>
    <p className="text-sm">{value}</p>
  </div>
);
