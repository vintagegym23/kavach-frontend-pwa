// pages/VehicleEntry.tsx
import React, { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../../services/api';
import Navbar from '../../components/Navbar';
import { useToast } from '../../components/ToastProvider';
import { useNetwork } from '../../context/NetworkContext';
import TrafficViolationPage from './TrafficViolationPage';

type Step = 'vehicle' | 'captcha' | 'violation';

const steps = [
  { id: 1, label: 'Vehicle Info' },
  { id: 2, label: 'Physical Checks' },
];

const VehicleEntry: React.FC = () => {
  const [step, setStep] = useState<Step>('vehicle');

  // --- Vehicle step ---
  const [vehicleNumber, setVehicleNumber] = useState('');
  const [loading, setLoading] = useState(false);

  // --- Captcha step ---
  const [captchaImage, setCaptchaImage] = useState<string | null>(null);
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [captchaInput, setCaptchaInput] = useState('');
  const [captchaLoading, setCaptchaLoading] = useState(false);
  const [captchaRefreshing, setCaptchaRefreshing] = useState(false);
  const captchaInitialized = useRef(false);

  const navigate = useNavigate();
  const { showToast } = useToast();
  const { online } = useNetwork();

  const normalizeVehicleNumber = (input: string) =>
    input.replace(/[^A-Z0-9]/gi, '').toUpperCase();

  // --- Vehicle step: submit ---
  const handleNext = async () => {
    if (!vehicleNumber.trim()) {
      showToast('Please enter a vehicle number', 'error');
      return;
    }

    setLoading(true);
    try {
      const normalizedVehicle = normalizeVehicleNumber(vehicleNumber);

      const formData = new FormData();
      const defaults: Record<string, string> = {
        vehicle_no: normalizedVehicle,
        owner_name: '',
        driver_name: '',
        driver_phone: '',
        documents_checked: 'false',
        drunk_and_drive: 'false',
        driver_drunk: 'false',
        suspicious_items: 'false',
        afis_suspect: 'false',
        remarks: '',
        without_number_plate: 'false',
        detained: 'false',
        property_seized: '',
      };
      Object.entries(defaults).forEach(([key, value]) => formData.append(key, value));

      if (!online) showToast('Offline mode: Data will sync when connection restores.', 'info');

      const response = await api.createLog(formData);

      sessionStorage.setItem('currentLogId', response.log_id.toString());
      sessionStorage.setItem('currentVehicleNumber', normalizedVehicle);
      sessionStorage.setItem(
        'currentVehicleData',
        JSON.stringify({
          vehicleNumber: normalizedVehicle,
          ownerName: '',
          challanCount: 0,
          totalPendingAmount: 0,
        })
      );

      showToast('Log created successfully.', 'success');
      captchaInitialized.current = false;
      setStep('captcha');
    } catch (error: any) {
      console.error(error);
      if (error.message === 'NETWORK_OFFLINE') {
        showToast('No internet connection. Please reconnect.', 'error');
      } else if (error.message === 'Unauthorized') {
        showToast('Session expired. Please login again.', 'error');
        navigate('/login');
      } else {
        showToast(error.message || 'Failed to create log. Try again.', 'error');
      }
    } finally {
      setLoading(false);
    }
  };

  // --- Captcha: init when step switches to 'captcha' ---
  useEffect(() => {
    if (step !== 'captcha') return;
    if (captchaInitialized.current) return;
    captchaInitialized.current = true;

    const vehicleNo = sessionStorage.getItem('currentVehicleNumber');
    if (!vehicleNo) {
      showToast('Session expired. Please start again.', 'error');
      setStep('vehicle');
      return;
    }
    initCaptcha(vehicleNo);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step]);

  const initCaptcha = async (vehicleNo: string) => {
    setCaptchaRefreshing(true);
    try {
      const res = await api.initCaptcha(vehicleNo);
      setCaptchaImage(res.captchaImage);
      setSessionId(res.sessionId);
    } catch (err: any) {
      showToast(err.message || 'Failed to load captcha', 'error');
    } finally {
      setCaptchaRefreshing(false);
    }
  };

  const handleRefreshCaptcha = () => {
    const vehicleNo = sessionStorage.getItem('currentVehicleNumber');
    if (!vehicleNo) return;
    captchaInitialized.current = false;
    setCaptchaInput('');
    initCaptcha(vehicleNo);
  };

  // Go back to vehicle step and delete the pending log so it doesn't pollute history
  const handleBackToVehicle = async () => {
    const logId = sessionStorage.getItem('currentLogId');
    if (logId) {
      try {
        await api.cancelLog(logId);
      } catch {
        // Best-effort — proceed even if delete fails (e.g. already gone)
      }
    }
    sessionStorage.removeItem('currentLogId');
    sessionStorage.removeItem('currentVehicleNumber');
    sessionStorage.removeItem('currentVehicleData');
    captchaInitialized.current = false;
    setCaptchaInput('');
    setCaptchaImage(null);
    setSessionId(null);
    setStep('vehicle');
  };

  // --- Captcha: verify ---
  const handleVerify = async () => {
    if (!captchaInput.trim()) {
      showToast('Please enter captcha', 'error');
      return;
    }
    const logId = sessionStorage.getItem('currentLogId');
    const vehicleNo = sessionStorage.getItem('currentVehicleNumber');
    if (!sessionId || !logId) return;

    setCaptchaLoading(true);
    try {
      const result = await api.fetchChallan(captchaInput, sessionId, logId);

      if (result.type === 'ZERO_CHALLANS') {
        showToast('No pending challans found for this vehicle.', 'info');
      }

      sessionStorage.setItem(
        'currentVehicleData',
        JSON.stringify({
          vehicleNumber: vehicleNo,
          ownerName: result.ownerName,
          challanCount: result.challanCount,
          totalPendingAmount: result.totalPendingAmount,
        })
      );

      setStep('violation');
    } catch (err: any) {
      const isInvalidCaptcha = err.message === 'Invalid Captcha';
      if (isInvalidCaptcha) {
        showToast('Wrong captcha. Please try again.', 'error');
      } else {
        showToast('Could not verify vehicle. Please check the vehicle number.', 'error');
      }
      setCaptchaInput('');
      if (vehicleNo) initCaptcha(vehicleNo);
    } finally {
      setCaptchaLoading(false);
    }
  };

  const activeStepIndex = step === 'violation' ? 1 : 0;

  return (
    <div className="relative flex h-full min-h-screen w-full flex-col bg-background-light dark:bg-background-dark text-slate-900 dark:text-white">
      <Navbar title="KAVACH V1" />

      {/* Persistent Step Bar */}
      <div className="bg-background-light dark:bg-background-dark pt-2 sticky top-[73px] z-10 shadow-sm dark:shadow-none">
        <div className="flex border-b border-gray-200 dark:border-border-dark px-4 justify-between gap-4">
          {steps.map((s, idx) => {
            const active = idx === activeStepIndex;
            return (
              <div
                key={s.id}
                className={`flex flex-col items-center justify-center border-b-4 pb-[13px] pt-2 flex-1 ${
                  active ? 'border-primary' : 'border-transparent opacity-50'
                }`}
                aria-current={active ? 'step' : undefined}
              >
                <div className="flex items-center gap-2 mb-1">
                  <div
                    className={`flex items-center justify-center w-5 h-5 rounded-full text-[10px] font-bold ${
                      active
                        ? 'bg-primary text-white'
                        : 'border border-slate-400 text-slate-500 bg-transparent'
                    }`}
                  >
                    {s.id}
                  </div>
                  <p
                    className={`text-sm font-bold leading-normal tracking-[0.015em] ${
                      active ? 'text-primary' : 'text-slate-500 dark:text-text-secondary'
                    }`}
                  >
                    {s.label}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Dynamic Content Area */}
      <main className="flex-1">

        {/* ── Step 1a: Vehicle Number Input ── */}
        {step === 'vehicle' && (
          <div className="px-4 py-6 flex flex-col gap-6 pb-28">
            <section className="flex flex-col gap-2">
              <label className="flex flex-col gap-2" htmlFor="vehicle-number">
                <span className="text-slate-900 dark:text-white text-lg font-bold">
                  Vehicle Number
                </span>
                <input
                  id="vehicle-number"
                  aria-label="Vehicle Number"
                  placeholder="TG21AB1234"
                  type="text"
                  value={vehicleNumber}
                  onChange={(e) => setVehicleNumber(normalizeVehicleNumber(e.target.value))}
                  className="form-input w-full h-16 rounded-xl border border-gray-300 dark:border-border-dark bg-white dark:bg-surface-dark px-4 text-2xl font-bold tracking-widest focus:outline-0 focus:ring-2 focus:ring-primary text-slate-900 dark:text-white"
                />
                <p className="text-xs text-slate-500 dark:text-text-secondary">
                  Enter registration number without spaces or dashes.
                </p>
              </label>
            </section>
          </div>
        )}

        {/* ── Step 1b: Captcha Verification ── */}
        {step === 'captcha' && (
          <div className="flex flex-col items-center px-4 py-8">
            <div className="bg-surface-dark border border-border-dark p-8 rounded-xl shadow-2xl flex flex-col items-center max-w-sm w-full">
              <h2 className="text-xl font-bold mb-1 text-white">Vehicle Verification</h2>
              <p className="text-text-secondary text-sm mb-6">
                Enter the characters shown below
              </p>

              {/* Captcha image */}
              <div className="relative mb-6 bg-white p-2 rounded-lg min-h-[80px] flex items-center justify-center w-full">
                {captchaRefreshing ? (
                  <div className="text-black text-sm animate-pulse">Loading Captcha...</div>
                ) : captchaImage ? (
                  <img src={captchaImage} alt="Captcha" className="rounded" />
                ) : (
                  <div className="text-black text-sm">Failed to load</div>
                )}
              </div>

              <input
                type="text"
                value={captchaInput}
                onChange={(e) => setCaptchaInput(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleVerify()}
                placeholder="Captcha code"
                autoFocus
                className="p-3 rounded bg-gray-800 text-white mb-4 w-full text-center text-lg tracking-widest border border-gray-700 focus:border-primary outline-none transition-all"
              />

              <button
                onClick={handleVerify}
                disabled={captchaLoading || captchaRefreshing}
                className={`w-full py-3 rounded-lg font-bold text-lg transition-all ${
                  captchaLoading || captchaRefreshing
                    ? 'bg-gray-700 cursor-not-allowed text-gray-400'
                    : 'bg-primary hover:bg-blue-500 active:scale-95 text-white'
                }`}
              >
                {captchaLoading ? 'Verifying...' : 'Verify Vehicle'}
              </button>

              <button
                onClick={handleRefreshCaptcha}
                className="mt-4 text-sm text-text-secondary hover:text-white underline"
                disabled={captchaLoading || captchaRefreshing}
              >
                Refresh Captcha
              </button>

              <button
                onClick={handleBackToVehicle}
                className="mt-3 flex items-center gap-1 text-sm text-text-secondary hover:text-white"
                disabled={captchaLoading}
              >
                <span className="material-symbols-outlined text-[16px]">arrow_back</span>
                Wrong vehicle number? Go back
              </button>
            </div>
          </div>
        )}

        {/* ── Step 2: Traffic Violation Form ── */}
        {step === 'violation' && <TrafficViolationPage embedded />}

      </main>

      {/* Fixed Bottom Button — vehicle step only */}
      {step === 'vehicle' && (
        <div className="fixed bottom-0 left-0 w-full p-4 bg-background-light/90 dark:bg-background-dark/90 backdrop-blur-md border-t border-gray-200 dark:border-border-dark z-30">
          <button
            onClick={handleNext}
            disabled={loading}
            className="flex w-full items-center justify-center rounded-lg bg-primary py-4 text-white text-base font-bold shadow-lg hover:bg-blue-600 active:scale-[0.98] disabled:opacity-50"
          >
            <span className="mr-2">{loading ? 'Submitting...' : 'Next Step'}</span>
            <span className="material-symbols-outlined text-[20px]">arrow_forward</span>
          </button>
        </div>
      )}
    </div>
  );
};

export default VehicleEntry;
