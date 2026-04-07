
// export interface User {
//   id: string;
//   name: string;
//   role: string;
// }

// export interface VehicleLog {
//   logId: string;
//   vehicleNumber: string;
//   status?: string;
//   pendingAmount?: string;
//   timestamp?: string;
//   officerId?: string;
//   checkpostId?: string;
// }

// export interface PhysicalChecks {
//   documentsChecked: boolean;
//   drunkAndDrive: boolean;
//   suspiciousItems: boolean;
// }

// export interface ChallanResponse {
//   status: 'CLEARED' | 'FLAGGED';
//   vehicleNumber: string;
//   pendingAmount: string;
//   timestamp: string;
//   officerName: string;
//   checkpostId: string;
// }


















/* ======================================================
   USER & AUTH
====================================================== */

export interface User {
  id: string;
  name: string;
  role: string;
}

/* ======================================================
   VIOLATION & CHECK DETAILS (Excel-mapped)
====================================================== */

export interface ViolationChecks {
  // Documents
  documents_checked: boolean;

  // Drunk & Drive
  drunk_and_drive: boolean;   // test conducted
  driver_drunk?: boolean;     // result (true = drunk)

  // Suspicious Items
  suspicious_items: boolean;
  afis_suspect?: boolean;     // Papillon AFIS suspect

  // Enforcement outcomes
  without_number_plate?: boolean;
  detained?: boolean;
}

/* ======================================================
   E-CHALLAN SUMMARY
====================================================== */

export interface EchallanSummary {
  challan_count: number;
  total_pending_amount: number;
}

/* ======================================================
   LOG CREATION PAYLOAD (Checkpost → Backend)
   Used BEFORE converting to FormData
====================================================== */

export interface LogPayload {
  vehicle_no: string;

  driver_name?: string;
  driver_phone?: string;

  violation_checks: ViolationChecks;

  remarks?: string;
  property_seized?: string;

  photo?: File | null;
}

/* ======================================================
   LOG RECORD (History / Admin / CSV / Reports)
====================================================== */

export interface LogRecord {
  id: number;

  checkpost_id: string;
  vehicle_no: string;

  status: 'cleared' | 'flagged';

  // Checks & results
  violation_checks: ViolationChecks;

  // Challan summary
  echallan_summary: EchallanSummary;

  // Driver & owner
  owner_name?: string;
  driver_name?: string;
  driver_phone?: string;

  // Additional info
  remarks?: string;
  property_seized?: string;

  // Photo proof
  photo_url?: string;

  // Timestamps
  created_at: string;
  updated_at?: string;
}

/* ======================================================
   HISTORY API RESPONSE
====================================================== */

export interface HistoryResponse {
  success: boolean;
  data: LogRecord[];
  currentPage: number;
  totalPages: number;
}
