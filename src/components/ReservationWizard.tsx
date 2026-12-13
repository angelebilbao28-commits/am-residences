import { useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Building2,
  Calculator,
  Calendar,
  Check,
  CheckCircle2,
  Clock,
  CreditCard,
  Eye,
  FileText,
  Info,
  Mail,
  MapPin,
  Phone,
  ShieldCheck,
  Trash2,
  Upload,
  UserCheck,
  AlertCircle,
  Printer,
} from "lucide-react";
import { printReservationAcknowledgment } from "../lib/printDocuments";
import {
  supabase,
  type AgentRecord,
  type CustomerProfile,
  type FinancingMethod,
  type PaymentMethod,
  type PropertyRecord,
  type ReservationRecord,
  type ReservationSettings,
} from "../lib/supabase";
import {
  calculateFinancingEstimate,
  formatDateTime,
  formatPHP,
  getPaymentStatusLabel,
  getPropertyStatusStyle,
  getReservationStatusStyle,
} from "../lib/format";
import { NEGROS_OCCIDENTAL_LOCATIONS } from "../data/negrosLocations";

interface StagedDoc {
  type: "government_id" | "financing_document";
  label: string;
  required: boolean;
  file: File | null;
  previewUrl: string | null;
}

interface ReservationWizardProps {
  property: PropertyRecord;
  agent: AgentRecord | undefined;
  agents: AgentRecord[];
  userId: string;
  userEmail: string;
  userMeta?: Record<string, string>;
  customerProfile: CustomerProfile | null;
  settings: ReservationSettings | null;
  onBackToProperty: () => void;
  onGoToTracking: () => void;
  onReservationCompleted: () => void;
}

const STEPS = [
  { num: 1, title: "Property" },
  { num: 2, title: "Agent" },
  { num: 3, title: "Schedule" },
  { num: 4, title: "Computation" },
  { num: 5, title: "Reservation Details" },
  { num: 6, title: "Payment" },
  { num: 7, title: "Confirmation" },
];

const MAX_FILE_BYTES = 10 * 1024 * 1024;
const ALLOWED_MIME = [
  "application/pdf",
  "image/jpeg",
  "image/png",
  "image/webp",
];

export function ReservationWizard({
  property,
  agent,
  agents,
  userId,
  userEmail,
  userMeta,
  customerProfile,
  settings,
  onBackToProperty,
  onGoToTracking,
  onReservationCompleted,
}: ReservationWizardProps) {
  const [step, setStep] = useState<number>(1);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // Step 2: Agent
  const [selectedAgentId, setSelectedAgentId] = useState<number>(
    agent?.agent_id ?? property.agent_id ?? agents[0]?.agent_id ?? 1
  );
  const activeAgent =
    agents.find((a) => a.agent_id === selectedAgentId) || agent || agents[0];

  // Step 3: Schedule
  const [viewingDate, setViewingDate] = useState<string>("");
  const [viewingTime, setViewingTime] = useState<string>("10:00 AM");
  const [moveInDate, setMoveInDate] = useState<string>("");
  const step3DateRef = useRef<HTMLInputElement>(null);
  const moveInDateRef = useRef<HTMLInputElement>(null);
  const birthdateRef = useRef<HTMLInputElement>(null);

  const addDaysISO = (days: number) => {
    const d = new Date();
    d.setDate(d.getDate() + days);
    return d.toISOString().split("T")[0];
  };

  // Step 4: Computation (Financing)
  const availableFinancing: FinancingMethod[] =
    property.financing_options && property.financing_options.length > 0
      ? property.financing_options
      : ["Cash Payment", "Bank Financing", "Pag-IBIG Financing"];
  const [financingMethod, setFinancingMethod] = useState<FinancingMethod>(
    availableFinancing.includes("Bank Financing")
      ? "Bank Financing"
      : availableFinancing[0]
  );
  const [downPaymentPct, setDownPaymentPct] = useState<number>(20);
  const [loanTermYears, setLoanTermYears] = useState<number>(15);

  // Step 5: Reservation Details (Buyer Info + Documents + Agreement)
  const defaultCityObj = NEGROS_OCCIDENTAL_LOCATIONS[0];
  const defaultBrgyName = Object.keys(defaultCityObj.barangays)[0];
  const defaultStreetName = defaultCityObj.barangays[defaultBrgyName][0];

  const [firstName, setFirstName] = useState(
    customerProfile?.first_name || userMeta?.first_name || ""
  );
  const [middleName, setMiddleName] = useState(
    customerProfile?.middle_name || ""
  );
  const [lastName, setLastName] = useState(
    customerProfile?.last_name || userMeta?.last_name || ""
  );
  const [email, setEmail] = useState(customerProfile?.email || userEmail || "");
  const [mobile, setMobile] = useState(
    customerProfile?.contact_number || userMeta?.contact_number || ""
  );
  const [birthdate, setBirthdate] = useState(customerProfile?.birthday || "");
  const [civilStatus, setCivilStatus] = useState(
    customerProfile?.civil_status || "Single"
  );
  const [province, setProvince] = useState("Negros Occidental");
  const [city, setCity] = useState(
    customerProfile?.city &&
      NEGROS_OCCIDENTAL_LOCATIONS.some((c) => c.city === customerProfile.city)
      ? customerProfile.city
      : defaultCityObj.city
  );
  const [barangay, setBarangay] = useState(
    customerProfile?.barangay || defaultBrgyName
  );
  const [street, setStreet] = useState(
    customerProfile?.street_subdivision || defaultStreetName
  );
  const [customStreet, setCustomStreet] = useState("");
  const [postalCode, setPostalCode] = useState(
    customerProfile?.postal_code || defaultCityObj.postalCode
  );
  const [addressNotes, setAddressNotes] = useState(
    customerProfile?.address_notes || ""
  );

  const [hasCoBuyer, setHasCoBuyer] = useState(false);
  const [coBuyerName, setCoBuyerName] = useState("");
  const [coBuyerRel, setCoBuyerRel] = useState("");
  const [coBuyerEmail, setCoBuyerEmail] = useState("");
  const [coBuyerMobile, setCoBuyerMobile] = useState("");

  useEffect(() => {
    if (customerProfile) {
      setFirstName(
        (prev) => prev || customerProfile.first_name || userMeta?.first_name || ""
      );
      setMiddleName((prev) => prev || customerProfile.middle_name || "");
      setLastName(
        (prev) => prev || customerProfile.last_name || userMeta?.last_name || ""
      );
      setEmail((prev) => prev || customerProfile.email || userEmail || "");
      setMobile(
        (prev) =>
          prev || customerProfile.contact_number || userMeta?.contact_number || ""
      );
      setBirthdate((prev) => prev || customerProfile.birthday || "");
      setCivilStatus((prev) => prev || customerProfile.civil_status || "Single");
      if (
        customerProfile.city &&
        NEGROS_OCCIDENTAL_LOCATIONS.some((c) => c.city === customerProfile.city)
      ) {
        setCity(customerProfile.city);
      }
      if (customerProfile.barangay) setBarangay(customerProfile.barangay);
      if (customerProfile.street_subdivision) {
        setStreet(customerProfile.street_subdivision);
      }
      setProvince("Negros Occidental");
      if (customerProfile.postal_code) setPostalCode(customerProfile.postal_code);
      setAddressNotes((prev) => prev || customerProfile.address_notes || "");
    }
  }, [customerProfile, userEmail, userMeta]);

  const activeCityObj =
    NEGROS_OCCIDENTAL_LOCATIONS.find((c) => c.city === city) ||
    NEGROS_OCCIDENTAL_LOCATIONS[0];
  const barangayOptions = Object.keys(activeCityObj.barangays);
  const activeBarangay = barangayOptions.includes(barangay)
    ? barangay
    : barangayOptions[0];
  const streetOptions = activeCityObj.barangays[activeBarangay] || [];
  const effectiveStreet =
    street === "__OTHER__" ? customStreet.trim() : street || streetOptions[0] || "";

  const [docs, setDocs] = useState<StagedDoc[]>([
    {
      type: "government_id",
      label: "Valid Government-Issued Identification",
      required: true,
      file: null,
      previewUrl: null,
    },
    {
      type: "financing_document",
      label: "Supporting Financing Documents (COE / Payslips / ITR)",
      required: false,
      file: null,
      previewUrl: null,
    },
  ]);
  const [previewDoc, setPreviewDoc] = useState<StagedDoc | null>(null);
  const [termsAccepted, setTermsAccepted] = useState(false);

  // Step 6: Payment
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("GCash");
  const [paymentReference, setPaymentReference] = useState("");
  const [paymentProofFile, setPaymentProofFile] = useState<File | null>(null);
  const [submitPaymentNow, setSubmitPaymentNow] = useState(true);

  // Step 7: Confirmation
  const [createdReservation, setCreatedReservation] =
    useState<ReservationRecord | null>(null);

  const estimate = calculateFinancingEstimate(
    property.price,
    property.reservation_fee,
    financingMethod,
    downPaymentPct,
    loanTermYears
  );

  const handleDocSelect = (
    type: StagedDoc["type"],
    file: File | undefined
  ) => {
    setError(null);
    if (!file) return;
    if (!ALLOWED_MIME.includes(file.type)) {
      setError("Accepted document formats: PDF, JPG, PNG, or WEBP only.");
      return;
    }
    if (file.size > MAX_FILE_BYTES) {
      setError("Each document must not exceed 10 MB.");
      return;
    }
    const previewUrl = file.type.startsWith("image/")
      ? URL.createObjectURL(file)
      : null;
    setDocs((prev) =>
      prev.map((d) => (d.type === type ? { ...d, file, previewUrl } : d))
    );
  };

  const handleDocRemove = (type: StagedDoc["type"]) => {
    setDocs((prev) =>
      prev.map((d) => {
        if (d.type === type) {
          if (d.previewUrl) URL.revokeObjectURL(d.previewUrl);
          return { ...d, file: null, previewUrl: null };
        }
        return d;
      })
    );
  };

  const handlePaymentProofSelect = (file: File | undefined) => {
    setError(null);
    if (!file) return;
    if (!ALLOWED_MIME.includes(file.type)) {
      setError("Accepted payment proof formats: PDF, JPG, PNG, or WEBP.");
      return;
    }
    if (file.size > MAX_FILE_BYTES) {
      setError("Payment proof file must not exceed 10 MB.");
      return;
    }
    setPaymentProofFile(file);
  };

  const validateCurrentStep = (): boolean => {
    setError(null);
    if (step === 5) {
      if (
        !firstName.trim() ||
        !lastName.trim() ||
        !email.trim() ||
        !mobile.trim() ||
        !birthdate ||
        !effectiveStreet ||
        !activeBarangay ||
        !city.trim() ||
        !province.trim() ||
        !postalCode.trim()
      ) {
        setError(
          "Please complete all required buyer identification and residential address fields."
        );
        return false;
      }
      // Persist buyer details immediately to customers profile for automatic fill-up
      const fullName = [firstName.trim(), middleName.trim(), lastName.trim()]
        .filter(Boolean)
        .join(" ");
      supabase
        .from("customers")
        .upsert({
          user_id: userId,
          email: email.trim(),
          first_name: firstName.trim(),
          middle_name: middleName.trim(),
          last_name: lastName.trim(),
          full_name: fullName,
          contact_number: mobile.trim(),
          birthday: birthdate || null,
          civil_status: civilStatus,
          street_subdivision: effectiveStreet,
          barangay: activeBarangay,
          city: city.trim(),
          province: "Negros Occidental",
          postal_code: postalCode.trim(),
          address_notes: addressNotes.trim(),
        })
        .then(() => {});
      if (hasCoBuyer && !coBuyerName.trim()) {
        setError(
          "Please enter the co-buyer's full name or uncheck the co-buyer option."
        );
        return false;
      }
      const missingRequired = docs.filter((d) => d.required && !d.file);
      if (missingRequired.length > 0) {
        setError(
          `Please upload all required documents: ${missingRequired
            .map((d) => d.label)
            .join(", ")}.`
        );
        return false;
      }
      if (!termsAccepted) {
        setError(
          "You must acknowledge and accept the Reservation Terms & Conditions before proceeding."
        );
        return false;
      }
    }
    return true;
  };

  const nextStep = () => {
    if (validateCurrentStep()) {
      setStep((s) => Math.min(s + 1, 7));
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  const prevStep = () => {
    setError(null);
    setStep((s) => Math.max(s - 1, 1));
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleFinalSubmit = async () => {
    setError(null);
    const isElectronic =
      paymentMethod === "GCash" || paymentMethod === "Bank Transfer";
    if (submitPaymentNow && isElectronic) {
      if (!paymentReference.trim()) {
        setError("Please enter your electronic transaction reference number.");
        return;
      }
      if (!paymentProofFile) {
        setError("Please upload your proof of payment screenshot or receipt.");
        return;
      }
    }

    setSubmitting(true);
    try {
      const fullName = [firstName.trim(), middleName.trim(), lastName.trim()]
        .filter(Boolean)
        .join(" ");

      await supabase.from("customers").upsert({
        user_id: userId,
        email: email.trim(),
        first_name: firstName.trim(),
        middle_name: middleName.trim(),
        last_name: lastName.trim(),
        full_name: fullName,
        contact_number: mobile.trim(),
        birthday: birthdate || null,
        civil_status: civilStatus,
        street_subdivision: effectiveStreet,
        barangay: activeBarangay,
        city: city.trim(),
        province: "Negros Occidental",
        postal_code: postalCode.trim(),
        address_notes: addressNotes.trim(),
      });

      const { data: resData, error: rpcErr } = await supabase.rpc(
        "submit_property_reservation",
        {
          p_property_id: property.property_id,
          p_financing_method: financingMethod,
          p_initial_payment_pct:
            financingMethod === "Cash Payment" ? 100 : downPaymentPct,
          p_loan_term_years:
            financingMethod === "Cash Payment" ? 0 : loanTermYears,
          p_payment_method: paymentMethod,
          p_viewing_date: viewingDate || null,
          p_move_in_date: moveInDate || null,
          p_client_name: fullName,
          p_middle_name: middleName.trim(),
          p_client_email: email.trim(),
          p_client_mobile: mobile.trim(),
          p_birthdate: birthdate || null,
          p_civil_status: civilStatus,
          p_street_subdivision: effectiveStreet,
          p_barangay: activeBarangay,
          p_city: city.trim(),
          p_province: "Negros Occidental",
          p_postal_code: postalCode.trim(),
          p_address_notes: addressNotes.trim(),
          p_co_buyer_name: hasCoBuyer ? coBuyerName.trim() : "",
          p_co_buyer_relationship: hasCoBuyer ? coBuyerRel.trim() : "",
          p_co_buyer_email: hasCoBuyer ? coBuyerEmail.trim() : "",
          p_co_buyer_mobile: hasCoBuyer ? coBuyerMobile.trim() : "",
          p_terms_accepted: true,
          p_is_draft: false,
        }
      );

      if (rpcErr) throw rpcErr;
      const reservation = resData as ReservationRecord;

      // Upload buyer documents to private bucket
      for (const doc of docs) {
        if (!doc.file) continue;
        const safeName = doc.file.name.replace(/[^a-zA-Z0-9._-]/g, "_");
        const path = `${userId}/${reservation.reservation_id}/${doc.type}_${Date.now()}_${safeName}`;
        const { error: uploadErr } = await supabase.storage
          .from("reservation-documents")
          .upload(path, doc.file, { upsert: true });
        if (uploadErr) throw uploadErr;

        const { error: docRowErr } = await supabase
          .from("reservation_documents")
          .insert({
            reservation_id: reservation.reservation_id,
            user_id: userId,
            document_type: doc.type,
            is_required: doc.required,
            file_name: doc.file.name,
            file_path: path,
            mime_type: doc.file.type,
            file_size: doc.file.size,
            status: "uploaded",
          });
        if (docRowErr) throw docRowErr;
      }

      let finalReservation = reservation;
      if (submitPaymentNow) {
        let proofPath: string | null = null;
        if (paymentProofFile) {
          const safeProof = paymentProofFile.name.replace(
            /[^a-zA-Z0-9._-]/g,
            "_"
          );
          proofPath = `${userId}/${reservation.reservation_id}/proof_${Date.now()}_${safeProof}`;
          const { error: proofErr } = await supabase.storage
            .from("payment-proofs")
            .upload(proofPath, paymentProofFile, { upsert: true });
          if (proofErr) throw proofErr;
        }

        const nextPayStatus = isElectronic
          ? "pending_verification"
          : "unverified";
        const nextResStatus = isElectronic
          ? "Pending Verification"
          : "Pending Payment";

        const { error: payInsertErr } = await supabase
          .from("reservation_payments")
          .insert({
            reservation_id: reservation.reservation_id,
            user_id: userId,
            payment_method: paymentMethod,
            payment_reference: isElectronic ? paymentReference.trim() : null,
            proof_path: proofPath,
            amount: reservation.reservation_fee,
            status: nextPayStatus,
          });
        if (payInsertErr) throw payInsertErr;

        if (isElectronic) {
          const { data: updatedRes } = await supabase
            .from("reservations")
            .update({
              status: nextResStatus,
              payment_status: nextPayStatus,
              payment_reference: paymentReference.trim(),
            })
            .eq("reservation_id", reservation.reservation_id)
            .select("*")
            .single();

          if (updatedRes) {
            finalReservation = updatedRes as ReservationRecord;
          }

          await supabase.from("reservation_status_history").insert({
            reservation_id: reservation.reservation_id,
            old_status: reservation.status,
            new_status: nextResStatus,
            note: `Buyer submitted ${paymentMethod} payment proof (Ref: ${paymentReference.trim()}). Pending Treasury verification.`,
            changed_by: userId,
            changed_by_name: fullName,
            reason: "Payment proof submitted",
          });
        }
      }

      setCreatedReservation(finalReservation);
      onReservationCompleted();
      setStep(7);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (err: unknown) {
      const msg =
        err && typeof err === "object" && "message" in err
          ? String((err as { message: unknown }).message)
          : "Unable to complete reservation submission.";
      setError(msg);
    } finally {
      setSubmitting(false);
    }
  };

  const terms = settings?.terms_content || {};
  const payInst = settings?.payment_instructions || {};

  return (
    <div className="min-h-screen bg-[#FFF0F5] py-8 px-4 sm:px-6">
      <div className="max-w-6xl mx-auto">
        {step < 7 && (
          <button
            type="button"
            onClick={onBackToProperty}
            className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#880E4F] hover:text-[#D87093] mb-5"
          >
            <ArrowLeft className="w-4 h-4" />
            Return to Property Details
          </button>
        )}

        {/* Header */}
        <div className="mb-6">
          <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#D87093]">
            AM Residences Official Reservation
          </p>
          <h1 className="font-display text-3xl md:text-4xl font-semibold text-[#2D2427] mt-1">
            {STEPS[step - 1].title}
          </h1>
        </div>

        {/* Distinct Pink Luxury Architectural Segmented Stepper (Desktop) */}
        <div className="hidden lg:block mb-8 bg-white rounded-2xl border border-[#E6B8C2]/80 p-3 shadow-sm">
          <div className="grid grid-cols-7 gap-2">
            {STEPS.map((s) => {
              const done = step > s.num;
              const active = step === s.num;
              return (
                <div
                  key={s.num}
                  className={`rounded-xl px-3 py-2.5 border transition-all ${
                    active
                      ? "bg-[#880E4F] text-white border-[#880E4F] shadow-sm"
                      : done
                      ? "bg-[#FFF0F5] text-[#880E4F] border-[#E6B8C2]"
                      : "bg-[#F9F6F0]/60 text-[#8a7a7a] border-transparent"
                  }`}
                >
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-[10px] font-semibold uppercase tracking-wider opacity-85">
                      Step {s.num}
                    </span>
                    {done ? (
                      <Check className="w-3.5 h-3.5 text-emerald-700" />
                    ) : (
                      <span
                        className={`w-2 h-2 rounded-full ${
                          active ? "bg-[#f3d6e0]" : "bg-[#E6B8C2]"
                        }`}
                      />
                    )}
                  </div>
                  <p className="text-xs font-semibold truncate">{s.title}</p>
                </div>
              );
            })}
          </div>
          <div className="mt-2.5 h-1.5 rounded-full bg-[#FFF0F5] overflow-hidden">
            <div
              className="progress-bar-fill"
              style={{ width: `${(step / STEPS.length) * 100}%` }}
            />
          </div>
        </div>

        {/* Mobile Progress Indicator */}
        <div className="lg:hidden mb-6 bg-white rounded-2xl border border-[#E6B8C2]/80 p-4 shadow-sm">
          <div className="flex items-center justify-between text-xs font-semibold text-[#880E4F] mb-2">
            <span>
              Step {step} of {STEPS.length}: {STEPS[step - 1].title}
            </span>
            <span>{Math.round((step / STEPS.length) * 100)}%</span>
          </div>
          <div className="h-2 rounded-full bg-[#FFF0F5] overflow-hidden">
            <div
              className="progress-bar-fill"
              style={{ width: `${(step / STEPS.length) * 100}%` }}
            />
          </div>
        </div>

        {error && (
          <div className="mb-6 flex items-start gap-3 rounded-2xl bg-red-50 border border-red-200 px-5 py-4 text-sm text-red-800">
            <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div
            className={
              step === 7 ? "lg:col-span-12" : "lg:col-span-8 space-y-6"
            }
          >
            {/* STEP 1: PROPERTY */}
            {step === 1 && (
              <div className="bg-white rounded-2xl border border-[#E6B8C2]/80 p-6 sm:p-8 shadow-sm space-y-6 animate-fade-in">
                <div>
                  <h2 className="font-display text-2xl font-semibold text-[#2D2427]">
                    Selected Property Overview
                  </h2>
                  <p className="text-xs text-[#8a7a7a] mt-1">
                    Confirm the residential unit or parcel you are reserving.
                  </p>
                </div>

                <div className="flex flex-col sm:flex-row gap-5 rounded-2xl bg-[#FFF0F5]/60 border border-[#E6B8C2]/70 p-4">
                  <img
                    src={property.image}
                    alt={property.name}
                    className="w-full sm:w-48 h-36 object-cover rounded-xl"
                  />
                  <div className="flex-1 space-y-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-white text-[#880E4F] border border-[#E6B8C2]">
                        {property.type}
                      </span>
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${getPropertyStatusStyle(
                          property.status
                        )}`}
                      >
                        {property.status}
                      </span>
                    </div>
                    <h3 className="font-display text-2xl font-semibold text-[#2D2427]">
                      {property.name}
                    </h3>
                    <p className="text-xs text-[#8a7a7a] flex items-start gap-1.5">
                      <MapPin className="w-3.5 h-3.5 text-[#D87093] shrink-0 mt-0.5" />
                      {property.location}
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                  <div className="rounded-xl bg-[#F9F6F0] p-3.5 border border-[#E6B8C2]/50">
                    <span className="text-[#8a7a7a] block">Floor Area</span>
                    <span className="font-semibold text-[#2D2427]">
                      {property.floor_area || property.sqm}
                    </span>
                  </div>
                  <div className="rounded-xl bg-[#F9F6F0] p-3.5 border border-[#E6B8C2]/50">
                    <span className="text-[#8a7a7a] block">Lot Area</span>
                    <span className="font-semibold text-[#2D2427]">
                      {property.lot_area || "N/A"}
                    </span>
                  </div>
                  <div className="rounded-xl bg-[#F9F6F0] p-3.5 border border-[#E6B8C2]/50">
                    <span className="text-[#8a7a7a] block">Contract Price</span>
                    <span className="font-bold text-[#880E4F]">
                      {formatPHP(property.price)}
                    </span>
                  </div>
                  <div className="rounded-xl bg-[#F9F6F0] p-3.5 border border-[#E6B8C2]/50">
                    <span className="text-[#8a7a7a] block">Reservation Fee</span>
                    <span className="font-bold text-[#880E4F]">
                      {formatPHP(property.reservation_fee)}
                    </span>
                  </div>
                </div>

                <div className="flex justify-end pt-2">
                  <button
                    type="button"
                    onClick={nextStep}
                    className="btn-primary inline-flex items-center gap-2"
                  >
                    Continue to Agent
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            )}

            {/* STEP 2: AGENT */}
            {step === 2 && (
              <div className="bg-white rounded-2xl border border-[#E6B8C2]/80 p-6 sm:p-8 shadow-sm space-y-6 animate-fade-in">
                <div className="flex items-center gap-2.5">
                  <UserCheck className="w-5 h-5 text-[#D87093]" />
                  <div>
                    <h2 className="font-display text-2xl font-semibold text-[#2D2427]">
                      Select Your Property Specialist
                    </h2>
                    <p className="text-xs text-[#8a7a7a]">
                      Your assigned specialist will coordinate your viewing,
                      documentation, and turnover.
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  {agents.map((a) => {
                    const isSelected = a.agent_id === selectedAgentId;
                    return (
                      <button
                        key={a.agent_id}
                        type="button"
                        onClick={() => setSelectedAgentId(a.agent_id)}
                        className={`p-4 rounded-2xl border text-left transition-all flex items-start gap-3.5 ${
                          isSelected
                            ? "border-[#880E4F] bg-[#FFF0F5] ring-2 ring-[#D87093]/25"
                            : "border-[#E6B8C2]/70 bg-white hover:bg-[#FFF0F5]/40"
                        }`}
                      >
                        {a.avatar ? (
                          <img
                            src={a.avatar}
                            alt={a.name}
                            className="w-12 h-12 rounded-full object-cover border border-[#E6B8C2] shrink-0"
                          />
                        ) : (
                          <div
                            className="w-12 h-12 rounded-full flex items-center justify-center text-white font-semibold text-xs shrink-0"
                            style={{ backgroundColor: a.color || "#D87093" }}
                          >
                            {a.initials}
                          </div>
                        )}
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-2">
                            <p className="font-semibold text-sm text-[#2D2427] truncate">
                              {a.name}
                            </p>
                            {a.agent_id === property.agent_id && (
                              <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-white text-[#880E4F] border border-[#E6B8C2]">
                                Assigned
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-[#8a7a7a] truncate">
                            {a.title}
                          </p>
                          <p className="text-[11px] text-[#2D2427]/80 mt-1">
                            {a.phone}
                          </p>
                        </div>
                      </button>
                    );
                  })}
                </div>

                <div className="flex justify-between pt-2">
                  <button
                    type="button"
                    onClick={prevStep}
                    className="btn-outline inline-flex items-center gap-2"
                  >
                    <ArrowLeft className="w-4 h-4" />
                    Back
                  </button>
                  <button
                    type="button"
                    onClick={nextStep}
                    className="btn-primary inline-flex items-center gap-2"
                  >
                    Continue to Schedule
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            )}

            {/* STEP 3: SCHEDULE */}
            {step === 3 && (
              <div className="bg-white rounded-2xl border border-[#E6B8C2]/80 p-6 sm:p-8 shadow-sm space-y-6 animate-fade-in">
                <div className="flex items-center gap-2.5">
                  <Calendar className="w-5 h-5 text-[#D87093]" />
                  <div>
                    <h2 className="font-display text-2xl font-semibold text-[#2D2427]">
                      Preferred Viewing & Target Move-In Schedule
                    </h2>
                    <p className="text-xs text-[#8a7a7a]">
                      Site viewing is optional. Provide your preferred dates if
                      you wish to coordinate an on-site visit.
                    </p>
                  </div>
                </div>

                <div className="space-y-4">
                  <div>
                    <label className="block text-xs font-medium text-[#2D2427] mb-1.5">
                      Quick Select Viewing Date
                    </label>
                    <div className="flex flex-wrap gap-2">
                      {[
                        { label: "Tomorrow", value: addDaysISO(1) },
                        { label: "In 2 Days", value: addDaysISO(2) },
                        { label: "In 5 Days", value: addDaysISO(5) },
                        { label: "Next Week", value: addDaysISO(7) },
                      ].map((qd) => (
                        <button
                          key={qd.label}
                          type="button"
                          onClick={() => setViewingDate(qd.value)}
                          className={`px-3.5 py-1.5 rounded-full text-xs font-semibold border transition-colors ${
                            viewingDate === qd.value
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
                          const el = step3DateRef.current;
                          if (!el) return;
                          if (typeof el.showPicker === "function") {
                            el.showPicker();
                          } else {
                            el.focus();
                          }
                        }}
                        className="px-3.5 py-1.5 rounded-full text-xs font-semibold border border-[#880E4F] text-[#880E4F] bg-white hover:bg-[#FFF0F5] inline-flex items-center gap-1.5"
                      >
                        <Calendar className="w-3.5 h-3.5" />
                        Pick Date
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                    <div>
                      <label className="block text-xs font-medium text-[#2D2427] mb-1.5">
                        Preferred Site Viewing Date (Optional)
                      </label>
                      <input
                        ref={step3DateRef}
                        type="date"
                        min={new Date().toISOString().split("T")[0]}
                        value={viewingDate}
                        onChange={(e) => setViewingDate(e.target.value)}
                        className="input-field"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-[#2D2427] mb-1.5">
                        Target Move-In / Turnover Date (Optional)
                      </label>
                      <div className="flex gap-2">
                        <input
                          ref={moveInDateRef}
                          type="date"
                          min={new Date().toISOString().split("T")[0]}
                          value={moveInDate}
                          onChange={(e) => setMoveInDate(e.target.value)}
                          className="input-field flex-1"
                        />
                        <button
                          type="button"
                          onClick={() => {
                            const el = moveInDateRef.current;
                            if (!el) return;
                            if (typeof el.showPicker === "function") {
                              el.showPicker();
                            } else {
                              el.focus();
                            }
                          }}
                          className="px-3.5 py-2 rounded-xl border border-[#880E4F] text-xs font-semibold text-[#880E4F] bg-white hover:bg-[#FFF0F5] inline-flex items-center gap-1.5 shrink-0"
                        >
                          <Calendar className="w-3.5 h-3.5" />
                          Date
                        </button>
                      </div>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-[#2D2427] mb-1.5">
                      Preferred Viewing Time (Office Hours: 9:00 AM – 6:00 PM)
                    </label>
                    <div className="flex flex-wrap items-center gap-2">
                      {(["AM", "PM"] as const).map((period) => {
                        const isPeriod = viewingTime.endsWith(period);
                        return (
                          <button
                            key={period}
                            type="button"
                            onClick={() =>
                              setViewingTime(
                                period === "AM" ? "10:00 AM" : "02:00 PM"
                              )
                            }
                            className={`px-4 py-2 rounded-full text-xs font-semibold border transition-colors ${
                              isPeriod
                                ? "bg-[#D87093] text-white border-[#D87093]"
                                : "bg-[#FFF0F5] text-[#880E4F] border-[#E6B8C2]"
                            }`}
                          >
                            {period}
                          </button>
                        );
                      })}
                      <select
                        value={viewingTime}
                        onChange={(e) => setViewingTime(e.target.value)}
                        className="input-field max-w-[220px]"
                      >
                        <optgroup label="Morning (AM · 9:00 AM – 12:00 PM)">
                          <option value="09:00 AM">09:00 AM (Opening)</option>
                          <option value="10:00 AM">10:00 AM</option>
                          <option value="11:00 AM">11:00 AM</option>
                        </optgroup>
                        <optgroup label="Afternoon (PM · 1:00 PM – 6:00 PM)">
                          <option value="01:00 PM">01:00 PM</option>
                          <option value="02:00 PM">02:00 PM</option>
                          <option value="03:00 PM">03:00 PM</option>
                          <option value="04:00 PM">04:00 PM</option>
                          <option value="05:00 PM">05:00 PM (Last Tour)</option>
                        </optgroup>
                      </select>
                    </div>
                  </div>
                </div>

                <div className="flex justify-between pt-2">
                  <button
                    type="button"
                    onClick={prevStep}
                    className="btn-outline inline-flex items-center gap-2"
                  >
                    <ArrowLeft className="w-4 h-4" />
                    Back
                  </button>
                  <button
                    type="button"
                    onClick={nextStep}
                    className="btn-primary inline-flex items-center gap-2"
                  >
                    Continue to Computation
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            )}

            {/* STEP 4: COMPUTATION */}
            {step === 4 && (
              <div className="bg-white rounded-2xl border border-[#E6B8C2]/80 p-6 sm:p-8 shadow-sm space-y-6 animate-fade-in">
                <div className="flex items-center gap-2.5">
                  <Calculator className="w-5 h-5 text-[#D87093]" />
                  <div>
                    <h2 className="font-display text-2xl font-semibold text-[#2D2427]">
                      Financing & Payment Computation
                    </h2>
                    <p className="text-xs text-[#8a7a7a]">
                      Configure your preferred financing option and review
                      estimated amortization.
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {availableFinancing.map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => setFinancingMethod(m)}
                      className={`p-3.5 rounded-xl border text-left transition-all ${
                        financingMethod === m
                          ? "border-[#880E4F] bg-[#FFF0F5] ring-2 ring-[#D87093]/20"
                          : "border-[#E6B8C2] bg-white hover:bg-[#FFF0F5]/40"
                      }`}
                    >
                      <p className="text-xs font-semibold text-[#2D2427]">
                        {m}
                      </p>
                      <p className="text-[11px] text-[#8a7a7a] mt-0.5">
                        {m === "Cash Payment"
                          ? "Full settlement"
                          : m === "Pag-IBIG Financing"
                          ? "Est. 6.25% p.a."
                          : "Est. 7.25% p.a."}
                      </p>
                    </button>
                  ))}
                </div>

                {financingMethod !== "Cash Payment" && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                    <div>
                      <label className="block text-xs font-medium text-[#2D2427] mb-1.5">
                        Down Payment Percentage: {downPaymentPct}%
                      </label>
                      <select
                        value={downPaymentPct}
                        onChange={(e) =>
                          setDownPaymentPct(Number(e.target.value))
                        }
                        className="input-field"
                      >
                        {[10, 15, 20, 25, 30, 40, 50].map((pct) => (
                          <option key={pct} value={pct}>
                            {pct}% ({formatPHP((property.price * pct) / 100)})
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-[#2D2427] mb-1.5">
                        Loan Term
                      </label>
                      <select
                        value={loanTermYears}
                        onChange={(e) =>
                          setLoanTermYears(Number(e.target.value))
                        }
                        className="input-field"
                      >
                        {[5, 10, 15, 20, 25, 30].map((yr) => (
                          <option key={yr} value={yr}>
                            {yr} Years ({yr * 12} monthly payments)
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                )}

                <div className="rounded-xl bg-[#F9F6F0] border border-[#E6B8C2]/70 p-4 flex items-start gap-2.5 text-xs text-[#2D2427]/85">
                  <Info className="w-4 h-4 text-[#D87093] shrink-0 mt-0.5" />
                  <span>
                    Financing calculations are indicative estimates only and are
                    subject to buyer eligibility, bank or Pag-IBIG Fund
                    approval, prevailing interest rates, and final financing
                    terms.
                  </span>
                </div>

                <div className="flex justify-between pt-2">
                  <button
                    type="button"
                    onClick={prevStep}
                    className="btn-outline inline-flex items-center gap-2"
                  >
                    <ArrowLeft className="w-4 h-4" />
                    Back
                  </button>
                  <button
                    type="button"
                    onClick={nextStep}
                    className="btn-primary inline-flex items-center gap-2"
                  >
                    Continue to Reservation Details
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            )}

            {/* STEP 5: RESERVATION DETAILS (Buyer Info + Documents + Terms) */}
            {step === 5 && (
              <div className="bg-white rounded-2xl border border-[#E6B8C2]/80 p-6 sm:p-8 shadow-sm space-y-7 animate-fade-in">
                <div>
                  <h2 className="font-display text-2xl font-semibold text-[#2D2427]">
                    Buyer Information, Documents & Terms
                  </h2>
                  <p className="text-xs text-[#8a7a7a] mt-1">
                    Complete your legal buyer profile, upload required KYC
                    documents, and accept the reservation agreement.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-[#2D2427] mb-1">
                      First Name *
                    </label>
                    <input
                      type="text"
                      value={firstName}
                      onChange={(e) => setFirstName(e.target.value)}
                      className="input-field"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#2D2427] mb-1">
                      Middle Name
                    </label>
                    <input
                      type="text"
                      value={middleName}
                      onChange={(e) => setMiddleName(e.target.value)}
                      className="input-field"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#2D2427] mb-1">
                      Last Name *
                    </label>
                    <input
                      type="text"
                      value={lastName}
                      onChange={(e) => setLastName(e.target.value)}
                      className="input-field"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-[#2D2427] mb-1">
                      Email Address *
                    </label>
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="input-field"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#2D2427] mb-1">
                      Mobile Number *
                    </label>
                    <input
                      type="tel"
                      value={mobile}
                      onChange={(e) => setMobile(e.target.value)}
                      placeholder="0917 123 4567"
                      className="input-field"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#2D2427] mb-1">
                      Birthdate *
                    </label>
                    <div className="flex gap-2">
                      <input
                        ref={birthdateRef}
                        type="date"
                        value={birthdate}
                        onChange={(e) => setBirthdate(e.target.value)}
                        className="input-field flex-1"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          const el = birthdateRef.current;
                          if (!el) return;
                          if (typeof el.showPicker === "function") {
                            el.showPicker();
                          } else {
                            el.focus();
                          }
                        }}
                        className="px-3.5 py-2 rounded-xl border border-[#880E4F] text-xs font-semibold text-[#880E4F] bg-white hover:bg-[#FFF0F5] inline-flex items-center gap-1.5 shrink-0"
                      >
                        <Calendar className="w-3.5 h-3.5" />
                        Date
                      </button>
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#2D2427] mb-1">
                      Civil Status *
                    </label>
                    <select
                      value={civilStatus}
                      onChange={(e) => setCivilStatus(e.target.value)}
                      className="input-field"
                    >
                      <option value="Single">Single</option>
                      <option value="Married">Married</option>
                      <option value="Widowed">Widowed</option>
                      <option value="Separated">Legally Separated</option>
                    </select>
                  </div>
                </div>

                <div className="pt-3 border-t border-[#E6B8C2]/40 space-y-4">
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-[#880E4F]">
                    Complete Residential Address (Negros Occidental Only)
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-medium text-[#2D2427] mb-1">
                        Province *
                      </label>
                      <select
                        value={province}
                        onChange={(e) => setProvince(e.target.value)}
                        className="input-field bg-[#FFF0F5]/50"
                      >
                        <option value="Negros Occidental">
                          Negros Occidental
                        </option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-[#2D2427] mb-1">
                        City / Municipality *
                      </label>
                      <select
                        value={city}
                        onChange={(e) => {
                          const nextCity = e.target.value;
                          const cObj =
                            NEGROS_OCCIDENTAL_LOCATIONS.find(
                              (c) => c.city === nextCity
                            ) || NEGROS_OCCIDENTAL_LOCATIONS[0];
                          const firstBrgy = Object.keys(cObj.barangays)[0];
                          const firstStr = cObj.barangays[firstBrgy][0] || "";
                          setCity(nextCity);
                          setBarangay(firstBrgy);
                          setStreet(firstStr);
                          setPostalCode(cObj.postalCode);
                        }}
                        className="input-field"
                      >
                        {NEGROS_OCCIDENTAL_LOCATIONS.map((c) => (
                          <option key={c.city} value={c.city}>
                            {c.city}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-[#2D2427] mb-1">
                        Barangay *
                      </label>
                      <select
                        value={activeBarangay}
                        onChange={(e) => {
                          const nextBrgy = e.target.value;
                          const nextStrList =
                            activeCityObj.barangays[nextBrgy] || [];
                          setBarangay(nextBrgy);
                          setStreet(nextStrList[0] || "");
                        }}
                        className="input-field"
                      >
                        {barangayOptions.map((b) => (
                          <option key={b} value={b}>
                            {b}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-[#2D2427] mb-1">
                        Street / Subdivision *
                      </label>
                      <select
                        value={
                          streetOptions.includes(street) ? street : "__OTHER__"
                        }
                        onChange={(e) => setStreet(e.target.value)}
                        className="input-field"
                      >
                        {streetOptions.map((s) => (
                          <option key={s} value={s}>
                            {s}
                          </option>
                        ))}
                        <option value="__OTHER__">Other (Specify Street)</option>
                      </select>
                      {(!streetOptions.includes(street) ||
                        street === "__OTHER__") && (
                        <input
                          type="text"
                          value={
                            street === "__OTHER__" ? customStreet : street
                          }
                          onChange={(e) => {
                            if (street === "__OTHER__") {
                              setCustomStreet(e.target.value);
                            } else {
                              setStreet(e.target.value);
                            }
                          }}
                          placeholder="Enter house/unit no. & street name"
                          className="input-field mt-2"
                        />
                      )}
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-[#2D2427] mb-1">
                        Postal Code *
                      </label>
                      <input
                        type="text"
                        value={postalCode}
                        onChange={(e) => setPostalCode(e.target.value)}
                        className="input-field"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-[#2D2427] mb-1">
                        Address Notes (Optional)
                      </label>
                      <input
                        type="text"
                        value={addressNotes}
                        onChange={(e) => setAddressNotes(e.target.value)}
                        placeholder="Block / Lot / Landmark"
                        className="input-field"
                      />
                    </div>
                  </div>
                </div>

                {/* Co-Buyer */}
                <div className="pt-3 border-t border-[#E6B8C2]/40">
                  <label className="inline-flex items-center gap-2.5 text-xs font-semibold text-[#2D2427] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={hasCoBuyer}
                      onChange={(e) => setHasCoBuyer(e.target.checked)}
                      className="rounded border-[#E6B8C2] accent-[#D87093] w-4 h-4"
                    />
                    Include a Co-Buyer / Spouse on this Reservation
                  </label>
                  {hasCoBuyer && (
                    <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-4 bg-[#FFF0F5]/50 p-4 rounded-xl border border-[#E6B8C2]/60">
                      <input
                        type="text"
                        value={coBuyerName}
                        onChange={(e) => setCoBuyerName(e.target.value)}
                        placeholder="Co-Buyer Full Name *"
                        className="input-field"
                      />
                      <input
                        type="text"
                        value={coBuyerRel}
                        onChange={(e) => setCoBuyerRel(e.target.value)}
                        placeholder="Relationship"
                        className="input-field"
                      />
                      <input
                        type="email"
                        value={coBuyerEmail}
                        onChange={(e) => setCoBuyerEmail(e.target.value)}
                        placeholder="Co-Buyer Email"
                        className="input-field"
                      />
                      <input
                        type="tel"
                        value={coBuyerMobile}
                        onChange={(e) => setCoBuyerMobile(e.target.value)}
                        placeholder="Co-Buyer Mobile"
                        className="input-field"
                      />
                    </div>
                  )}
                </div>

                {/* Document Submission */}
                <div className="pt-3 border-t border-[#E6B8C2]/40 space-y-3">
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-[#880E4F]">
                    Buyer Document Submission (Private Encrypted Storage)
                  </h3>
                  {docs.map((doc) => (
                    <div
                      key={doc.type}
                      className="rounded-xl border border-[#E6B8C2]/80 bg-[#FFF0F5]/30 p-3.5"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                        <span className="text-xs font-semibold text-[#2D2427] flex items-center gap-1.5">
                          <FileText className="w-4 h-4 text-[#D87093]" />
                          {doc.label}
                        </span>
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                            doc.required
                              ? "bg-rose-100 text-[#880E4F]"
                              : "bg-stone-100 text-stone-700"
                          }`}
                        >
                          {doc.required ? "Required" : "Optional"}
                        </span>
                      </div>
                      {doc.file ? (
                        <div className="flex flex-wrap items-center justify-between gap-2 bg-white rounded-lg p-2.5 border border-[#E6B8C2]/60 text-xs">
                          <span className="truncate font-medium">
                            {doc.file.name}
                          </span>
                          <div className="flex items-center gap-2">
                            {doc.previewUrl && (
                              <button
                                type="button"
                                onClick={() => setPreviewDoc(doc)}
                                className="inline-flex items-center gap-1 text-[#880E4F] font-semibold"
                              >
                                <Eye className="w-3.5 h-3.5" />
                                Preview
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => handleDocRemove(doc.type)}
                              className="inline-flex items-center gap-1 text-red-700 font-semibold"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                              Remove
                            </button>
                          </div>
                        </div>
                      ) : (
                        <label className="flex items-center justify-center gap-2 rounded-lg border border-dashed border-[#D87093]/60 bg-white py-3 text-xs font-medium text-[#880E4F] hover:bg-[#FFF0F5]/60 cursor-pointer">
                          <Upload className="w-4 h-4" />
                          <span>Select File (PDF, JPG, PNG, WEBP — max 10 MB)</span>
                          <input
                            type="file"
                            accept=".pdf,.jpg,.jpeg,.png,.webp"
                            className="hidden"
                            onChange={(e) =>
                              handleDocSelect(doc.type, e.target.files?.[0])
                            }
                          />
                        </label>
                      )}
                    </div>
                  ))}
                </div>

                {/* Terms & Agreement */}
                <div className="rounded-xl bg-[#F9F6F0] border border-[#E6B8C2] p-4 space-y-2 max-h-48 overflow-y-auto text-xs text-[#2D2427]/85 leading-relaxed">
                  <p className="font-semibold uppercase tracking-wider text-[#880E4F]">
                    Reservation Terms & Conditions (Version{" "}
                    {settings?.terms_version || "v1.0"})
                  </p>
                  <p>
                    <strong>1. Validity Period:</strong>{" "}
                    {terms.validity_period ||
                      "72-hour temporary hold pending payment and document verification."}
                  </p>
                  <p>
                    <strong>2. Payment Deadline:</strong>{" "}
                    {terms.payment_deadline ||
                      "Reservation fee must be settled within 48 hours."}
                  </p>
                  <p>
                    <strong>3. Cancellation & Refundability:</strong>{" "}
                    {terms.refundability ||
                      "Subject to company policy and applicable Philippine real estate laws."}
                  </p>
                  <p>
                    <strong>4. Data Privacy Notice:</strong>{" "}
                    {terms.data_privacy ||
                      "Processed in accordance with RA 10173 (Data Privacy Act of 2012)."}
                  </p>
                </div>

                <label className="flex items-start gap-3 p-3.5 rounded-xl border border-[#E6B8C2] bg-[#FFF0F5]/50 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={termsAccepted}
                    onChange={(e) => setTermsAccepted(e.target.checked)}
                    className="mt-0.5 w-4 h-4 accent-[#D87093]"
                  />
                  <span className="text-xs text-[#2D2427] leading-relaxed">
                    I confirm that all buyer information and documents provided
                    are accurate, and I accept the AM Residences Reservation
                    Terms & Conditions and Data Privacy Notice.
                  </span>
                </label>

                <div className="flex justify-between pt-2">
                  <button
                    type="button"
                    onClick={prevStep}
                    className="btn-outline inline-flex items-center gap-2"
                  >
                    <ArrowLeft className="w-4 h-4" />
                    Back
                  </button>
                  <button
                    type="button"
                    onClick={nextStep}
                    className="btn-primary inline-flex items-center gap-2"
                  >
                    Continue to Payment
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            )}

            {/* STEP 6: PAYMENT */}
            {step === 6 && (
              <div className="bg-white rounded-2xl border border-[#E6B8C2]/80 p-6 sm:p-8 shadow-sm space-y-6 animate-fade-in">
                <div>
                  <h2 className="font-display text-2xl font-semibold text-[#2D2427]">
                    Reservation Fee Payment
                  </h2>
                  <p className="text-xs text-[#8a7a7a] mt-1">
                    All payments undergo verification by AM Residences Treasury
                    before an official receipt is issued.
                  </p>
                </div>

                <div className="rounded-xl bg-[#FFF0F5] border border-[#E6B8C2] p-4 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="text-xs font-medium text-[#2D2427]">
                      Exact Reservation Fee Due
                    </p>
                    <p className="text-[11px] text-[#8a7a7a] flex items-center gap-1 mt-0.5">
                      <Clock className="w-3.5 h-3.5 text-[#D87093]" />
                      Payment deadline: {settings?.payment_deadline_hours || 48}{" "}
                      hours from submission
                    </p>
                  </div>
                  <p className="font-display text-2xl font-bold text-[#880E4F]">
                    {formatPHP(property.reservation_fee)}
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {(
                    [
                      "GCash",
                      "Bank Transfer",
                      "Cash / On-Site",
                    ] as PaymentMethod[]
                  ).map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => setPaymentMethod(m)}
                      className={`p-3.5 rounded-xl border text-left transition-all ${
                        paymentMethod === m
                          ? "border-[#880E4F] bg-[#FFF0F5] ring-2 ring-[#D87093]/20"
                          : "border-[#E6B8C2] bg-white hover:bg-[#FFF0F5]/40"
                      }`}
                    >
                      <CreditCard className="w-4 h-4 text-[#D87093] mb-1.5" />
                      <p className="text-xs font-semibold text-[#2D2427]">
                        {m}
                      </p>
                    </button>
                  ))}
                </div>

                <div className="rounded-xl bg-[#F9F6F0] border border-[#E6B8C2]/80 p-4 text-xs space-y-1.5">
                  <p className="font-semibold uppercase tracking-wider text-[#880E4F]">
                    Verified Company Payment Instructions
                  </p>
                  {paymentMethod === "GCash" && (
                    <>
                      <p>
                        <strong>Account Name:</strong>{" "}
                        {payInst.gcash?.account_name ||
                          "AM Residences Property Holdings Corp."}
                      </p>
                      <p>
                        <strong>GCash Number:</strong>{" "}
                        {payInst.gcash?.account_number || "0917-888-2468"}
                      </p>
                    </>
                  )}
                  {paymentMethod === "Bank Transfer" && (
                    <>
                      <p>
                        <strong>Bank:</strong>{" "}
                        {payInst.bank_transfer?.bank_name ||
                          "BDO Unibank (Bacolod - Lacson Branch)"}
                      </p>
                      <p>
                        <strong>Account Number:</strong>{" "}
                        {payInst.bank_transfer?.account_number ||
                          "0045-8019-3321"}
                      </p>
                    </>
                  )}
                  {paymentMethod === "Cash / On-Site" && (
                    <>
                      <p>
                        <strong>Sales Gallery:</strong>{" "}
                        {payInst.on_site?.office_address ||
                          "AM Residences Sales Gallery, 2F Lacson Street, Bacolod City"}
                      </p>
                      <p>
                        <strong>Hours:</strong>{" "}
                        {payInst.on_site?.office_hours ||
                          "Monday to Saturday, 9:00 AM - 6:00 PM"}
                      </p>
                    </>
                  )}
                </div>

                {paymentMethod !== "Cash / On-Site" && (
                  <div className="space-y-4">
                    <label className="flex items-center gap-2 text-xs font-semibold text-[#2D2427] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={submitPaymentNow}
                        onChange={(e) => setSubmitPaymentNow(e.target.checked)}
                        className="w-4 h-4 accent-[#D87093]"
                      />
                      I have already sent the payment and will upload proof now
                    </label>
                    {submitPaymentNow && (
                      <div className="space-y-3 p-4 rounded-xl border border-[#E6B8C2]/70 bg-[#FFF0F5]/30">
                        <input
                          type="text"
                          value={paymentReference}
                          onChange={(e) => setPaymentReference(e.target.value)}
                          placeholder="Transaction Reference Number *"
                          className="input-field"
                        />
                        <input
                          type="file"
                          accept=".pdf,.jpg,.jpeg,.png,.webp"
                          onChange={(e) =>
                            handlePaymentProofSelect(e.target.files?.[0])
                          }
                          className="text-xs"
                        />
                      </div>
                    )}
                  </div>
                )}

                <div className="flex justify-between pt-2">
                  <button
                    type="button"
                    onClick={prevStep}
                    disabled={submitting}
                    className="btn-outline inline-flex items-center gap-2"
                  >
                    <ArrowLeft className="w-4 h-4" />
                    Back
                  </button>
                  <button
                    type="button"
                    onClick={handleFinalSubmit}
                    disabled={submitting}
                    className="btn-primary inline-flex items-center gap-2"
                  >
                    <ShieldCheck className="w-4 h-4" />
                    {submitting
                      ? "Submitting Reservation..."
                      : "Submit Reservation Application"}
                  </button>
                </div>
              </div>
            )}

            {/* STEP 7: CONFIRMATION */}
            {step === 7 && createdReservation && (
              <div className="max-w-3xl mx-auto bg-white rounded-2xl border border-[#E6B8C2] p-6 sm:p-10 shadow-md space-y-6 animate-scale-in">
                <div className="text-center space-y-2 pb-6 border-b border-[#E6B8C2]/50">
                  <CheckCircle2 className="w-14 h-14 text-emerald-600 mx-auto" />
                  <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#D87093]">
                    Reservation Application Recorded
                  </p>
                  <h2 className="font-display text-3xl font-semibold text-[#2D2427]">
                    Reservation Confirmation
                  </h2>
                  <p className="text-xs text-[#8a7a7a] max-w-lg mx-auto">
                    Your reservation is subject to payment verification,
                    document review, and company approval. An official payment
                    receipt will only be issued once your payment is verified.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs bg-[#FFF0F5]/60 rounded-xl p-5 border border-[#E6B8C2]/70">
                  <div>
                    <span className="text-[#8a7a7a] block">
                      Reservation Reference Number
                    </span>
                    <span className="text-base font-bold text-[#880E4F]">
                      {createdReservation.reservation_number}
                    </span>
                  </div>
                  <div>
                    <span className="text-[#8a7a7a] block">
                      Submission Date
                    </span>
                    <span className="font-semibold text-[#2D2427]">
                      {formatDateTime(createdReservation.created_at)}
                    </span>
                  </div>
                  <div>
                    <span className="text-[#8a7a7a] block">
                      Reservation Status
                    </span>
                    <span
                      className={`inline-block mt-1 px-2.5 py-0.5 rounded-full font-semibold ${getReservationStatusStyle(
                        createdReservation.status
                      )}`}
                    >
                      {createdReservation.status}
                    </span>
                  </div>
                  <div>
                    <span className="text-[#8a7a7a] block">Payment Status</span>
                    <span className="font-semibold text-[#2D2427]">
                      {getPaymentStatusLabel(createdReservation.payment_status)}
                    </span>
                  </div>
                </div>

                {activeAgent && (
                  <div className="rounded-xl bg-[#F9F6F0] border border-[#E6B8C2]/60 p-4 flex flex-wrap items-center justify-between gap-3 text-xs">
                    <div>
                      <p className="text-[#8a7a7a]">Assigned Property Agent</p>
                      <p className="font-semibold text-[#2D2427]">
                        {activeAgent.name} — {activeAgent.title}
                      </p>
                    </div>
                    <div className="space-y-0.5 text-right">
                      <p className="flex items-center justify-end gap-1.5">
                        <Phone className="w-3.5 h-3.5 text-[#D87093]" />
                        {activeAgent.phone}
                      </p>
                      <p className="flex items-center justify-end gap-1.5">
                        <Mail className="w-3.5 h-3.5 text-[#D87093]" />
                        {activeAgent.email}
                      </p>
                    </div>
                  </div>
                )}

                <div className="flex flex-wrap justify-center gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() =>
                      printReservationAcknowledgment(
                        createdReservation,
                        property,
                        activeAgent
                      )
                    }
                    className="btn-outline inline-flex items-center gap-2"
                  >
                    <Printer className="w-4 h-4" />
                    Print Acknowledgment Receipt
                  </button>
                  <button
                    type="button"
                    onClick={onGoToTracking}
                    className="btn-primary"
                  >
                    Go to My Reservations Dashboard
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Sticky Summary Sidebar */}
          {step < 7 && (
            <div className="lg:col-span-4 lg:sticky lg:top-24">
              <div className="bg-white rounded-2xl border border-[#E6B8C2] p-5 shadow-sm space-y-4">
                <div className="flex items-center gap-2 pb-3 border-b border-[#E6B8C2]/40">
                  <Building2 className="w-4 h-4 text-[#D87093]" />
                  <h3 className="font-display text-lg font-semibold text-[#2D2427]">
                    Reservation Summary
                  </h3>
                </div>
                <div>
                  <p className="text-sm font-semibold text-[#2D2427]">
                    {property.name}
                  </p>
                  <p className="text-xs text-[#8a7a7a]">{property.type}</p>
                </div>
                <div className="space-y-2 text-xs pt-2 border-t border-[#E6B8C2]/40">
                  <div className="flex justify-between">
                    <span className="text-[#8a7a7a]">Total Contract Price</span>
                    <span className="font-semibold">
                      {formatPHP(estimate.totalContractPrice)}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#8a7a7a]">Reservation Fee</span>
                    <span className="font-bold text-[#880E4F]">
                      {formatPHP(estimate.reservationFee)}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#8a7a7a]">Financing Method</span>
                    <span className="font-medium">{financingMethod}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#8a7a7a]">
                      Est. Net Down Payment
                    </span>
                    <span className="font-medium">
                      {formatPHP(estimate.netDownPaymentAfterReservation)}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#8a7a7a]">Remaining Balance</span>
                    <span className="font-medium">
                      {formatPHP(estimate.remainingBalance)}
                    </span>
                  </div>
                  {financingMethod !== "Cash Payment" && (
                    <div className="flex justify-between pt-2 border-t border-[#E6B8C2]/40">
                      <span className="text-[#8a7a7a]">
                        Est. Monthly ({loanTermYears} yrs)
                      </span>
                      <span className="font-bold text-[#880E4F]">
                        {formatPHP(estimate.estimatedMonthly)}
                      </span>
                    </div>
                  )}
                </div>
                {activeAgent && (
                  <div className="pt-3 border-t border-[#E6B8C2]/40 text-xs">
                    <p className="text-[#8a7a7a]">Property Specialist</p>
                    <p className="font-semibold text-[#2D2427] mt-0.5">
                      {activeAgent.name}
                    </p>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      {previewDoc && previewDoc.previewUrl && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#2D2427]/60 backdrop-blur-sm p-4"
          onClick={() => setPreviewDoc(null)}
        >
          <div
            className="max-w-2xl w-full bg-white rounded-2xl overflow-hidden border border-[#E6B8C2] shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-3 bg-[#FFF0F5] border-b border-[#E6B8C2] flex items-center justify-between">
              <p className="text-xs font-semibold text-[#880E4F]">
                {previewDoc.label}
              </p>
              <button
                type="button"
                onClick={() => setPreviewDoc(null)}
                className="text-xs font-semibold text-[#880E4F]"
              >
                Close
              </button>
            </div>
            <div className="p-4 flex justify-center bg-[#F9F6F0]">
              <img
                src={previewDoc.previewUrl}
                alt={previewDoc.label}
                className="max-h-[70vh] object-contain rounded-lg"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
