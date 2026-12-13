import { useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  BedDouble,
  Bath,
  Maximize2,
  MapPin,
  Heart,
  Calendar,
  ShieldCheck,
  CheckCircle2,
  Phone,
  Mail,
  Layers,
  Building2,
  Calculator,
  X,
  Info,
  ExternalLink,
  Printer,
  ChevronLeft,
  ChevronRight,
  ZoomIn,
} from "lucide-react";
import { printViewingPass, type ViewingRecord } from "../lib/printDocuments";
import {
  supabase,
  type AgentRecord,
  type FinancingMethod,
  type PropertyRecord,
} from "../lib/supabase";
import {
  calculateFinancingEstimate,
  formatPHP,
  getPropertyStatusStyle,
  isPropertyReservable,
} from "../lib/format";

interface PropertyDetailViewProps {
  property: PropertyRecord;
  agent: AgentRecord | undefined;
  agents: AgentRecord[];
  isFavorite: boolean;
  onToggleFavorite: (propertyId: number) => void;
  onBack: () => void;
  onStartReservation: (property: PropertyRecord) => void;
  onContactAgent: (property: PropertyRecord) => void;
  onGoToTracking?: () => void;
  hasActiveUserRes?: boolean;
  userId?: string | null;
  userEmail?: string | null;
  userName?: string | null;
}

const PROPERTY_COORDS: Record<number, { lat: number; lng: number }> = {
  1: { lat: 10.8003, lng: 122.9765 }, // Silay City
  2: { lat: 10.7375, lng: 122.9672 }, // Talisay City
  3: { lat: 10.5692, lng: 123.0908 }, // Murcia
  4: { lat: 10.684, lng: 122.9563 },  // Bacolod City (Lacson St)
  5: { lat: 10.6968, lng: 122.9657 }, // Bacolod City (Mandalagan)
  6: { lat: 10.5944, lng: 122.8935 }, // Bago City
  7: { lat: 10.6542, lng: 123.0588 }, // Bacolod City (Alangilan)
  8: { lat: 10.8967, lng: 123.0736 }, // Victorias City
  9: { lat: 10.5568, lng: 123.2264 }, // Don Salvador Benedicto
  10: { lat: 10.9491, lng: 123.3075 }, // Cadiz City
  11: { lat: 10.895, lng: 123.4158 },  // Sagay City
  12: { lat: 10.4872, lng: 123.4201 }, // San Carlos City
  13: { lat: 9.9885, lng: 122.8152 },  // Kabankalan City
  14: { lat: 10.4234, lng: 122.9212 }, // La Carlota City
  15: { lat: 10.0989, lng: 122.8712 }, // Himamaylan City
  16: { lat: 9.7524, lng: 122.4046 },  // Sipalay City
};

function addDaysISO(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d.toISOString().split("T")[0];
}

function nextSaturdayISO(): string {
  const d = new Date();
  const diff = (6 - d.getDay() + 7) % 7 || 7;
  d.setDate(d.getDate() + diff);
  return d.toISOString().split("T")[0];
}

export function PropertyDetailView({
  property,
  agent,
  agents,
  isFavorite,
  onToggleFavorite,
  onBack,
  onStartReservation,
  onContactAgent,
  onGoToTracking,
  hasActiveUserRes,
  userId,
  userEmail,
  userName,
}: PropertyDetailViewProps) {
  const gallery =
    property.images && property.images.length > 0
      ? property.images
      : [property.image];
  const [activeImg, setActiveImg] = useState(0);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [mediaTab, setMediaTab] = useState<"photos" | "floorplan">("photos");

  // Interactive financing preview state
  const availableFinancing: FinancingMethod[] =
    property.financing_options && property.financing_options.length > 0
      ? property.financing_options
      : ["Cash Payment", "Bank Financing", "Pag-IBIG Financing"];
  const [calcMethod, setCalcMethod] = useState<FinancingMethod>(
    availableFinancing.includes("Bank Financing")
      ? "Bank Financing"
      : availableFinancing[0]
  );
  const [calcDpPct, setCalcDpPct] = useState(20);
  const [calcTerm, setCalcTerm] = useState(15);

  const estimate = calculateFinancingEstimate(
    property.price,
    property.reservation_fee,
    calcMethod,
    calcDpPct,
    calcTerm
  );

  // Viewing modal state
  const [showViewingModal, setShowViewingModal] = useState(false);
  const [visitorName, setVisitorName] = useState(userName || "");
  const [visitorEmail, setVisitorEmail] = useState(userEmail || "");
  const [visitorPhone, setVisitorPhone] = useState("");
  const [preferredDate, setPreferredDate] = useState("");
  const [preferredTime, setPreferredTime] = useState("10:00 AM");
  const [selectedViewingAgentId, setSelectedViewingAgentId] = useState<number>(
    agent?.agent_id ?? property.agent_id ?? agents[0]?.agent_id ?? 1
  );
  const [bookedSlots, setBookedSlots] = useState<string[]>([]);
  const [viewingNotes, setViewingNotes] = useState("");
  const [viewingSubmitting, setViewingSubmitting] = useState(false);
  const [createdViewing, setCreatedViewing] = useState<ViewingRecord | null>(
    null
  );
  const [viewingError, setViewingError] = useState<string | null>(null);
  const viewingDateInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!showViewingModal || !preferredDate || !selectedViewingAgentId) {
      setBookedSlots([]);
      return;
    }
    supabase
      .rpc("get_booked_viewing_slots", {
        p_agent_id: selectedViewingAgentId,
        p_date: preferredDate,
      })
      .then(({ data }) => {
        setBookedSlots(Array.isArray(data) ? (data as string[]) : []);
      });
  }, [showViewingModal, preferredDate, selectedViewingAgentId]);

  const viewingAgent =
    agents.find((a) => a.agent_id === selectedViewingAgentId) || agent;

  const coords = PROPERTY_COORDS[property.property_id];
  const mapQuery = coords
    ? `loc:${coords.lat},${coords.lng}`
    : property.location;
  const openMapsUrl = coords
    ? `https://www.google.com/maps/search/?api=1&query=${coords.lat},${coords.lng}`
    : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
        property.location
      )}`;

  const quickDates = [
    { label: "Tomorrow", value: addDaysISO(1) },
    { label: "In 2 Days", value: addDaysISO(2) },
    { label: "This Saturday", value: nextSaturdayISO() },
    { label: "Next Week", value: addDaysISO(7) },
  ];

  const reservable = isPropertyReservable(property.status) && !hasActiveUserRes;

  const handleScheduleViewing = async (e: React.FormEvent) => {
    e.preventDefault();
    setViewingError(null);
    if (
      !visitorName.trim() ||
      !visitorEmail.trim() ||
      !visitorPhone.trim() ||
      !preferredDate
    ) {
      setViewingError("Please complete all required viewing fields.");
      return;
    }

    setViewingSubmitting(true);
    try {
      const { data: vData, error } = await supabase
        .from("property_viewings")
        .insert({
          property_id: property.property_id,
          agent_id: selectedViewingAgentId || agent?.agent_id || null,
          user_id: userId ?? null,
          visitor_name: visitorName.trim(),
          visitor_email: visitorEmail.trim(),
          visitor_phone: visitorPhone.trim(),
          preferred_date: preferredDate,
          preferred_time: preferredTime,
          notes: viewingNotes.trim(),
        })
        .select("*")
        .single();
      if (error) throw error;
      setCreatedViewing(vData as ViewingRecord);
    } catch (err: unknown) {
      const msg =
        err && typeof err === "object" && "message" in err
          ? String((err as { message: unknown }).message)
          : "Failed to schedule viewing.";
      setViewingError(msg);
    } finally {
      setViewingSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#FFF0F5] pb-24">
      <div className="max-w-6xl mx-auto px-5 py-8">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#880E4F] hover:text-[#D87093] mb-6 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Properties
        </button>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left Column: Media + Details */}
          <div className="lg:col-span-8 space-y-6">
            {/* Header Card */}
            <div className="bg-white rounded-2xl border border-[#E6B8C2]/70 p-6 shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="px-3 py-1 rounded-full text-xs font-semibold bg-[#FFF0F5] text-[#880E4F] border border-[#E6B8C2]">
                    {property.type}
                  </span>
                  <span
                    className={`px-3 py-1 rounded-full text-xs font-semibold ${getPropertyStatusStyle(
                      property.status
                    )}`}
                  >
                    {property.status}
                  </span>
                  {property.badge && (
                    <span className="px-3 py-1 rounded-full text-xs font-medium bg-[#F9F6F0] text-[#2D2427] border border-[#E6B8C2]/50">
                      {property.badge}
                    </span>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => onToggleFavorite(property.property_id)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full border border-[#E6B8C2] text-xs font-medium text-[#880E4F] hover:bg-[#FFF0F5] transition-colors"
                >
                  <Heart
                    className={`w-4 h-4 ${
                      isFavorite ? "fill-[#D87093] text-[#D87093]" : ""
                    }`}
                  />
                  {isFavorite ? "Saved" : "Save Property"}
                </button>
              </div>

              <h1 className="font-display text-3xl md:text-4xl font-semibold text-[#2D2427]">
                {property.name}
              </h1>
              <p className="mt-2 flex items-start gap-2 text-sm text-[#8a7a7a]">
                <MapPin className="w-4 h-4 text-[#D87093] shrink-0 mt-0.5" />
                <span>{property.location}</span>
              </p>

              {/* Key Specifications */}
              <div className="mt-6 grid grid-cols-2 sm:grid-cols-4 gap-3 pt-5 border-t border-[#E6B8C2]/40">
                <div className="rounded-xl bg-[#FFF0F5]/60 p-3">
                  <p className="text-[11px] uppercase tracking-wider text-[#8a7a7a]">
                    Floor Area
                  </p>
                  <p className="mt-1 flex items-center gap-1.5 text-sm font-semibold text-[#2D2427]">
                    <Maximize2 className="w-4 h-4 text-[#D87093]" />
                    {property.floor_area || property.sqm}
                  </p>
                </div>
                <div className="rounded-xl bg-[#FFF0F5]/60 p-3">
                  <p className="text-[11px] uppercase tracking-wider text-[#8a7a7a]">
                    Lot Area
                  </p>
                  <p className="mt-1 flex items-center gap-1.5 text-sm font-semibold text-[#2D2427]">
                    <Layers className="w-4 h-4 text-[#D87093]" />
                    {property.lot_area || "N/A"}
                  </p>
                </div>
                <div className="rounded-xl bg-[#FFF0F5]/60 p-3">
                  <p className="text-[11px] uppercase tracking-wider text-[#8a7a7a]">
                    Bedrooms
                  </p>
                  <p className="mt-1 flex items-center gap-1.5 text-sm font-semibold text-[#2D2427]">
                    <BedDouble className="w-4 h-4 text-[#D87093]" />
                    {property.bedrooms ?? "N/A"}
                  </p>
                </div>
                <div className="rounded-xl bg-[#FFF0F5]/60 p-3">
                  <p className="text-[11px] uppercase tracking-wider text-[#8a7a7a]">
                    Bathrooms
                  </p>
                  <p className="mt-1 flex items-center gap-1.5 text-sm font-semibold text-[#2D2427]">
                    <Bath className="w-4 h-4 text-[#D87093]" />
                    {property.bathrooms ?? "N/A"}
                  </p>
                </div>
              </div>
            </div>

            {/* Media Gallery & Floor Plan */}
            <div className="bg-white rounded-2xl border border-[#E6B8C2]/70 overflow-hidden shadow-sm">
              <div className="flex border-b border-[#E6B8C2]/50 bg-[#FFF0F5]/50 px-4 pt-3 gap-2">
                <button
                  type="button"
                  onClick={() => setMediaTab("photos")}
                  className={`px-4 py-2.5 text-xs font-semibold uppercase tracking-wider rounded-t-xl border-b-2 transition-colors ${
                    mediaTab === "photos"
                      ? "border-[#D87093] text-[#880E4F] bg-white"
                      : "border-transparent text-[#8a7a7a] hover:text-[#2D2427]"
                  }`}
                >
                  Property Gallery ({gallery.length})
                </button>
                <button
                  type="button"
                  onClick={() => setMediaTab("floorplan")}
                  className={`px-4 py-2.5 text-xs font-semibold uppercase tracking-wider rounded-t-xl border-b-2 transition-colors ${
                    mediaTab === "floorplan"
                      ? "border-[#D87093] text-[#880E4F] bg-white"
                      : "border-transparent text-[#8a7a7a] hover:text-[#2D2427]"
                  }`}
                >
                  Floor Plan & Layout
                </button>
              </div>

              {mediaTab === "photos" ? (
                <div className="p-4">
                  <button
                    type="button"
                    onClick={() => setLightboxOpen(true)}
                    className="group relative w-full h-80 sm:h-[480px] rounded-xl overflow-hidden bg-[#F9F6F0] cursor-zoom-in block text-left"
                    aria-label="View full photo"
                  >
                    <img
                      src={gallery[activeImg] || property.image}
                      alt={`${property.name} view ${activeImg + 1}`}
                      className="w-full h-full object-cover group-hover:scale-[1.01] transition-transform duration-300"
                    />
                    <span className="absolute bottom-3 right-3 px-3 py-1.5 rounded-full bg-white/95 text-[#880E4F] text-xs font-semibold border border-[#E6B8C2] shadow-sm inline-flex items-center gap-1.5">
                      <ZoomIn className="w-3.5 h-3.5" />
                      Click to view full photo
                    </span>
                  </button>
                  {gallery.length > 1 && (
                    <div className="mt-3 grid grid-cols-3 sm:grid-cols-4 gap-3">
                      {gallery.map((imgUrl, idx) => (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => setActiveImg(idx)}
                          className={`h-24 rounded-lg overflow-hidden border-2 transition-all ${
                            activeImg === idx
                              ? "border-[#D87093] ring-2 ring-[#D87093]/25"
                              : "border-transparent opacity-75 hover:opacity-100"
                          }`}
                        >
                          <img
                            src={imgUrl}
                            alt={`Thumbnail ${idx + 1}`}
                            className="w-full h-full object-cover"
                          />
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              ) : (
                <div className="p-6">
                  {property.floor_plan_url ? (
                    <img
                      src={property.floor_plan_url}
                      alt={`${property.name} floor plan`}
                      className="w-full max-h-96 object-contain rounded-xl border border-[#E6B8C2]/50 bg-[#F9F6F0]"
                    />
                  ) : (
                    <div className="rounded-xl border border-dashed border-[#E6B8C2] bg-[#FFF0F5]/50 p-6">
                      <div className="flex items-center justify-between mb-4">
                        <div>
                          <p className="text-xs font-semibold uppercase tracking-wider text-[#D87093]">
                            Architectural Spatial Summary
                          </p>
                          <h3 className="font-display text-xl font-semibold text-[#2D2427]">
                            {property.name} — Unit Layout
                          </h3>
                        </div>
                        <Building2 className="w-6 h-6 text-[#D87093]" />
                      </div>
                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs">
                        <div className="bg-white rounded-lg p-3 border border-[#E6B8C2]/60">
                          <span className="text-[#8a7a7a] block">
                            Floor Area
                          </span>
                          <span className="font-semibold text-[#2D2427]">
                            {property.floor_area || property.sqm}
                          </span>
                        </div>
                        <div className="bg-white rounded-lg p-3 border border-[#E6B8C2]/60">
                          <span className="text-[#8a7a7a] block">
                            Lot Area
                          </span>
                          <span className="font-semibold text-[#2D2427]">
                            {property.lot_area || "Condominium / Title Unit"}
                          </span>
                        </div>
                        <div className="bg-white rounded-lg p-3 border border-[#E6B8C2]/60">
                          <span className="text-[#8a7a7a] block">
                            Configuration
                          </span>
                          <span className="font-semibold text-[#2D2427]">
                            {property.bedrooms ?? 0} BR /{" "}
                            {property.bathrooms ?? 0} BA
                          </span>
                        </div>
                      </div>
                      <p className="mt-4 text-xs text-[#8a7a7a]">
                        Detailed CAD/blueprint floor plans are available upon
                        request through your assigned AM Residences Property
                        Specialist or during an on-site viewing.
                      </p>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Description, Features, Amenities & Nearby */}
            <div className="bg-white rounded-2xl border border-[#E6B8C2]/70 p-6 shadow-sm space-y-6">
              <div>
                <h2 className="font-display text-2xl font-semibold text-[#2D2427] mb-2">
                  Property Overview
                </h2>
                <p className="text-sm text-[#2D2427]/85 leading-relaxed">
                  {property.description}
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-4 border-t border-[#E6B8C2]/40">
                <div>
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-[#880E4F] mb-3">
                    Features & Specifications
                  </h3>
                  <ul className="space-y-2">
                    {property.features.map((feat, i) => (
                      <li
                        key={i}
                        className="flex items-center gap-2 text-sm text-[#2D2427]"
                      >
                        <CheckCircle2 className="w-4 h-4 text-[#D87093] shrink-0" />
                        <span>{feat}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="space-y-5">
                  <div>
                    <h3 className="text-xs font-semibold uppercase tracking-wider text-[#880E4F] mb-3">
                      Amenities
                    </h3>
                    <div className="flex flex-wrap gap-2">
                      {property.amenities.map((am, i) => (
                        <span
                          key={i}
                          className="px-3 py-1 rounded-full text-xs font-medium bg-[#FFF0F5] text-[#880E4F] border border-[#E6B8C2]"
                        >
                          {am}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div>
                    <h3 className="text-xs font-semibold uppercase tracking-wider text-[#880E4F] mb-3">
                      Nearby Establishments
                    </h3>
                    <div className="flex flex-wrap gap-2">
                      {property.nearby.map((nb, i) => (
                        <span
                          key={i}
                          className="px-3 py-1 rounded-full text-xs font-medium bg-[#F9F6F0] text-[#2D2427] border border-[#E6B8C2]/60"
                        >
                          {nb}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Exact Location Map */}
            <div className="bg-white rounded-2xl border border-[#E6B8C2]/70 p-6 shadow-sm space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <MapPin className="w-5 h-5 text-[#D87093]" />
                    <h2 className="font-display text-2xl font-semibold text-[#2D2427]">
                      Exact Property Location
                    </h2>
                  </div>
                  <p className="text-xs text-[#8a7a7a] mt-1">
                    {property.location}
                    {coords
                      ? ` (${coords.lat.toFixed(4)}° N, ${coords.lng.toFixed(
                          4
                        )}° E)`
                      : ""}
                  </p>
                </div>
                <a
                  href={openMapsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full border border-[#E6B8C2] text-xs font-semibold text-[#880E4F] hover:bg-[#FFF0F5] transition-colors"
                >
                  Open Pinned Location
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>

              <div className="rounded-xl overflow-hidden border border-[#E6B8C2]/70 bg-[#F9F6F0] h-72 sm:h-80">
                <iframe
                  title={`${property.name} Location Map`}
                  src={`https://maps.google.com/maps?q=${encodeURIComponent(
                    mapQuery
                  )}&t=&z=16&ie=UTF8&iwloc=&output=embed`}
                  className="w-full h-full border-0"
                  loading="lazy"
                  referrerPolicy="no-referrer-when-downgrade"
                />
              </div>
            </div>

            {/* Estimated Financing Options */}
            <div className="bg-white rounded-2xl border border-[#E6B8C2]/70 p-6 shadow-sm">
              <div className="flex items-center gap-2 mb-4">
                <Calculator className="w-5 h-5 text-[#D87093]" />
                <h2 className="font-display text-2xl font-semibold text-[#2D2427]">
                  Estimated Financing Options
                </h2>
              </div>

              <div className="flex flex-wrap gap-2 mb-5">
                {availableFinancing.map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setCalcMethod(m)}
                    className={`px-4 py-2 rounded-full text-xs font-semibold border transition-all ${
                      calcMethod === m
                        ? "bg-[#D87093] text-white border-[#D87093]"
                        : "bg-white text-[#880E4F] border-[#E6B8C2] hover:bg-[#FFF0F5]"
                    }`}
                  >
                    {m}
                  </button>
                ))}
              </div>

              {calcMethod !== "Cash Payment" && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-5">
                  <div>
                    <label className="block text-xs font-medium text-[#2D2427] mb-1.5">
                      Down Payment: {calcDpPct}% (
                      {formatPHP(estimate.downPaymentTotal)})
                    </label>
                    <input
                      type="range"
                      min={10}
                      max={50}
                      step={5}
                      value={calcDpPct}
                      onChange={(e) => setCalcDpPct(Number(e.target.value))}
                      className="w-full accent-[#D87093]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#2D2427] mb-1.5">
                      Loan Term: {calcTerm} Years
                    </label>
                    <input
                      type="range"
                      min={5}
                      max={30}
                      step={5}
                      value={calcTerm}
                      onChange={(e) => setCalcTerm(Number(e.target.value))}
                      className="w-full accent-[#D87093]"
                    />
                  </div>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 bg-[#FFF0F5]/70 rounded-xl p-4 border border-[#E6B8C2]/60">
                <div>
                  <p className="text-[11px] uppercase tracking-wider text-[#8a7a7a]">
                    Net Down Payment
                  </p>
                  <p className="text-base font-semibold text-[#2D2427] mt-0.5">
                    {formatPHP(estimate.netDownPaymentAfterReservation)}
                  </p>
                  <p className="text-[11px] text-[#8a7a7a]">
                    After reservation fee deduction
                  </p>
                </div>
                <div>
                  <p className="text-[11px] uppercase tracking-wider text-[#8a7a7a]">
                    Loanable Balance
                  </p>
                  <p className="text-base font-semibold text-[#2D2427] mt-0.5">
                    {formatPHP(estimate.remainingBalance)}
                  </p>
                </div>
                <div>
                  <p className="text-[11px] uppercase tracking-wider text-[#8a7a7a]">
                    Est. Monthly Amortization
                  </p>
                  <p className="text-base font-semibold text-[#880E4F] mt-0.5">
                    {calcMethod === "Cash Payment"
                      ? "Full Cash Settlement"
                      : `${formatPHP(estimate.estimatedMonthly)} / mo`}
                  </p>
                  {calcMethod !== "Cash Payment" && (
                    <p className="text-[11px] text-[#8a7a7a]">
                      Indicative {estimate.indicativeAnnualRate}% p.a.
                    </p>
                  )}
                </div>
              </div>

              <p className="mt-3 flex items-start gap-2 text-xs text-[#8a7a7a]">
                <Info className="w-4 h-4 text-[#D87093] shrink-0 mt-0.5" />
                <span>
                  Financing figures shown are indicative estimates only and are
                  subject to buyer eligibility, bank or Pag-IBIG Fund approval,
                  applicable interest rates, and final financing terms.
                </span>
              </p>
            </div>
          </div>

          {/* Right Column: Pricing, Actions, Assigned Agent */}
          <div className="lg:col-span-4 space-y-5 lg:sticky lg:top-24">
            <div className="bg-white rounded-2xl border border-[#E6B8C2] p-6 shadow-md space-y-5">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-[#8a7a7a]">
                  Total Contract Price
                </p>
                <p className="font-display text-3xl font-bold text-[#880E4F] mt-1">
                  {formatPHP(property.price)}
                </p>
              </div>

              <div className="rounded-xl bg-[#FFF0F5] border border-[#E6B8C2]/70 p-4 flex items-center justify-between">
                <div>
                  <p className="text-xs font-medium text-[#2D2427]">
                    Reservation Fee
                  </p>
                  <p className="text-[11px] text-[#8a7a7a]">
                    Deductible from down payment
                  </p>
                </div>
                <p className="text-lg font-bold text-[#880E4F]">
                  {formatPHP(property.reservation_fee)}
                </p>
              </div>

              {!isPropertyReservable(property.status) ? (
                <div className="rounded-xl bg-stone-100 border border-stone-300 p-3.5 text-xs text-stone-700">
                  This property is currently marked as{" "}
                  <strong>{property.status}</strong> and is not available for
                  new online reservations.
                </div>
              ) : hasActiveUserRes ? (
                <div className="rounded-xl bg-amber-50 border border-amber-200 p-3.5 text-xs text-amber-900 space-y-1.5">
                  <p>
                    <strong>Already Reserved by Your Account:</strong> You have
                    already reserved this property. You may still reserve other
                    available properties.
                  </p>
                  {onGoToTracking && (
                    <button
                      type="button"
                      onClick={onGoToTracking}
                      className="font-semibold text-[#880E4F] underline"
                    >
                      View My Reservation
                    </button>
                  )}
                </div>
              ) : null}

              <div className="space-y-3 pt-1">
                <button
                  type="button"
                  disabled={!reservable}
                  onClick={() => onStartReservation(property)}
                  className="btn-primary w-full py-3.5 flex items-center justify-center gap-2"
                >
                  <ShieldCheck className="w-4 h-4" />
                  {hasActiveUserRes
                    ? "Already Reserved by Your Account"
                    : isPropertyReservable(property.status)
                    ? "Reserve This Property"
                    : `Unavailable (${property.status})`}
                </button>

                <button
                  type="button"
                  onClick={() => setShowViewingModal(true)}
                  className="btn-outline w-full py-3 flex items-center justify-center gap-2"
                >
                  <Calendar className="w-4 h-4" />
                  Schedule a Property Viewing
                </button>
              </div>

              <p className="text-[11px] text-[#8a7a7a] text-center leading-relaxed">
                Property viewing is optional. Online reservation places a
                temporary 72-hour hold subject to payment verification and
                document review.
              </p>
            </div>

            {/* Assigned Real Estate Agent */}
            {agent && (
              <div className="bg-white rounded-2xl border border-[#E6B8C2]/70 p-5 shadow-sm">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[#D87093] mb-3">
                  Assigned Property Specialist
                </p>
                <div className="flex items-center gap-3.5">
                  {agent.avatar ? (
                    <img
                      src={agent.avatar}
                      alt={agent.name}
                      className="w-12 h-12 rounded-full object-cover border border-[#E6B8C2]"
                    />
                  ) : (
                    <div
                      className="w-12 h-12 rounded-full flex items-center justify-center text-white font-semibold text-sm"
                      style={{ backgroundColor: agent.color || "#D87093" }}
                    >
                      {agent.initials}
                    </div>
                  )}
                  <div>
                    <p className="font-semibold text-sm text-[#2D2427]">
                      {agent.name}
                    </p>
                    <p className="text-xs text-[#8a7a7a]">{agent.title}</p>
                  </div>
                </div>

                <div className="mt-4 space-y-1.5 text-xs text-[#2D2427]">
                  <p className="flex items-center gap-2">
                    <Phone className="w-3.5 h-3.5 text-[#D87093]" />
                    <span>{agent.phone}</span>
                  </p>
                  <p className="flex items-center gap-2">
                    <Mail className="w-3.5 h-3.5 text-[#D87093]" />
                    <span>{agent.email}</span>
                  </p>
                </div>

                <div className="mt-4 flex flex-col gap-2">
                  <button
                    type="button"
                    onClick={() => onContactAgent(property)}
                    className="w-full py-2 rounded-xl border border-[#E6B8C2] text-xs font-semibold text-[#880E4F] hover:bg-[#FFF0F5] transition-colors"
                  >
                    Chat with Specialist
                  </button>
                  <a
                    href={`mailto:${agent.email}?subject=${encodeURIComponent(
                      `Property Inquiry: ${property.name}`
                    )}&body=${encodeURIComponent(
                      `Hello ${agent.name},\n\nI would like to inquire about ${property.name} (${property.location}).\n\nThank you.`
                    )}`}
                    className="w-full py-2 rounded-xl bg-[#FFF0F5] border border-[#E6B8C2] text-xs font-semibold text-[#880E4F] hover:bg-[#E6B8C2]/40 transition-colors text-center inline-flex items-center justify-center gap-1.5"
                  >
                    <Mail className="w-3.5 h-3.5" />
                    Send Email to Agent
                  </a>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Schedule Viewing Modal */}
      {showViewingModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#2D2427]/55 backdrop-blur-sm p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-md rounded-2xl bg-white border border-[#E6B8C2] shadow-2xl overflow-hidden animate-scale-in">
            <div className="bg-[#FFF0F5] px-6 py-4 border-b border-[#E6B8C2]/60 flex items-center justify-between">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[#D87093]">
                  Private Site Tour
                </p>
                <h3 className="font-display text-xl font-semibold text-[#2D2427]">
                  Schedule a Property Viewing
                </h3>
              </div>
              <button
                type="button"
                onClick={() => {
                  setShowViewingModal(false);
                  setCreatedViewing(null);
                }}
                className="p-1.5 rounded-full text-[#8a7a7a] hover:text-[#880E4F]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6">
              {createdViewing ? (
                <div className="py-2 space-y-4">
                  <div className="text-center space-y-2">
                    <CheckCircle2 className="w-12 h-12 text-emerald-600 mx-auto" />
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-[#D87093]">
                      VIEW-{createdViewing.viewing_id.slice(0, 8).toUpperCase()}
                    </p>
                    <h4 className="font-display text-2xl font-semibold text-[#2D2427]">
                      Viewing Request Recorded
                    </h4>
                    <p className="text-xs text-[#8a7a7a] leading-relaxed">
                      Your site tour for <strong>{property.name}</strong> on{" "}
                      <strong>{preferredDate}</strong> at{" "}
                      <strong>{preferredTime}</strong> has been assigned to{" "}
                      {viewingAgent?.name || "our property specialist"}.
                    </p>
                  </div>

                  <div className="rounded-xl bg-[#FFF0F5] border border-[#E6B8C2] p-4 text-xs space-y-1.5 text-[#2D2427]">
                    <p className="font-semibold text-[#880E4F] uppercase tracking-wider text-[11px]">
                      What Happens Next
                    </p>
                    <p>
                      1. Your specialist will confirm your schedule via SMS or
                      email. No payment or receipt is needed for a viewing.
                    </p>
                    <p>
                      2. Track your viewing status (<em>Requested → Confirmed → Completed</em>) anytime in{" "}
                      <strong>My Reservations</strong>.
                    </p>
                    <p>
                      3. After your tour, proceed directly to{" "}
                      <strong>Reserve This Property</strong> if you wish to
                      hold the unit.
                    </p>
                  </div>

                  <div className="flex flex-col gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() =>
                        printViewingPass(createdViewing, property, viewingAgent)
                      }
                      className="btn-outline w-full py-2.5 text-xs inline-flex items-center justify-center gap-2"
                    >
                      <Printer className="w-3.5 h-3.5" />
                      Print Viewing Pass
                    </button>
                    {reservable && (
                      <button
                        type="button"
                        onClick={() => {
                          setShowViewingModal(false);
                          setCreatedViewing(null);
                          onStartReservation(property);
                        }}
                        className="btn-primary w-full py-2.5 text-xs"
                      >
                        Proceed to Reserve This Property
                      </button>
                    )}
                    {onGoToTracking && (
                      <button
                        type="button"
                        onClick={() => {
                          setShowViewingModal(false);
                          setCreatedViewing(null);
                          onGoToTracking();
                        }}
                        className="text-xs font-semibold text-[#880E4F] hover:underline py-1.5"
                      >
                        Go to My Reservations &amp; Viewings
                      </button>
                    )}
                  </div>
                </div>
              ) : (
                <form onSubmit={handleScheduleViewing} className="space-y-3.5">
                  {viewingError && (
                    <p className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-xl p-3">
                      {viewingError}
                    </p>
                  )}
                  <div>
                    <label className="block text-xs font-medium text-[#2D2427] mb-1">
                      Full Name *
                    </label>
                    <input
                      type="text"
                      required
                      value={visitorName}
                      onChange={(e) => setVisitorName(e.target.value)}
                      className="input-field"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-medium text-[#2D2427] mb-1">
                        Email Address *
                      </label>
                      <input
                        type="email"
                        required
                        value={visitorEmail}
                        onChange={(e) => setVisitorEmail(e.target.value)}
                        className="input-field"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-[#2D2427] mb-1">
                        Mobile Number *
                      </label>
                      <input
                        type="tel"
                        required
                        value={visitorPhone}
                        onChange={(e) => setVisitorPhone(e.target.value)}
                        placeholder="0917 123 4567"
                        className="input-field"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#2D2427] mb-1">
                      Choose / Assign Property Specialist *
                    </label>
                    <select
                      value={selectedViewingAgentId}
                      onChange={(e) =>
                        setSelectedViewingAgentId(Number(e.target.value))
                      }
                      className="input-field"
                    >
                      {agents.map((a) => (
                        <option
                          key={a.agent_id}
                          value={a.agent_id}
                          disabled={a.status !== "Available"}
                        >
                          {a.name} — {a.title} ({a.status})
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#2D2427] mb-1.5">
                      Quick Select Viewing Date *
                    </label>
                    <div className="flex flex-wrap gap-1.5 mb-2.5">
                      {quickDates.map((qd) => (
                        <button
                          key={qd.label}
                          type="button"
                          onClick={() => setPreferredDate(qd.value)}
                          className={`px-3 py-1.5 rounded-full text-[11px] font-semibold border transition-colors ${
                            preferredDate === qd.value
                              ? "bg-[#D87093] text-white border-[#D87093]"
                              : "bg-[#FFF0F5] text-[#880E4F] border-[#E6B8C2] hover:bg-[#E6B8C2]/40"
                          }`}
                        >
                          {qd.label}
                        </button>
                      ))}
                      <button
                        type="button"
                        onClick={() => {
                          const el = viewingDateInputRef.current;
                          if (!el) return;
                          if (typeof el.showPicker === "function") {
                            el.showPicker();
                          } else {
                            el.focus();
                          }
                        }}
                        className="px-3 py-1.5 rounded-full text-[11px] font-semibold border border-[#880E4F] text-[#880E4F] bg-white hover:bg-[#FFF0F5] inline-flex items-center gap-1"
                      >
                        <Calendar className="w-3 h-3" />
                        Pick Date
                      </button>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-medium text-[#2D2427] mb-1">
                        Preferred Date *
                      </label>
                      <input
                        ref={viewingDateInputRef}
                        type="date"
                        required
                        min={new Date().toISOString().split("T")[0]}
                        value={preferredDate}
                        onChange={(e) => setPreferredDate(e.target.value)}
                        className="input-field"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-[#2D2427] mb-1">
                        Preferred Time (9:00 AM – 6:00 PM)
                      </label>
                      <div className="flex gap-1.5 mb-2">
                        {(["AM", "PM"] as const).map((period) => {
                          const isPeriod = preferredTime.endsWith(period);
                          return (
                            <button
                              key={period}
                              type="button"
                              onClick={() =>
                                setPreferredTime(
                                  period === "AM" ? "10:00 AM" : "02:00 PM"
                                )
                              }
                              className={`flex-1 py-1.5 rounded-lg text-xs font-semibold border transition-colors ${
                                isPeriod
                                  ? "bg-[#D87093] text-white border-[#D87093]"
                                  : "bg-[#FFF0F5] text-[#880E4F] border-[#E6B8C2]"
                              }`}
                            >
                              {period}
                            </button>
                          );
                        })}
                      </div>
                      <select
                        value={preferredTime}
                        onChange={(e) => setPreferredTime(e.target.value)}
                        className="input-field"
                      >
                        <optgroup label="Morning (AM · 9:00 AM – 12:00 PM)">
                          {["09:00 AM", "10:00 AM", "11:00 AM"].map((slot) => {
                            const booked = bookedSlots.includes(slot);
                            return (
                              <option key={slot} value={slot} disabled={booked}>
                                {slot}
                                {slot === "09:00 AM" ? " (Opening)" : ""}
                                {booked ? " — Booked" : ""}
                              </option>
                            );
                          })}
                        </optgroup>
                        <optgroup label="Afternoon (PM · 1:00 PM – 6:00 PM)">
                          {[
                            "01:00 PM",
                            "02:00 PM",
                            "03:00 PM",
                            "04:00 PM",
                            "05:00 PM",
                          ].map((slot) => {
                            const booked = bookedSlots.includes(slot);
                            return (
                              <option key={slot} value={slot} disabled={booked}>
                                {slot}
                                {slot === "05:00 PM" ? " (Last Tour)" : ""}
                                {booked ? " — Booked" : ""}
                              </option>
                            );
                          })}
                        </optgroup>
                      </select>
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#2D2427] mb-1">
                      Notes (Optional)
                    </label>
                    <textarea
                      rows={2}
                      value={viewingNotes}
                      onChange={(e) => setViewingNotes(e.target.value)}
                      placeholder="Any specific questions or requests..."
                      className="input-field"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={viewingSubmitting}
                    className="btn-primary w-full py-3"
                  >
                    {viewingSubmitting ? "Submitting..." : "Confirm Viewing Request"}
                  </button>
                </form>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Full-Photo Lightbox Modal (Uncropped / Whole Square View) */}
      {lightboxOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#1a1416]/90 backdrop-blur-sm p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Full property photo view"
          onClick={() => setLightboxOpen(false)}
        >
          <div
            className="relative max-w-4xl w-full bg-white rounded-2xl border border-[#E6B8C2] shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-3 bg-[#FFF0F5] border-b border-[#E6B8C2]/60 flex items-center justify-between">
              <p className="text-xs font-semibold text-[#880E4F]">
                {property.name} — Photo {activeImg + 1} of {gallery.length}
              </p>
              <button
                type="button"
                onClick={() => setLightboxOpen(false)}
                aria-label="Close full photo view"
                className="p-1.5 rounded-full text-[#880E4F] hover:bg-white transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="relative bg-[#F9F6F0] flex items-center justify-center p-4 min-h-[360px] max-h-[75vh]">
              <img
                src={gallery[activeImg] || property.image}
                alt={`${property.name} full view ${activeImg + 1}`}
                className="max-w-full max-h-[68vh] w-auto h-auto object-contain rounded-lg"
              />
              {gallery.length > 1 && (
                <>
                  <button
                    type="button"
                    onClick={() =>
                      setActiveImg(
                        (prev) => (prev - 1 + gallery.length) % gallery.length
                      )
                    }
                    aria-label="Previous photo"
                    className="absolute left-3 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-white/95 border border-[#E6B8C2] text-[#880E4F] flex items-center justify-center shadow-md hover:bg-[#FFF0F5]"
                  >
                    <ChevronLeft className="w-5 h-5" />
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setActiveImg((prev) => (prev + 1) % gallery.length)
                    }
                    aria-label="Next photo"
                    className="absolute right-3 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-white/95 border border-[#E6B8C2] text-[#880E4F] flex items-center justify-center shadow-md hover:bg-[#FFF0F5]"
                  >
                    <ChevronRight className="w-5 h-5" />
                  </button>
                </>
              )}
            </div>

            {gallery.length > 1 && (
              <div className="px-4 py-3 bg-white border-t border-[#E6B8C2]/50 flex justify-center gap-2.5 overflow-x-auto">
                {gallery.map((imgUrl, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setActiveImg(idx)}
                    className={`w-16 h-16 rounded-lg overflow-hidden border-2 shrink-0 ${
                      activeImg === idx
                        ? "border-[#D87093]"
                        : "border-transparent opacity-70 hover:opacity-100"
                    }`}
                  >
                    <img
                      src={imgUrl}
                      alt={`Full view thumbnail ${idx + 1}`}
                      className="w-full h-full object-cover"
                    />
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
