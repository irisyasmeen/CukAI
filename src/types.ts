export interface CalculationRecord {
  id?: string;
  userId: string;
  productName: string;
  hsCode: string;
  cifValue: number;
  countryOrigin: string;
  importDutyRate: number;
  importDutyAmount: number;
  sstRate: number;
  sstAmount: number;
  exciseDutyRate: number;
  exciseDutyAmount: number;
  totalLandedCost: number;
  createdAt: any;
}

export interface UserProfile {
  uid: string;
  displayName: string | null;
  email: string | null;
  photoURL: string | null;
  role: "user" | "admin";
}
