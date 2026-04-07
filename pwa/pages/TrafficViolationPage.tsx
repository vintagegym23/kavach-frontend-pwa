import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../../services/api';
import Resizer from 'react-image-file-resizer';
import { useToast } from '../../components/ToastProvider';
import { useNetwork } from '../../context/NetworkContext';
import CameraCapture from '../components/CameraCapture';

interface TrafficViolationPageProps {
  embedded?: boolean;
}

const TrafficViolationPage: React.FC<TrafficViolationPageProps> = ({ embedded = false }) => {
  const navigate = useNavigate();
  const { showToast } = useToast();
  const { online } = useNetwork();

  const [data, setData] = useState<any>(null);
  const [driverName, setDriverName] = useState('');
  const [mobile, setMobile] = useState('');
  const [isFlagged, setIsFlagged] = useState(false);
  const [saving, setSaving] = useState(false);
  const [openCamera, setOpenCamera] = useState(false);
  const galleryInputRef = React.useRef<HTMLInputElement>(null);

  const [drunkChecked, setDrunkChecked] = useState(false);
  const [driverDrunk, setDriverDrunk] = useState<boolean | null>(null);

  const [suspiciousChecked, setSuspiciousChecked] = useState(false);
  const [afisSuspect, setAfisSuspect] = useState<boolean | null>(null);

  const [remarks, setRemarks] = useState('');
  const [photo, setPhoto] = useState<File | null>(null);

  const [withoutNumberPlate, setWithoutNumberPlate] = useState(false);
  const [detained, setDetained] = useState(false);
  const [propertySeized, setPropertySeized] = useState('');

  const logId = sessionStorage.getItem('currentLogId');

  /**
   * ✅ Effect 1 — Session validation (runs only once)
   * Prevents infinite loop caused by showToast dependency
   */
  useEffect(() => {
    const raw = sessionStorage.getItem('currentVehicleData');

    if (!raw || !logId) {
      showToast('Session expired. Please start again.', 'error');
      navigate('/');
      return;
    }

    try {
      const parsed = JSON.parse(raw);
      setData(parsed);
    } catch (err) {
      console.error('Invalid session data:', err);
      showToast('Session corrupted. Please start again.', 'error');
      navigate('/');
    }
    // intentionally empty dependency array
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /**
   * ✅ Effect 2 — Offline notification (runs only when network changes)
   */
  useEffect(() => {
    if (!online) {
      showToast(
        'Offline mode: Data will sync when connection restores.',
        'info'
      );
    }
  }, [online]); // showToast intentionally excluded to prevent render loop

  const handlePhotoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    Resizer.imageFileResizer(
      file,
      800,
      600,
      'JPEG',
      70,
      0,
      (uri) => {
        const resizedFile = new File([uri as Blob], file.name, {
          type: 'image/jpeg',
        });
        setPhoto(resizedFile);
      },
      'blob'
    );
  };

  const handleLogAndClose = async () => {
    if (!driverName.trim()) {
      showToast('Please enter the driver name', 'error');
      return;
    }

    if (!mobile.match(/^\d{10}$/)) {
      showToast('Please enter a valid 10-digit mobile number', 'error');
      return;
    }

    if (drunkChecked && driverDrunk === null) {
      showToast('Please select Drunk or Not Drunk', 'error');
      return;
    }

    if (suspiciousChecked && afisSuspect === null) {
      showToast('Please select AFIS Suspect or Not Suspect', 'error');
      return;
    }

    setSaving(true);

    try {
      const formData = new FormData();

      formData.append('logId', logId!);
      formData.append('driver_name', driverName);
      formData.append('driver_phone', mobile);
      formData.append('flagVehicle', String(isFlagged));

      // Main checkboxes — always sent as flat fields matching backend destructuring
      formData.append('drunk_and_drive', String(drunkChecked));
      formData.append('suspicious_items', String(suspiciousChecked));

      // Dependents forced to false when main checkbox is off
      formData.append('driver_drunk', String(drunkChecked ? (driverDrunk ?? false) : false));
      formData.append('afis_suspect', String(suspiciousChecked ? (afisSuspect ?? false) : false));

      if (remarks) formData.append('remarks', remarks);
      if (photo) formData.append('photo', photo);

      formData.append(
        'without_number_plate',
        String(withoutNumberPlate)
      );
      formData.append('detained', String(detained));

      if (propertySeized) {
        formData.append('property_seized', propertySeized);
      }

      await api.saveOwnerAndClose(formData);

      showToast('Log updated and closed successfully!', 'success');

      sessionStorage.removeItem('currentLogId');
      sessionStorage.removeItem('currentVehicleData');

      navigate('/');
    } catch (err: any) {
      console.error(err);
      showToast(
        err?.message || 'Failed to save log. Try again.',
        'error'
      );
    } finally {
      setSaving(false);
    }
  };

  if (!data) {
    return (
      <div className={`flex items-center justify-center text-white ${embedded ? 'py-12' : 'min-h-screen'}`}>
        Loading...
      </div>
    );
  }

  return (
    <div className={embedded ? 'p-6 pb-10 text-white' : 'min-h-screen bg-black p-6 text-white'}>
      {openCamera && (
        <CameraCapture
          onCapture={(file: File) => { setPhoto(file); setOpenCamera(false); }}
          onClose={() => setOpenCamera(false)}
        />
      )}
      {/* Vehicle Info */}
      <div className="text-center mb-6">
        <h2 className="text-2xl font-bold">{data.vehicleNumber}</h2>
        <p className="text-lg mt-1">{data.ownerName}</p>
      </div>

      {/* Challan Info */}
      <div className="bg-surface-dark rounded-xl p-4 mb-6 text-center">
        <p className="text-sm text-gray-400 uppercase">Challan Count</p>
        <p className="text-3xl font-bold">{data.challanCount}</p>

        <p className="text-sm text-gray-400 uppercase mt-4">
          Total Pending Amount
        </p>
        <p className="text-3xl font-bold text-red-400">
          ₹{data.totalPendingAmount}
        </p>
      </div>

      {/* Flag Vehicle */}
      <div className={`mb-4 flex items-center gap-3 p-3 rounded-lg border ${
        isFlagged ? 'border-red-500 bg-red-900/20' : 'border-border-dark bg-surface-dark'
      }`}>
        <button
          type="button"
          onClick={() => setIsFlagged(f => !f)}
          className={`w-12 h-6 rounded-full transition-colors flex-shrink-0 relative ${
            isFlagged ? 'bg-red-500' : 'bg-gray-600'
          }`}
        >
          <span
  className={`absolute top-0.5 w-5 h-5 bg-white rounded-full shadow transition-all ${
    isFlagged ? 'left-[26px]' : 'left-[2px]'
  }`}
/>
        </button>
        <span className={`font-medium ${isFlagged ? 'text-red-400' : 'text-gray-400'}`}>
          {isFlagged ? 'Vehicle Flagged' : 'Vehicle Cleared (tap to flag)'}
        </span>
      </div>

      {/* Driver Info */}
      <div className="mb-4">
        <label className="block text-gray-400 text-xs">
          Driver Name
        </label>
        <input
          type="text"
          value={driverName}
          onChange={(e) => setDriverName(e.target.value)}
          className="w-full p-3 rounded-lg bg-surface-dark text-white border border-border-dark focus:outline-none focus:ring-2 focus:ring-primary"
          placeholder="Enter driver name"
        />
      </div>

      <div className="mb-4">
        <label className="block text-gray-400 text-xs">
          Driver Mobile
        </label>
        <input
          type="tel"
          value={mobile}
          onChange={(e) => setMobile(e.target.value)}
          className="w-full p-3 rounded-lg bg-surface-dark text-white border border-border-dark focus:outline-none focus:ring-2 focus:ring-primary"
          placeholder="Enter 10-digit mobile"
        />
      </div>

      {/* Drunk & Drive */}
      <div className="mb-4">
        <label className="text-white text-sm font-medium">
          Drunk & Drive
        </label>

        <div className="flex items-center gap-2 mt-1">
          <input
            type="checkbox"
            checked={drunkChecked}
            onChange={() => {
              setDrunkChecked(!drunkChecked);
              if (drunkChecked) setDriverDrunk(null);
            }}
          />
          <span className="text-white text-sm">
            Checked for Drunk & Drive
          </span>
        </div>

        {drunkChecked && (
          <div className="ml-6 mt-2 flex gap-4">
            <label>
              <input
                type="radio"
                name="driverDrunk"
                checked={driverDrunk === true}
                onChange={() => setDriverDrunk(true)}
              />
              <span className="ml-1">Drunk</span>
            </label>

            <label>
              <input
                type="radio"
                name="driverDrunk"
                checked={driverDrunk === false}
                onChange={() => setDriverDrunk(false)}
              />
              <span className="ml-1">Not Drunk</span>
            </label>
          </div>
        )}
      </div>

      {/* Suspicious Items */}
      <div className="mb-4">
        <label className="text-white text-sm font-medium">
          Suspicious Items
        </label>

        <div className="flex items-center gap-2 mt-1">
          <input
            type="checkbox"
            checked={suspiciousChecked}
            onChange={() => {
              setSuspiciousChecked(!suspiciousChecked);
              if (suspiciousChecked) setAfisSuspect(null);
            }}
          />
          <span className="text-white text-sm">
            Checked for Suspicious Items
          </span>
        </div>

        {suspiciousChecked && (
          <div className="ml-6 mt-2 flex gap-4">
            <label>
              <input
                type="radio"
                name="afisSuspect"
                checked={afisSuspect === true}
                onChange={() => setAfisSuspect(true)}
              />
              <span className="ml-1">AFIS Suspect</span>
            </label>

            <label>
              <input
                type="radio"
                name="afisSuspect"
                checked={afisSuspect === false}
                onChange={() => setAfisSuspect(false)}
              />
              <span className="ml-1">Not Suspect</span>
            </label>
          </div>
        )}
      </div>

      {/* Remarks */}
      <div className="mb-4">
        <label className="block text-gray-400 text-xs">
          Remarks (Optional)
        </label>
        <textarea
          value={remarks}
          onChange={(e) => setRemarks(e.target.value)}
          maxLength={500}
          rows={3}
          className="w-full p-3 rounded-lg bg-surface-dark text-white border border-border-dark focus:outline-none focus:ring-2 focus:ring-primary"
          placeholder="Enter any remarks..."
        />
        <p className="text-xs text-text-secondary mt-0.5 text-right">{remarks.length}/500</p>
      </div>

      {/* Photo Upload */}
      <div className="mb-4">
        <label className="block text-gray-400 text-xs mb-2">
          Photo (Optional)
        </label>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setOpenCamera(true)}
            className="flex-1 flex items-center justify-center gap-2 py-2 rounded-lg bg-surface-dark border border-border-dark text-white text-sm"
          >
            <span className="material-symbols-outlined text-[18px]">photo_camera</span>
            Camera
          </button>
          <button
            type="button"
            onClick={() => galleryInputRef.current?.click()}
            className="flex-1 flex items-center justify-center gap-2 py-2 rounded-lg bg-surface-dark border border-border-dark text-white text-sm"
          >
            <span className="material-symbols-outlined text-[18px]">photo_library</span>
            Gallery
          </button>
        </div>
        <input
          ref={galleryInputRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={handlePhotoChange}
        />
        {photo && (
          <p className="mt-1 text-xs text-green-400 truncate">{photo.name}</p>
        )}
      </div>

      {/* Additional Operations */}
      <div className="mb-4 flex flex-col gap-2">
        <label className="flex items-center gap-2">
          <input
            type="checkbox"
            checked={withoutNumberPlate}
            onChange={() =>
              setWithoutNumberPlate(!withoutNumberPlate)
            }
          />
          <span>Without / Wrong Number Plate</span>
        </label>

        <label className="flex items-center gap-2">
          <input
            type="checkbox"
            checked={detained}
            onChange={() => setDetained(!detained)}
          />
          <span>Vehicle Detained</span>
        </label>

        <input
          type="text"
          placeholder="Property Seized (if any)"
          value={propertySeized}
          onChange={(e) =>
            setPropertySeized(e.target.value)
          }
          className="p-2 rounded-lg bg-surface-dark border border-border-dark text-white mt-1 w-full focus:outline-none focus:ring-2 focus:ring-primary"
        />
      </div>

      <button
        onClick={handleLogAndClose}
        disabled={saving || !online}
        className="w-full bg-blue-600 py-3 rounded-lg text-white font-bold flex justify-center items-center gap-2"
      >
        {saving ? (
          <>
            <span className="loader-border w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></span>
            Saving...
          </>
        ) : (
          'LOG & CLOSE'
        )}
      </button>
    </div>
  );
};

export default TrafficViolationPage;