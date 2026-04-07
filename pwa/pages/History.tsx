// pages/History.tsx
import React, { useEffect, useState } from 'react';
import { api } from '../../services/api';
import OfflineBanner from '../../components/OfflineBanner';
import Navbar from '../../components/Navbar';
import { useToast } from '../../components/ToastProvider';
import { formatIST } from '../../utils/time';

// Resolve photo URL — new records store full S3 https:// URL, legacy records store filename only
const BACKEND_ROOT = (import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api')
  .replace(/\/api\/?$/, '');

function resolvePhotoUrl(photoUrl: string | null | undefined): string | null {
  if (!photoUrl) return null;
  if (photoUrl.startsWith('http')) return photoUrl;          // S3 full URL
  return `${BACKEND_ROOT}/uploads/${photoUrl}`;              // legacy local filename
}

/* ── Types ──────────────────────────────────────────────────── */

interface Log {
  id: number;
  vehicle_no: string;
  owner_name?: string | null;
  driver_name?: string | null;
  driver_phone?: string | null;
  documents_checked: boolean;
  drunk_and_drive: boolean;
  driver_drunk: boolean;
  suspicious_items: boolean;
  afis_suspect: boolean;
  without_number_plate: boolean;
  detained: boolean;
  property_seized?: string | null;
  remarks?: string | null;
  photo_url?: string | null;
  challan_count: number;
  total_pending_amount: number;
  status: 'cleared' | 'flagged' | 'pending' | string;
  created_at: string | null;
}

/* ── Normaliser — ensures no field can crash the UI ─────────── */

function normalizeLog(raw: any): Log {
  // Backend returns a flat shape — all fields are top-level.
  // Guard every field so a partially-written or legacy response never crashes.
  return {
    id: raw?.id ?? 0,
    vehicle_no: raw?.vehicle_no || '—',
    owner_name: raw?.owner_name ?? null,
    driver_name: raw?.driver_name ?? null,
    driver_phone: raw?.driver_phone ?? null,
    // Flat booleans (backend coerces with !! before sending)
    documents_checked: !!raw?.documents_checked,
    drunk_and_drive: !!raw?.drunk_and_drive,
    driver_drunk: !!raw?.driver_drunk,
    suspicious_items: !!raw?.suspicious_items,
    afis_suspect: !!raw?.afis_suspect,
    without_number_plate: !!raw?.without_number_plate,
    detained: !!raw?.detained,
    // Nullable text
    property_seized: raw?.property_seized ?? null,
    remarks: raw?.remarks ?? null,
    photo_url: raw?.photo_url ?? null,
    // Numbers — backend sends 0 for missing, but guard anyway
    challan_count: Number(raw?.challan_count) || 0,
    total_pending_amount: Number(raw?.total_pending_amount) || 0,
    // Status
    status: raw?.status || 'pending',
    // Timestamp — backend sends created_at (ISO UTC string)
    created_at: raw?.created_at ?? null,
  };
}

/* ── Offline cache key (sessionStorage — PII is session-scoped) */
const CACHE_KEY = 'kavach_history_cache';

function readCache(): Log[] | null {
  try {
    const raw = sessionStorage.getItem(CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

function writeCache(logs: Log[]): void {
  try {
    sessionStorage.setItem(CACHE_KEY, JSON.stringify(logs));
  } catch {
    /* sessionStorage quota exceeded — ignore */
  }
}

/* ── Status badge helper ──────────────────────────────────────  */

function StatusBadge({ status }: { status: string }) {
  const s = (status || '').toLowerCase();
  const cls =
    s === 'cleared'
      ? 'bg-green-700 text-white'
      : s === 'flagged'
      ? 'bg-red-700 text-white'
      : 'bg-yellow-700 text-white'; // pending
  return (
    <span className={`text-xs font-bold px-2 py-1 rounded ${cls}`}>
      {s.toUpperCase() || 'UNKNOWN'}
    </span>
  );
}

/* ── Component ────────────────────────────────────────────────  */

const History: React.FC = () => {
  const [logs, setLogs] = useState<Log[]>([]);
  const [expandedId, setExpandedId] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [offlineData, setOfflineData] = useState(false);
  const [offline, setOffline] = useState(!navigator.onLine);

  const { showToast } = useToast();

  const fetchHistory = async () => {
    setLoading(true);
    try {
      const response = await api.fetchHistory();
      const normalized = (response?.logs ?? []).map(normalizeLog);
      setLogs(normalized);
      writeCache(normalized);
      setOfflineData(false);
    } catch (err: any) {
      if (err.message === 'NETWORK_OFFLINE') {
        const cached = readCache();
        if (cached && cached.length > 0) {
          setLogs(cached);
          setOfflineData(true);
          showToast('Showing cached offline history.', 'info');
        } else {
          showToast('No offline history available.', 'info');
        }
      } else if (err.message === 'Unauthorized') {
        showToast('Session expired. Please login again.', 'error');
        window.location.href = '/login';
      } else {
        showToast('Failed to fetch history.', 'error');
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchHistory();

    const handleOnline = () => {
      setOffline(false);
      fetchHistory();
    };
    const handleOffline = () => setOffline(true);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /* Yes/No indicator — safe for any value */
  const yesNo = (v: unknown) => (
    <span className={v ? 'text-green-500' : 'text-red-400'}>
      {v ? 'Yes' : 'No'}
    </span>
  );

  const safeMoney = (n: unknown) =>
    (Number(n) || 0).toLocaleString('en-IN');

  return (
    <div className="min-h-screen p-4 bg-background-light dark:bg-background-dark">
      <Navbar title="KAVACH V1" />

      {(offline || offlineData) && (
        <OfflineBanner
          message={
            offlineData
              ? 'Showing cached offline history.'
              : 'You are offline. Some features may be unavailable.'
          }
        />
      )}

      <h1 className="text-xl font-bold text-white mb-4">Vehicle History</h1>

      {loading ? (
        <p className="text-gray-400 animate-pulse">Loading…</p>
      ) : logs.length === 0 ? (
        <p className="text-gray-400">No logs available.</p>
      ) : (
        <ul className="space-y-4">
          {logs.map((log) => {
            const expanded = expandedId === log.id;

            return (
              <li
                key={log.id}
                className="bg-surface-dark border border-[#334155] rounded-lg shadow"
              >
                {/* COLLAPSED HEADER */}
                <button
                  onClick={() => setExpandedId(expanded ? null : log.id)}
                  className="w-full text-left p-4"
                >
                  <p className="text-xs text-gray-400">
                    {formatIST(log.created_at)}
                  </p>

                  <div className="flex justify-between items-center mt-1">
                    <h2 className="text-white font-bold text-lg">
                      {log.vehicle_no}
                    </h2>
                    <StatusBadge status={log.status} />
                  </div>

                  <p className="text-sm text-gray-300 mt-1">
                    ₹ {safeMoney(log.total_pending_amount)}
                  </p>
                </button>

                {/* EXPANDED DETAILS */}
                {expanded && (
                  <div className="border-t border-[#334155] p-4 space-y-4 text-sm text-white">

                    {/* Vehicle & Driver */}
                    <section>
                      <h3 className="font-bold mb-1 text-white">Vehicle & Driver</h3>
                      <p>Owner: {log.owner_name || '—'}</p>
                      <p>
                        Driver: {log.driver_name || '—'}{' '}
                        ({log.driver_phone || '—'})
                      </p>
                    </section>

                    {/* Checks */}
                    <section>
                      <h3 className="font-bold mb-1 text-white">Checks Performed</h3>
                      <p>Documents Checked: {yesNo(log.documents_checked)}</p>
                      <p>Drunk & Drive Checked: {yesNo(log.drunk_and_drive)}</p>
                      {log.drunk_and_drive && (
                        <p className="ml-4">→ Driver Drunk: {yesNo(log.driver_drunk)}</p>
                      )}
                      <p>Suspicious Items Checked: {yesNo(log.suspicious_items)}</p>
                      {log.suspicious_items && (
                        <p className="ml-4">→ AFIS Suspect: {yesNo(log.afis_suspect)}</p>
                      )}
                    </section>

                    {/* Action Taken */}
                    <section>
                      <h3 className="font-bold mb-1 text-white">Action Taken</h3>
                      <p>Without / Wrong Number Plate: {yesNo(log.without_number_plate)}</p>
                      <p>Vehicle Detained: {yesNo(log.detained)}</p>
                      <p>Property Seized: {log.property_seized || 'None'}</p>
                    </section>

                    {/* Remarks */}
                    {log.remarks && (
                      <section>
                        <h3 className="font-bold mb-1 text-white">Remarks</h3>
                        <p className="text-gray-300">{log.remarks}</p>
                      </section>
                    )}

                    {/* Photo */}
                    {log.photo_url && (() => {
                      const src = resolvePhotoUrl(log.photo_url);
                      return src ? (
                        <section>
                          <h3 className="font-bold mb-1 text-white">Photo Proof</h3>
                          <img
                            src={src}
                            alt="Proof"
                            loading="lazy"
                            onClick={() => window.open(src, '_blank')}
                            onError={(e) => { (e.target as HTMLImageElement).style.display = 'none'; }}
                            className="w-24 h-24 object-cover rounded border cursor-pointer"
                          />
                          <p className="text-xs text-gray-400 mt-1">
                            Tap to view full image
                          </p>
                        </section>
                      ) : null;
                    })()}

                    {/* Challan */}
                    <section>
                      <h3 className="font-bold mb-1 text-white">E-Challan Summary</h3>
                      <p>Challan Count: {log.challan_count}</p>
                      <p>Total Pending: ₹ {safeMoney(log.total_pending_amount)}</p>
                    </section>

                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}

      <button
        onClick={fetchHistory}
        disabled={loading}
        className="mt-6 w-full px-4 py-3 bg-primary text-white rounded-lg font-bold hover:bg-blue-600 disabled:opacity-50"
      >
        {loading ? 'Refreshing…' : 'Refresh'}
      </button>
    </div>
  );
};

export default History;
