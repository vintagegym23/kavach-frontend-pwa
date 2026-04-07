import React, { useEffect, useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../../services/api';
import { useToast } from '../../components/ToastProvider';

const CaptchaPage: React.FC = () => {
  const navigate = useNavigate();
  const { showToast } = useToast();
  
  // Use a ref to prevent double-initialization in Strict Mode
  const hasInitialized = useRef(false);

  const [captchaImage, setCaptchaImage] = useState<string | null>(null);
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [captchaInput, setCaptchaInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const logId = sessionStorage.getItem('currentLogId');
  const vehicleNumber = sessionStorage.getItem('currentVehicleNumber');

  useEffect(() => {
    // Only run once even in Strict Mode development
    if (hasInitialized.current) return;
    
    if (!logId || !vehicleNumber) {
      showToast('Session expired. Please start again.', 'error');
      navigate('/');
      return;
    }

    initCaptcha(vehicleNumber);
    hasInitialized.current = true;
  }, [logId, vehicleNumber, navigate, showToast]);

  const initCaptcha = async (vehicleNo: string) => {
    setRefreshing(true);
    try {
      const res = await api.initCaptcha(vehicleNo);
      // Backend already returns 'data:image/png;base64,...' 
      setCaptchaImage(res.captchaImage);
      setSessionId(res.sessionId);
    } catch (err: any) {
      showToast(err.message || 'Failed to load captcha', 'error');
    } finally {
      setRefreshing(false);
    }
  };

  const handleVerify = async () => {
    if (!captchaInput.trim()) {
      showToast('Please enter captcha', 'error');
      return;
    }

    if (!sessionId || !logId) return;

    setLoading(true);
    try {
      const result = await api.fetchChallan(
        captchaInput,
        sessionId,
        logId
      );

      sessionStorage.setItem(
        'currentVehicleData',
        JSON.stringify({
          vehicleNumber,
          ownerName: result.ownerName,
          challanCount: result.challanCount,
          totalPendingAmount: result.totalPendingAmount,
        })
      );

      navigate('/traffic-violation', { replace: true });
    } catch (err: any) {
      showToast(err.message || 'Invalid captcha. Try again.', 'error');
      setCaptchaInput(''); // Clear input on failure
      initCaptcha(vehicleNumber!); // Reload for next attempt
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-black text-white flex flex-col items-center justify-center p-6">
      <div className="bg-gray-900 p-8 rounded-xl border border-gray-800 shadow-2xl flex flex-col items-center max-w-sm w-full">
        <h2 className="text-2xl font-bold mb-2">Verification</h2>
        <p className="text-gray-400 text-sm mb-6">Enter the characters shown below</p>

        <div className="relative mb-6 bg-white p-2 rounded-lg min-h-[80px] flex items-center justify-center w-full">
          {refreshing ? (
            <div className="text-black text-sm animate-pulse">Loading Captcha...</div>
          ) : captchaImage ? (
            <img
              src={captchaImage} // No prefix needed here if backend adds it
              alt="Captcha"
              className="rounded"
            />
          ) : (
            <div className="text-black text-sm">Failed to load</div>
          )}
        </div>

        <input
          type="text"
          value={captchaInput}
          onChange={(e) => setCaptchaInput(e.target.value)}
          placeholder="Captcha code"
          autoFocus
          className="p-3 rounded bg-gray-800 text-white mb-4 w-full text-center text-lg tracking-widest border border-gray-700 focus:border-blue-500 outline-none transition-all"
        />

        <button
          onClick={handleVerify}
          disabled={loading || refreshing}
          className={`w-full py-3 rounded-lg font-bold text-lg transition-all ${
            loading || refreshing 
              ? 'bg-gray-700 cursor-not-allowed' 
              : 'bg-blue-600 hover:bg-blue-500 active:scale-95'
          }`}
        >
          {loading ? 'Verifying...' : 'Verify Vehicle'}
        </button>
        
        <button 
          onClick={() => initCaptcha(vehicleNumber!)}
          className="mt-4 text-sm text-gray-400 hover:text-white underline"
          disabled={loading || refreshing}
        >
          Refresh Captcha
        </button>
      </div>
    </div>
  );
};

export default CaptchaPage;