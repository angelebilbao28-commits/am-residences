export type ListingStatus = "Available" | "Pending Verification" | "Reserved";

export interface CondoTheme {
  id: string;
  name: string;
  tagline: string;
  primaryColor: string;
  paletteSwatches: [string, string, string, string];
  vibe: string;
  livingRoomSpecs: string[];
  bedroomSpecs: string[];
  livingRoomImage: string;
  bedroomImage: string;
  tags: string[];
}

export interface CondoUnit {
  unitNumber: string;
  floor: number;
  tower: string;
  floorAreaSqm: number;
  bedrooms: number;
  bathrooms: number;
  tcp: number;
  reservationFee: number;
  status: ListingStatus;
  themeId: string;
}

export interface LandParcel {
  id: string;
  title: string;
  category: string;
  zoning: string;
  lotAreaSqm: number;
  frontageMeters: number;
  pricePerSqm: number;
  tcp: number;
  reservationFee: number;
  titleStatus: string;
  utilities: string[];
  terrainFeatures: string[];
  status: ListingStatus;
  image: string;
}

export type FinancingTermOption =
  | "Spot Cash"
  | "Deferred Cash"
  | "In-House Financing"
  | "Bank / Pag-IBIG Financing";

export type CheckoutPaymentMethod =
  | "GCash"
  | "InstaPay / Bank Transfer"
  | "Credit / Debit Card";

export interface ReservationForm {
  buyerName: string;
  email: string;
  phone: string;
  civilStatus: "Single" | "Married" | "Widowed" | "Legally Separated";
  tin: string;
  employmentType: "Locally Employed" | "OFW" | "Self-Employed / Business" | "Retired";
  monthlyIncome: number;
  idFile: File | null;
  secondaryIdFile?: File | null;
  incomeFile: File | null;
  selectedPaymentTerm: FinancingTermOption;
  eSignatureChecked: boolean;
}
