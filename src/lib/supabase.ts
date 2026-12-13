import { createClient } from "@supabase/supabase-js";

const supabaseUrl =
  import.meta.env.VITE_SUPABASE_URL ||
  "https://zqqiutownvnskngusxuv.supabase.co";
const supabaseAnonKey =
  import.meta.env.VITE_SUPABASE_ANON_KEY ||
  "sb_publishable_flAhaMkHozhcDE272MdneA_UoTl2ocj";

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: true,
  },
});

export type PropertyType = "House" | "Condo" | "Land";

export type PropertyAvailabilityStatus =
  | "Available"
  | "Low Availability / Pre-Selling"
  | "On Hold"
  | "Reserved"
  | "Sold"
  | "Unavailable";

export type FinancingMethod =
  | "Cash Payment"
  | "Bank Financing"
  | "Pag-IBIG Financing";

export type PaymentMethod = "GCash" | "Bank Transfer" | "Cash / On-Site";

export type ReservationStatus =
  | "Draft"
  | "Pending"
  | "Pending Payment"
  | "Pending Verification"
  | "Additional Requirements Needed"
  | "Confirmed"
  | "Processing"
  | "Ready for Turnover"
  | "Completed"
  | "Cancelled"
  | "Expired";

export type PaymentStatus =
  | "unverified"
  | "pending_verification"
  | "approved"
  | "rejected";

export interface AgentRecord {
  agent_id: number;
  name: string;
  title: string;
  phone: string;
  email: string;
  status: string;
  avatar: string;
  initials: string;
  color: string;
}

export interface PropertyRecord {
  property_id: number;
  slug: string;
  type: PropertyType;
  name: string;
  price: number;
  reservation_fee: number;
  location: string;
  status: PropertyAvailabilityStatus;
  bedrooms: number | null;
  bathrooms: number | null;
  sqm: string;
  floor_area: string | null;
  lot_area: string | null;
  badge: string;
  badge_class: string;
  description: string;
  features: string[];
  amenities: string[];
  nearby: string[];
  image: string;
  images: string[];
  floor_plan_url: string;
  financing_options: FinancingMethod[];
  hold_expires_at: string | null;
  agent_id: number | null;
}

export interface CustomerProfile {
  user_id: string;
  email: string;
  first_name: string;
  middle_name: string;
  last_name: string;
  full_name: string;
  contact_number: string;
  birthday: string | null;
  civil_status: string;
  street_subdivision: string;
  barangay: string;
  city: string;
  province: string;
  postal_code: string;
  address_notes: string;
}

export interface ReservationRecord {
  reservation_id: string;
  user_id: string;
  property_id: number;
  agent_id: number;
  reservation_number: string;
  receipt_number: string | null;
  status: ReservationStatus;
  client_name: string;
  middle_name: string | null;
  client_email: string;
  client_mobile: string;
  birthdate: string | null;
  civil_status: string | null;
  street_subdivision: string;
  barangay: string;
  city: string;
  province: string;
  postal_code: string;
  address_notes: string | null;
  co_buyer_name: string | null;
  co_buyer_relationship: string | null;
  co_buyer_email: string | null;
  co_buyer_mobile: string | null;
  viewing_date: string | null;
  move_in_date: string | null;
  financing_method: FinancingMethod;
  initial_payment_pct: number;
  loan_term_years: number;
  property_price: number;
  reservation_fee: number;
  down_payment_portion: number;
  remaining_balance: number;
  estimated_monthly: number;
  payment_method: string;
  payment_reference: string | null;
  payment_status: PaymentStatus;
  terms_accepted: boolean;
  terms_accepted_at: string | null;
  terms_version: string;
  expires_at: string | null;
  payment_deadline: string | null;
  cancellation_reason: string | null;
  additional_requirements_note: string | null;
  reviewed_by: string | null;
  reviewed_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface ReservationPaymentRecord {
  payment_id: string;
  reservation_id: string;
  user_id: string;
  payment_method: string;
  payment_reference: string | null;
  proof_path: string | null;
  amount: number;
  status: PaymentStatus;
  rejection_reason: string | null;
  official_receipt_number: string | null;
  verified_by: string | null;
  verified_at: string | null;
  submitted_at: string;
}

export interface ReservationDocumentRecord {
  document_id: string;
  reservation_id: string;
  user_id: string;
  document_type:
    | "government_id"
    | "proof_of_billing"
    | "financing_document"
    | "other";
  is_required: boolean;
  file_name: string;
  file_path: string;
  mime_type: string;
  file_size: number;
  status: "uploaded" | "approved" | "rejected" | "resubmit_required";
  review_note: string | null;
  created_at: string;
}

export interface ReservationHistoryRecord {
  history_id: string;
  reservation_id: string;
  old_status: string | null;
  new_status: string;
  note: string | null;
  reason: string | null;
  changed_by_name: string | null;
  created_at: string;
}

export interface ReservationSettings {
  setting_key: string;
  hold_expiration_hours: number;
  payment_deadline_hours: number;
  terms_version: string;
  terms_content: Record<string, string>;
  payment_instructions: {
    gcash?: { account_name: string; account_number: string; instructions: string };
    bank_transfer?: {
      bank_name: string;
      account_name: string;
      account_number: string;
      instructions: string;
    };
    on_site?: {
      office_address: string;
      office_hours: string;
      instructions: string;
    };
  };
}
