// pages/VerifyDetails.tsx
import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Navbar from '../../components/Navbar';
import { useToast } from '../../components/ToastProvider';

interface VerifyData {
  vehicle_no: string;
  owner_name?: string;
  driver_name?: string;
  driver_phone?: string;

  documents_checked: boolean;

  drunk_and_drive: boolean;
  driver_drunk: boolean;

  suspicious_items: boolean;
  afis_suspect: boolean;

  without_number_plate: boolean;
  detained: boolean;
  property_seized?: string;

  remarks?: string;
  photo?: string;
}

const steps = [
  { id: 1, label: 'Vehicle Info' },
  { id: 2, label: 'Verify Details' },
];

const VerifyDetails: React.FC = () => {
  const navigate = useNavigate();
  const { showToast } = useToast();
  const [data, setData] = useState<VerifyData | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const stored = sessionStorage.getItem('currentLogData');
    const ownerData = sessionStorage.getItem('currentVehicleData');

    if (!stored) {
      showToast('Session expired. Please start again.', 'error');
      navigate('/');
      return;
    }

    const parsed = JSON.parse(stored);
    const ownerParsed = ownerData ? JSON.parse(ownerData) : {};

    setData({
      ...parsed,
      owner_name: ownerParsed.ownerName,
    });
  }, [navigate, showToast]);

  if (!data) return null;

  const yesNo = (val: boolean) => (
    <span className={val ? 'text-green-600' : 'text-red-500'}>
      {val ? '✔ Yes' : '✖ No'}
    </span>
  );

  const handleConfirm = () => {
    if (!navigator.onLine) {
      showToast('Offline mode: Log will sync when online.', 'info');
    }
    setLoading(true);
    setTimeout(() => {
      navigate('/traffic-violation');
      setLoading(false);
      showToast('Proceeding to Traffic Violation page.', 'success');
    }, 200); // simulate async/transition
  };

  return (
    <div className="relative flex min-h-screen flex-col pb-24 bg-background-light dark:bg-background-dark text-slate-900 dark:text-white">
      <Navbar title="KAVACH V1" />

      {/* Stepper */}
      <div className="pt-2 sticky top-[73px] z-10 bg-background-light dark:bg-background-dark">
        <div className="flex border-b px-4">
          {steps.map((step, idx) => (
            <div
              key={step.id}
              className={`flex-1 text-center border-b-4 pb-2 ${
                idx === 1 ? 'border-primary text-primary' : 'border-transparent opacity-50'
              }`}
            >
              <p className="font-bold">{step.label}</p>
            </div>
          ))}
        </div>
      </div>

      <main className="flex-1 px-4 py-6 flex flex-col gap-6">

        {/* 1️⃣ Vehicle Summary */}
        <section className="card">
          <h3 className="font-bold text-lg mb-2">Vehicle & Person</h3>
          <p><b>Vehicle No:</b> {data.vehicle_no}</p>
          <p><b>Owner:</b> {data.owner_name || '—'}</p>
          <p><b>Driver:</b> {data.driver_name || '—'} ({data.driver_phone || '—'})</p>
        </section>

        {/* 2️⃣ Violation Review */}
        <section className="card">
          <h3 className="font-bold text-lg mb-2">Violation Checks</h3>
          <p>📄 Documents Checked: {yesNo(data.documents_checked)}</p>
          <p className="mt-2">🍺 Drunk & Drive Checked: {yesNo(data.drunk_and_drive)}</p>
          <p className="ml-4">→ Driver Drunk: {yesNo(data.driver_drunk)}</p>
          <p className="mt-2">🔍 Suspicious Items Checked: {yesNo(data.suspicious_items)}</p>
          <p className="ml-4">→ AFIS Suspect: {yesNo(data.afis_suspect)}</p>
        </section>

        {/* 3️⃣ Action Taken */}
        <section className="card">
          <h3 className="font-bold text-lg mb-2">Action Taken</h3>
          <p>Without / Wrong Number Plate: {yesNo(data.without_number_plate)}</p>
          <p>Vehicle Detained: {yesNo(data.detained)}</p>
          <p>Property Seized: {data.property_seized?.trim() ? data.property_seized : 'None'}</p>
        </section>

        {/* 4️⃣ Remarks */}
        {data.remarks && (
          <section className="card">
            <h3 className="font-bold text-lg mb-2">Remarks</h3>
            <p className="text-sm">{data.remarks}</p>
          </section>
        )}

        {/* 5️⃣ Photo Proof */}
        {data.photo && (
          <section className="card">
            <h3 className="font-bold text-lg mb-2">Photo Proof</h3>
            <img
              src={data.photo}
              alt="Proof"
              className="w-32 h-32 object-cover rounded-lg border cursor-pointer"
              onClick={() => window.open(data.photo, '_blank')}
            />
            <p className="text-xs text-slate-500 mt-1">Tap to view full image</p>
          </section>
        )}
      </main>

      {/* Bottom Actions */}
      <div className="fixed bottom-0 left-0 w-full p-4 bg-background-light/90 dark:bg-background-dark/90 border-t">
        <div className="flex gap-4">
          <button
            onClick={() => navigate(-1)}
            className="flex-1 py-3 rounded-lg border font-bold"
            disabled={loading}
          >
            Back
          </button>
          <button
            onClick={handleConfirm}
            className="flex-1 py-3 rounded-lg bg-primary text-white font-bold disabled:opacity-50"
            disabled={loading}
          >
            {loading ? 'Submitting...' : 'Confirm & Submit'}
          </button>
        </div>
      </div>
    </div>
  );
};

export default VerifyDetails;
