// services/api.ts
import axios, { AxiosError } from 'axios';

/* ---------------------- TYPES ---------------------- */
export type LoginResponse = {
  token: string;
  checkpost: {
    checkpost_id: string;
    name: string;
  };
};

export type Challan = {
  station: string;
  id: string;
  amount: number;
  time: string;
  date: string;
};

export type VehicleChallanData = {
  vehicleNo: string;
  ownerName: string;
  totalPending: number;
  challanCount: number;
  challans: Challan[];
};

/* ---------------------- BASE URL ---------------------- */
const BASE_URL =
  import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api';

/* ------------------- Axios Instance ------------------- */
const apiClient = axios.create({
  baseURL: BASE_URL,
  timeout: 15000,
});

/* ------------------- Auth Interceptor ------------------- */
apiClient.interceptors.request.use((config) => {
  const token = sessionStorage.getItem('authToken');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

/* ------------------- Centralized 401 Handling ------------------- */
apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      sessionStorage.clear();
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

/* ------------------- Generic Request ------------------- */
// M-1: Removed localStorage caching — API responses may contain PII (driver name,
//       phone, owner name). sessionStorage is cleared on tab close; localStorage persists
//       indefinitely and is accessible by any JS on the same origin.
// M-2: Retries are restricted to GET only — retrying POST/PUT risks creating duplicate
//       logs or double-submitting challan state changes.
async function request<T>(
  url: string,
  method: 'GET' | 'POST' | 'PUT',
  body?: any,
  retries = 1
): Promise<T> {
  if (!navigator.onLine) {
    throw new Error('NETWORK_OFFLINE');
  }

  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      const response = await apiClient({
        url,
        method,
        data: body,
      });

      return response.data;
    } catch (err: unknown) {
      if (!navigator.onLine) {
        throw new Error('NETWORK_OFFLINE');
      }

      if (axios.isAxiosError(err)) {
        const axiosError = err as AxiosError<{ error?: string }>;

        if (axiosError.response?.status === 401) {
          throw new Error('Unauthorized');
        }

        if (axiosError.response?.data?.error) {
          throw new Error(axiosError.response.data.error);
        }
      }

      // Only retry idempotent GET requests — never retry POST/PUT (duplicate risk)
      if (method === 'GET' && attempt < retries) {
        await new Promise((r) => setTimeout(r, 500 * (attempt + 1)));
        continue;
      }

      throw err;
    }
  }

  throw new Error('Request failed after retries');
}

/* ------------------- API METHODS ------------------- */
export const api = {
  /* ---------- AUTH ---------- */
  login: (checkpost_id: string, password: string) =>
    request<LoginResponse>(
      '/auth/checkpost/login',
      'POST',
      { checkpost_id, password },
      0
    ),

  /* ---------- LOG CREATION (MULTIPART) ---------- */
  createLog: (formData: FormData) =>
    apiClient
      .post<{ log_id: number }>('/logs/create', formData)
      .then((r) => r.data),

  /* ---------- CAPTCHA ---------- */
  initCaptcha: (vehicleNumber: string) =>
    request<{ captchaImage: string; sessionId: string }>(
      '/echallan/init',
      'POST',
      { vehicle_no: vehicleNumber },
      0
    ),

  fetchChallan: (captcha: string, sessionId: string, logId: string) =>
    request<{
      type: 'CHALLANS_FOUND' | 'ZERO_CHALLANS';
      ownerName: string | null;
      challanCount: number;
      totalPendingAmount: number;
    }>(
      '/echallan/fetch',
      'POST',
      { captchaAnswer: captcha, sessionId, log_id: logId },
      0
    ),

  /* ---------- HISTORY ---------- */
  fetchHistory: (page = 1) =>
    request<{ logs: any[] }>(
      `/logs/history?page=${page}`,
      'GET',
      undefined,
      2
    ),

  /* ---------- CHALLAN DETAILS ---------- */
  getChallanDetails: (logId: string) =>
    request<VehicleChallanData>(
      `/logs/${logId}/challans`,
      'GET',
      undefined,
      2
    ),

  /* ---------- CLOSE LOG (MULTIPART) ---------- */
  closeLog: (logId: string, formData: FormData) => {
    if (!logId) throw new Error('Missing logId');
    return apiClient.put(`/logs/close/${logId}`, formData).then((r) => r.data);
  },

  /* ---------- SAVE OWNER AND CLOSE ---------- */
  // saveOwnerAndClose: async (formData: FormData) => {
  //   const logId = formData.get('logId') as string;
  //   if (!logId) throw new Error('Missing logId in formData');

  //   // Create log first
  //   await api.createLog(formData);

  //   // Then close log
  //   await api.closeLog(logId, formData);

  //   return true;
  // },

  saveOwnerAndClose: async (formData: FormData) => {
    const logId = formData.get('logId') as string;
    if (!logId) throw new Error('Missing logId in formData');
    return api.closeLog(logId, formData);
  },

  /* ---------- CANCEL PENDING LOG ---------- */
  cancelLog: (logId: string) =>
    apiClient.delete(`/logs/cancel/${logId}`).then(r => r.data),

  /* ---------- TICKETS ---------- */
  createTicket: (payload: { issue_type: string; description?: string; location?: string }) =>
    request<{ success: boolean; ticket: any }>(
      '/tickets',
      'POST',
      payload,
      0
    ),
};
