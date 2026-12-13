import type {
  FinancingMethod,
  PaymentStatus,
  PropertyAvailabilityStatus,
  ReservationStatus,
} from "./supabase";

export function formatPHP(amount: number | string | null | undefined): string {
  const num = Number(amount ?? 0);
  if (Number.isNaN(num)) return "PHP 0.00";
  return new Intl.NumberFormat("en-PH", {
    style: "currency",
    currency: "PHP",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(num);
}

export function formatDate(value: string | null | undefined): string {
  if (!value) return "Not specified";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return value;
  return d.toLocaleDateString("en-PH", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });
}

export function formatDateTime(value: string | null | undefined): string {
  if (!value) return "Not specified";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return value;
  return d.toLocaleString("en-PH", {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function isPropertyReservable(status: PropertyAvailabilityStatus): boolean {
  return status === "Available" || status === "Low Availability / Pre-Selling";
}

export interface FinancingEstimate {
  totalContractPrice: number;
  reservationFee: number;
  downPaymentTotal: number;
  netDownPaymentAfterReservation: number;
  remainingBalance: number;
  estimatedMonthly: number;
  indicativeAnnualRate: number;
}

export function calculateFinancingEstimate(
  price: number,
  reservationFee: number,
  method: FinancingMethod,
  downPaymentPct: number,
  loanTermYears: number
): FinancingEstimate {
  const totalContractPrice = Math.max(Number(price) || 0, 0);
  const fee = Math.max(Number(reservationFee) || 0, 0);

  if (method === "Cash Payment") {
    return {
      totalContractPrice,
      reservationFee: fee,
      downPaymentTotal: totalContractPrice,
      netDownPaymentAfterReservation: Math.max(totalContractPrice - fee, 0),
      remainingBalance: 0,
      estimatedMonthly: 0,
      indicativeAnnualRate: 0,
    };
  }

  const pct = Math.min(Math.max(downPaymentPct, 10), 50);
  const downPaymentTotal = totalContractPrice * (pct / 100);
  const netDownPaymentAfterReservation = Math.max(downPaymentTotal - fee, 0);
  const remainingBalance = Math.max(totalContractPrice - downPaymentTotal, 0);

  const indicativeAnnualRate = method === "Pag-IBIG Financing" ? 6.25 : 7.25;
  const monthlyRate = indicativeAnnualRate / 100 / 12;
  const months = Math.max(loanTermYears, 1) * 12;

  let estimatedMonthly = 0;
  if (remainingBalance > 0 && monthlyRate > 0) {
    const factor = Math.pow(1 + monthlyRate, months);
    estimatedMonthly =
      (remainingBalance * monthlyRate * factor) / (factor - 1);
  }

  return {
    totalContractPrice,
    reservationFee: fee,
    downPaymentTotal,
    netDownPaymentAfterReservation,
    remainingBalance,
    estimatedMonthly: Math.round(estimatedMonthly * 100) / 100,
    indicativeAnnualRate,
  };
}

export function getPropertyStatusStyle(status: PropertyAvailabilityStatus): string {
  switch (status) {
    case "Available":
      return "bg-emerald-50 text-emerald-800 border border-emerald-200";
    case "Low Availability / Pre-Selling":
      return "bg-amber-50 text-amber-800 border border-amber-200";
    case "On Hold":
      return "bg-orange-50 text-orange-800 border border-orange-200";
    case "Reserved":
      return "bg-rose-50 text-[#880E4F] border border-[#E6B8C2]";
    case "Sold":
    case "Unavailable":
    default:
      return "bg-stone-100 text-stone-700 border border-stone-300";
  }
}

export function getReservationStatusStyle(status: ReservationStatus): string {
  switch (status) {
    case "Draft":
      return "bg-stone-100 text-stone-700 border border-stone-300";
    case "Pending Payment":
      return "bg-amber-50 text-amber-800 border border-amber-200";
    case "Pending":
    case "Pending Verification":
      return "bg-sky-50 text-sky-800 border border-sky-200";
    case "Additional Requirements Needed":
      return "bg-orange-50 text-orange-800 border border-orange-200";
    case "Confirmed":
    case "Processing":
    case "Ready for Turnover":
      return "bg-rose-50 text-[#880E4F] border border-[#E6B8C2]";
    case "Completed":
      return "bg-emerald-50 text-emerald-800 border border-emerald-200";
    case "Cancelled":
    case "Expired":
    default:
      return "bg-red-50 text-red-800 border border-red-200";
  }
}

export function getPaymentStatusLabel(status: PaymentStatus): string {
  switch (status) {
    case "unverified":
      return "Unpaid";
    case "pending_verification":
      return "Pending Verification";
    case "approved":
      return "Approved";
    case "rejected":
      return "Rejected";
  }
}

export function getPaymentStatusStyle(status: PaymentStatus): string {
  switch (status) {
    case "unverified":
      return "bg-stone-100 text-stone-700 border border-stone-300";
    case "pending_verification":
      return "bg-amber-50 text-amber-800 border border-amber-200";
    case "approved":
      return "bg-emerald-50 text-emerald-800 border border-emerald-200";
    case "rejected":
      return "bg-red-50 text-red-800 border border-red-200";
  }
}
