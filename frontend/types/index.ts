export type User = {
  id: string;
  name: string;
  email: string;
  role: "ADMIN" | "USER";
  createdAt: string;
};

export type ApiList<T> = {
  success: boolean;
  message: string;
  data: T[];
  meta: { page: number; limit: number; total: number; totalPages: number };
};

export type Vehicle = {
  id: string;
  vehicleType: "TM" | "DUMPER";
  registrationNumber: string;
  createdAt: string;
  updatedAt: string;
};

export type Party = {
  id: string;
  name: string;
  gstNumber?: string;
  company: "JAY_ROADWAYS" | "JAY_INFRA";
  createdAt: string;
  updatedAt: string;
};

export type PaymentMode = "NEFT" | "UPI" | "CASH" | "CHEQUE";

export type Payment = {
  id?: string;
  amount: number;
  amountPaise: number;
  receivedDate: string;
  paymentMode: PaymentMode;
  createdAt: string;
};

export type Transaction = {
  id: string;
  serialNumber: number;
  vehicleId: string;
  vehicleIds?: string[];
  partyId: string;
  vehicle?: Vehicle;
  vehicles?: Vehicle[];
  party?: Party;
  fromDate: string;
  toDate: string;
  billNumber: string;
  place?: string;
  billAmount: number;
  payments: Payment[];
  totalReceivedAmount: number;
  pendingAmount: number;
  paymentStatus: "PENDING" | "PARTIALLY_PAID" | "PAID";
  createdAt: string;
  updatedAt: string;
};

export type Driver = {
  id: string;
  name: string;
  mobileNumber: string;
  createdAt: string;
  updatedAt: string;
};

export type DriverTransaction = {
  id: string;
  driverId: string;
  vehicleId: string;
  driver?: Driver;
  vehicle?: Vehicle;
  fromDate: string;
  toDate: string;
  amountGiven: number;
  amountGivenDate: string;
  paymentMode: PaymentMode;
  remark: string;
  createdAt: string;
  updatedAt: string;
};

export type SparePart = {
  id: string;
  partName: string;
  company?: "JAY_ROADWAYS" | "JAY_INFRA";
  vehicleId?: string;
  vehicle?: Vehicle;
  remark?: string;
  providerName: string;
  purchaseDate: string;
  amount: number;
  payments: Payment[];
  totalPaidAmount: number;
  pendingAmount: number;
  paymentStatus: "PENDING" | "PARTIALLY_PAID" | "PAID";
  createdAt: string;
};

export type Activity = {
  id: string;
  serialNumber: number;
  action: string;
  module: string;
  description: string;
  relatedRecordId: string | null;
  dateTime: string;
  performedBy: string;
};
