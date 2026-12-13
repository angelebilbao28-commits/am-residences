import { useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Calculator,
  Check,
  CheckCircle2,
  CreditCard,
  FileCheck2,
  ShieldCheck,
  Upload,
  AlertCircle,
} from "lucide-react";
import type {
  CheckoutPaymentMethod,
  FinancingTermOption,
  ReservationForm,
} from "../../types/realEstate";
import type { SelectedExplorerItem } from "../catalog/PropertyExplorer";
import { formatPHP } from "../../lib/format";

interface ReservationWizardProps {
  item: SelectedExplorerItem;
  onBack: () => void;
  onReserveConfirmed: (item: SelectedExplorerItem, referenceNumber: string) => void;
}

const STEPS = [
  { num: 1, title: "Property Lock & Financing" },
  { num: 2, title: "Buyer Profile & KYC" },
  { num: 3, title: "Digital Agreement" },
  { num: 4, title: "Reservation Checkout" },
];

export function ReservationWizard({
  item,
  onBack,
  onReserveConfirmed,
}: ReservationWizardProps) {
  const [step, setStep] = useState(1);
  const [error, setError] = useState<string | null>(null);

  const tcp = item.kind === "condo" ? item.unit.tcp : item.parcel.tcp;
  const reservationFee =
    item.kind === "condo" ? item.unit.reservationFee : item.parcel.reservationFee;
  const title =
    item.kind === "condo"
      ? `Unit ${item.unit.unitNumber} — ${item.theme.name}`
      : item.parcel.title;
  const subtitle =
    item.kind === "condo"
      ? `${item.unit.tower} · Floor ${item.unit.floor} · ${item.unit.floorAreaSqm} sqm`
      : `${item.parcel.zoning} · ${item.parcel.lotAreaSqm} sqm · ${item.parcel.titleStatus}`;

  const [loanYears, setLoanYears] = useState<number>(15);
  const [downPaymentPct, setDownPaymentPct] = useState<number>(20);

  const [form, setForm] = useState<ReservationForm>({
    buyerName: "",
    email: "",
    phone: "",
    civilStatus: "Single",
    tin: "",
    employmentType: "Locally Employed",
    monthlyIncome: 85000,
    idFile: null,
    secondaryIdFile: null,
    incomeFile: null,
    selectedPaymentTerm: "Bank / Pag-IBIG Financing",
    eSignatureChecked: false,
  });

  const [checkoutMethod, setCheckoutMethod] =
    useState<CheckoutPaymentMethod>("GCash");
  const [paymentRef, setPaymentRef] = useState("");
  const [paymentProof, setPaymentProof] = useState<File | null>(null);
  const [receiptNumber, setReceiptNumber] = useState<string | null>(null);

  // Financial Calculations
  const isSpotCash = form.selectedPaymentTerm === "Spot Cash";
  const isDeferred = form.selectedPaymentTerm === "Deferred Cash";
  const downPaymentTotal = isSpotCash ? tcp : tcp * (downPaymentPct / 100);
  const netDownPayment = Math.max(downPaymentTotal - reservationFee, 0);
  const loanableAmount = isSpotCash ? 0 : Math.max(tcp - downPaymentTotal, 0);

  const annualRate =
    form.selectedPaymentTerm === "In-House Financing"
      ? 0.105
      : form.selectedPaymentTerm === "Bank / Pag-IBIG Financing"
      ? 0.0685
      : 0;
  const monthlyRate = annualRate / 12;
  const totalMonths = isDeferred ? 24 : loanYears * 12;

  let monthlyAmortization = 0;
  if (isDeferred) {
    monthlyAmortization = loanableAmount / 24;
  } else if (loanableAmount > 0 && monthlyRate > 0) {
    const f = Math.pow(1 + monthlyRate, totalMonths);
    monthlyAmortization = (loanableAmount * monthlyRate * f) / (f - 1);
  }

  const validateAndNext = () => {
    setError(null);
    if (step === 2) {
      if (
        !form.buyerName.trim() ||
        !form.email.trim() ||
        !form.phone.trim() ||
        !form.tin.trim()
      ) {
        setError(
          "Please fill in your Legal Name, Email, Mobile Number, and TIN."
        );
        return;
      }
      if (!form.idFile || !form.secondaryIdFile || !form.incomeFile) {
        setError(
          "Please upload 2 Valid Government IDs and Proof of Income to proceed."
        );
        return;
      }
    }
    if (step === 3 && !form.eSignatureChecked) {
      setError(
        "Please check the digital signature confirmation to accept the Reservation Agreement."
      );
      return;
    }
    setStep((s) => Math.min(s + 1, 4));
  };

  const handleCheckoutSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!paymentRef.trim() || !paymentProof) {
      setError(
        "Please enter your transaction reference number and upload proof of payment."
      );
      return;
    }
    const generatedRef = `AMR-2026-${Math.floor(1000 + Math.random() * 9000)}`;
    setReceiptNumber(generatedRef);
    onReserveConfirmed(item, generatedRef);
  };

  return (
    <div className="min-h-screen bg-[#FAF8F5] text-[#1F1D1C] py-10 px-4 sm:px-6">
      <div className="max-w-5xl mx-auto space-y-6">
        {!receiptNumber && (
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#1F1D1C]/75 hover:text-[#C86D8A]"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Explorer
          </button>
        )}

        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#C86D8A]">
            AM Residences Digital Reservation Desk
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#1F1D1C] mt-1">
            {title}
          </h1>
          <p className="text-xs text-[#1F1D1C]/65 mt-1">{subtitle}</p>
        </div>

        {/* 4-Step Stepper */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-white rounded-2xl border border-[#E5E0D8] p-4 shadow-sm">
          {STEPS.map((s) => {
            const done = step > s.num || Boolean(receiptNumber);
            const active = step === s.num && !receiptNumber;
            return (
              <div key={s.num} className="flex items-center gap-2.5">
                <div
                  className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold shrink-0 ${
                    done
                      ? "bg-emerald-600 text-white"
                      : active
                      ? "bg-[#C86D8A] text-white"
                      : "bg-[#FAF8F5] text-[#1F1D1C]/50 border border-[#E5E0D8]"
                  }`}
                >
                  {done ? <Check className="w-3.5 h-3.5" /> : s.num}
                </div>
                <div className="min-w-0">
                  <p className="text-[10px] uppercase tracking-wider text-[#1F1D1C]/55">
                    Step {s.num}
                  </p>
                  <p
                    className={`text-xs font-semibold truncate ${
                      active ? "text-[#C86D8A]" : "text-[#1F1D1C]"
                    }`}
                  >
                    {s.title}
                  </p>
                </div>
              </div>
            );
          })}
        </div>

        {error && (
          <div className="flex items-start gap-2.5 rounded-2xl bg-red-50 border border-red-200 p-4 text-xs text-red-800">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        {/* Receipt View */}
        {receiptNumber ? (
          <div className="bg-white rounded-3xl border border-[#E5E0D8] p-8 shadow-sm max-w-2xl mx-auto text-center space-y-5">
            <CheckCircle2 className="w-14 h-14 text-emerald-600 mx-auto" />
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#C86D8A]">
                Official Reservation Reference Receipt
              </p>
              <h2 className="font-display text-3xl font-semibold text-[#1F1D1C] mt-1">
                {receiptNumber}
              </h2>
              <p className="text-xs text-[#1F1D1C]/70 mt-2">
                Listing status has been locked to{" "}
                <strong className="text-amber-800">Pending Verification</strong>.
                AM Residences Treasury will verify your {checkoutMethod} payment
                and KYC documents within 24–48 business hours.
              </p>
            </div>

            <div className="rounded-2xl bg-[#FAF8F5] border border-[#E5E0D8] p-5 text-left text-xs space-y-2">
              <div className="flex justify-between">
                <span className="text-[#1F1D1C]/65">Buyer Name</span>
                <span className="font-semibold">{form.buyerName}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#1F1D1C]/65">Reserved Property</span>
                <span className="font-semibold">{title}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#1F1D1C]/65">Financing Term</span>
                <span className="font-semibold">{form.selectedPaymentTerm}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#1F1D1C]/65">Reservation Fee Paid</span>
                <span className="font-bold text-[#C86D8A]">
                  {formatPHP(reservationFee)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#1F1D1C]/65">Payment Reference</span>
                <span className="font-mono">{paymentRef}</span>
              </div>
            </div>

            <button
              type="button"
              onClick={onBack}
              className="px-8 py-3 rounded-full bg-[#C86D8A] hover:bg-[#b55a77] text-white text-xs font-semibold"
            >
              Return to Property Explorer
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Step Content */}
            <div className="lg:col-span-8 bg-white rounded-3xl border border-[#E5E0D8] p-6 sm:p-8 shadow-sm space-y-6">
              {/* STEP 1 */}
              {step === 1 && (
                <>
                  <div className="flex items-center gap-2">
                    <Calculator className="w-5 h-5 text-[#C86D8A]" />
                    <h2 className="font-display text-2xl font-semibold">
                      Step 1: Property Lock & Financing Calculator
                    </h2>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {(
                      [
                        "Spot Cash",
                        "Deferred Cash",
                        "In-House Financing",
                        "Bank / Pag-IBIG Financing",
                      ] as FinancingTermOption[]
                    ).map((term) => (
                      <button
                        key={term}
                        type="button"
                        onClick={() =>
                          setForm((f) => ({ ...f, selectedPaymentTerm: term }))
                        }
                        className={`p-4 rounded-2xl border text-left transition-all ${
                          form.selectedPaymentTerm === term
                            ? "border-[#C86D8A] bg-[#FAF8F5] ring-2 ring-[#C86D8A]/20"
                            : "border-[#E5E0D8] hover:border-[#C86D8A]/60"
                        }`}
                      >
                        <p className="text-xs font-semibold text-[#1F1D1C]">
                          {term}
                        </p>
                        <p className="text-[11px] text-[#1F1D1C]/60 mt-0.5">
                          {term === "Spot Cash"
                            ? "100% immediate settlement"
                            : term === "Deferred Cash"
                            ? "24 months zero-interest balance"
                            : term === "In-House Financing"
                            ? "10.5% p.a. developer financing"
                            : "Est. 6.85% p.a. partner lender"}
                        </p>
                      </button>
                    ))}
                  </div>

                  {!isSpotCash && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 pt-2">
                      <div>
                        <label className="block text-xs font-semibold mb-1.5">
                          Down Payment: {downPaymentPct}% (
                          {formatPHP(downPaymentTotal)})
                        </label>
                        <input
                          type="range"
                          min={10}
                          max={40}
                          step={5}
                          value={downPaymentPct}
                          onChange={(e) =>
                            setDownPaymentPct(Number(e.target.value))
                          }
                          className="w-full accent-[#C86D8A]"
                        />
                      </div>
                      {!isDeferred && (
                        <div>
                          <label className="block text-xs font-semibold mb-1.5">
                            Loan Term: {loanYears} Years
                          </label>
                          <input
                            type="range"
                            min={5}
                            max={25}
                            step={5}
                            value={loanYears}
                            onChange={(e) =>
                              setLoanYears(Number(e.target.value))
                            }
                            className="w-full accent-[#C86D8A]"
                          />
                        </div>
                      )}
                    </div>
                  )}

                  <div className="flex justify-end pt-3">
                    <button
                      type="button"
                      onClick={validateAndNext}
                      className="px-6 py-3 rounded-full bg-[#C86D8A] hover:bg-[#b55a77] text-white text-xs font-semibold inline-flex items-center gap-2"
                    >
                      Continue to Buyer Profile & KYC
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </div>
                </>
              )}

              {/* STEP 2 */}
              {step === 2 && (
                <>
                  <h2 className="font-display text-2xl font-semibold">
                    Step 2: Buyer Profile & KYC Upload
                  </h2>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                    <div>
                      <label className="block font-semibold mb-1">
                        Full Legal Name *
                      </label>
                      <input
                        type="text"
                        value={form.buyerName}
                        onChange={(e) =>
                          setForm({ ...form, buyerName: e.target.value })
                        }
                        placeholder="Juan Dela Cruz"
                        className="input-field"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold mb-1">
                        Email Address *
                      </label>
                      <input
                        type="email"
                        value={form.email}
                        onChange={(e) =>
                          setForm({ ...form, email: e.target.value })
                        }
                        placeholder="buyer@example.com"
                        className="input-field"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold mb-1">
                        Mobile Number *
                      </label>
                      <input
                        type="tel"
                        value={form.phone}
                        onChange={(e) =>
                          setForm({ ...form, phone: e.target.value })
                        }
                        placeholder="0917 123 4567"
                        className="input-field"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold mb-1">
                        Tax Identification Number (TIN) *
                      </label>
                      <input
                        type="text"
                        value={form.tin}
                        onChange={(e) =>
                          setForm({ ...form, tin: e.target.value })
                        }
                        placeholder="123-456-789-000"
                        className="input-field"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold mb-1">
                        Civil Status
                      </label>
                      <select
                        value={form.civilStatus}
                        onChange={(e) =>
                          setForm({
                            ...form,
                            civilStatus: e.target.value as ReservationForm["civilStatus"],
                          })
                        }
                        className="input-field"
                      >
                        <option value="Single">Single</option>
                        <option value="Married">Married</option>
                        <option value="Widowed">Widowed</option>
                        <option value="Legally Separated">
                          Legally Separated
                        </option>
                      </select>
                    </div>
                    <div>
                      <label className="block font-semibold mb-1">
                        Gross Monthly Income (PHP)
                      </label>
                      <input
                        type="number"
                        min={0}
                        value={form.monthlyIncome}
                        onChange={(e) =>
                          setForm({
                            ...form,
                            monthlyIncome: Number(e.target.value),
                          })
                        }
                        className="input-field"
                      />
                    </div>
                  </div>

                  {/* KYC Dropzones */}
                  <div className="space-y-3 pt-2 text-xs">
                    <p className="font-semibold uppercase tracking-wider text-[#C86D8A]">
                      Required KYC Documents
                    </p>
                    {[
                      {
                        label: "Valid Government ID #1 (Passport / Driver's License) *",
                        file: form.idFile,
                        onSelect: (f: File | null) =>
                          setForm({ ...form, idFile: f }),
                      },
                      {
                        label: "Valid Government ID #2 (UMID / PhilID / Postal) *",
                        file: form.secondaryIdFile || null,
                        onSelect: (f: File | null) =>
                          setForm({ ...form, secondaryIdFile: f }),
                      },
                      {
                        label: "Proof of Income (COE / Payslips / ITR) *",
                        file: form.incomeFile,
                        onSelect: (f: File | null) =>
                          setForm({ ...form, incomeFile: f }),
                      },
                    ].map((dz) => (
                      <label
                        key={dz.label}
                        className="flex items-center justify-between rounded-2xl border border-dashed border-[#E5E0D8] bg-[#FAF8F5] px-4 py-3.5 cursor-pointer hover:border-[#C86D8A]"
                      >
                        <div>
                          <p className="font-semibold text-[#1F1D1C]">
                            {dz.label}
                          </p>
                          <p className="text-[11px] text-[#1F1D1C]/60">
                            {dz.file ? dz.file.name : "Click to upload PDF, JPG, or PNG"}
                          </p>
                        </div>
                        <Upload className="w-4 h-4 text-[#C86D8A] shrink-0" />
                        <input
                          type="file"
                          accept=".pdf,.jpg,.jpeg,.png"
                          className="hidden"
                          onChange={(e) =>
                            dz.onSelect(e.target.files?.[0] || null)
                          }
                        />
                      </label>
                    ))}
                  </div>

                  <div className="flex justify-between pt-3">
                    <button
                      type="button"
                      onClick={() => setStep(1)}
                      className="px-6 py-3 rounded-full border border-[#E5E0D8] text-xs font-semibold"
                    >
                      Back
                    </button>
                    <button
                      type="button"
                      onClick={validateAndNext}
                      className="px-6 py-3 rounded-full bg-[#C86D8A] hover:bg-[#b55a77] text-white text-xs font-semibold inline-flex items-center gap-2"
                    >
                      Continue to Agreement
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </div>
                </>
              )}

              {/* STEP 3 */}
              {step === 3 && (
                <>
                  <div className="flex items-center gap-2">
                    <FileCheck2 className="w-5 h-5 text-[#C86D8A]" />
                    <h2 className="font-display text-2xl font-semibold">
                      Step 3: Digital Reservation Agreement
                    </h2>
                  </div>

                  <div className="rounded-2xl bg-[#FAF8F5] border border-[#E5E0D8] p-5 text-xs space-y-3 leading-relaxed text-[#1F1D1C]/85">
                    <p>
                      <strong>1. Property Allocation:</strong> Upon settlement
                      of the Reservation Fee of{" "}
                      <strong>{formatPHP(reservationFee)}</strong>, AM
                      Residences places the selected unit/parcel under{" "}
                      <em>Pending Verification</em>.
                    </p>
                    <p>
                      <strong>2. 30-Day Document Submission Holding Rule:</strong>{" "}
                      The buyer must complete all remaining KYC, signed
                      Reservation Agreement, and financing pre-qualification
                      documents within <strong>30 calendar days</strong> from
                      the reservation date. Failure to comply may result in
                      forfeiture of the hold.
                    </p>
                    <p>
                      <strong>3. Financing & Ownership:</strong> Monthly
                      amortizations are indicative estimates. Ownership transfers
                      only upon full payment and execution of the Deed of
                      Absolute Sale.
                    </p>
                  </div>

                  <label className="flex items-start gap-3 p-4 rounded-2xl border border-[#E5E0D8] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={form.eSignatureChecked}
                      onChange={(e) =>
                        setForm({
                          ...form,
                          eSignatureChecked: e.target.checked,
                        })
                      }
                      className="mt-0.5 w-4 h-4 accent-[#C86D8A]"
                    />
                    <span className="text-xs text-[#1F1D1C]">
                      <strong>Digital Signature Confirmation:</strong> I,{" "}
                      <strong>{form.buyerName}</strong>, confirm that all
                      submitted KYC records are accurate and I agree to the
                      30-day document submission rule and Reservation Agreement.
                    </span>
                  </label>

                  <div className="flex justify-between pt-3">
                    <button
                      type="button"
                      onClick={() => setStep(2)}
                      className="px-6 py-3 rounded-full border border-[#E5E0D8] text-xs font-semibold"
                    >
                      Back
                    </button>
                    <button
                      type="button"
                      onClick={validateAndNext}
                      className="px-6 py-3 rounded-full bg-[#C86D8A] hover:bg-[#b55a77] text-white text-xs font-semibold inline-flex items-center gap-2"
                    >
                      Proceed to Checkout
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </div>
                </>
              )}

              {/* STEP 4 */}
              {step === 4 && (
                <form onSubmit={handleCheckoutSubmit} className="space-y-5">
                  <div className="flex items-center gap-2">
                    <CreditCard className="w-5 h-5 text-[#C86D8A]" />
                    <h2 className="font-display text-2xl font-semibold">
                      Step 4: Reservation Fee Checkout
                    </h2>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    {(
                      [
                        "GCash",
                        "InstaPay / Bank Transfer",
                        "Credit / Debit Card",
                      ] as CheckoutPaymentMethod[]
                    ).map((m) => (
                      <button
                        key={m}
                        type="button"
                        onClick={() => setCheckoutMethod(m)}
                        className={`p-3.5 rounded-2xl border text-left text-xs font-semibold ${
                          checkoutMethod === m
                            ? "border-[#C86D8A] bg-[#FAF8F5] ring-2 ring-[#C86D8A]/20"
                            : "border-[#E5E0D8]"
                        }`}
                      >
                        {m}
                      </button>
                    ))}
                  </div>

                  <div className="rounded-2xl bg-[#FAF8F5] border border-[#E5E0D8] p-4 text-xs space-y-1.5">
                    <p className="font-semibold text-[#C86D8A]">
                      Payment Instructions ({checkoutMethod})
                    </p>
                    <p>
                      Remit exactly <strong>{formatPHP(reservationFee)}</strong>{" "}
                      to AM Residences Property Holdings Corp. (BDO
                      0045-8019-3321 / GCash 0917-888-2468).
                    </p>
                  </div>

                  <div className="space-y-3 text-xs">
                    <div>
                      <label className="block font-semibold mb-1">
                        Transaction Reference Number *
                      </label>
                      <input
                        type="text"
                        required
                        value={paymentRef}
                        onChange={(e) => setPaymentRef(e.target.value)}
                        placeholder="Enter payment reference number"
                        className="input-field"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold mb-1">
                        Upload Proof of Payment *
                      </label>
                      <input
                        type="file"
                        required
                        accept=".pdf,.jpg,.jpeg,.png"
                        onChange={(e) =>
                          setPaymentProof(e.target.files?.[0] || null)
                        }
                        className="text-xs"
                      />
                    </div>
                  </div>

                  <div className="flex justify-between pt-3">
                    <button
                      type="button"
                      onClick={() => setStep(3)}
                      className="px-6 py-3 rounded-full border border-[#E5E0D8] text-xs font-semibold"
                    >
                      Back
                    </button>
                    <button
                      type="submit"
                      className="px-7 py-3 rounded-full bg-[#C86D8A] hover:bg-[#b55a77] text-white text-xs font-semibold inline-flex items-center gap-2"
                    >
                      <ShieldCheck className="w-4 h-4" />
                      Submit Reservation & Lock Listing
                    </button>
                  </div>
                </form>
              )}
            </div>

            {/* Financial Summary Table Sidebar */}
            <div className="lg:col-span-4 bg-white rounded-3xl border border-[#E5E0D8] p-6 shadow-sm space-y-4 lg:sticky lg:top-24">
              <h3 className="font-display text-xl font-semibold text-[#1F1D1C] border-b border-[#E5E0D8] pb-3">
                Financial Summary
              </h3>
              <div className="space-y-2.5 text-xs">
                <div className="flex justify-between">
                  <span className="text-[#1F1D1C]/65">Total Contract Price</span>
                  <span className="font-semibold">{formatPHP(tcp)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#1F1D1C]/65">Reservation Fee</span>
                  <span className="font-bold text-[#C86D8A]">
                    {formatPHP(reservationFee)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#1F1D1C]/65">Payment Term</span>
                  <span className="font-medium">{form.selectedPaymentTerm}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#1F1D1C]/65">Net Downpayment</span>
                  <span className="font-semibold">
                    {formatPHP(netDownPayment)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#1F1D1C]/65">Loanable Amount</span>
                  <span className="font-semibold">
                    {formatPHP(loanableAmount)}
                  </span>
                </div>
                {!isSpotCash && (
                  <div className="flex justify-between pt-2.5 border-t border-[#E5E0D8]">
                    <span className="text-[#1F1D1C]/65">
                      Est. Monthly Amortization
                    </span>
                    <span className="font-bold text-sm text-[#1F1D1C]">
                      {formatPHP(monthlyAmortization)}
                    </span>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
