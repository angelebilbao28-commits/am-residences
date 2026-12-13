import { useEffect, useState } from "react";
import {
  CheckCircle2,
  Clock,
  FileText,
  Upload,
  Download,
  Phone,
  Mail,
  AlertCircle,
  RefreshCw,
  Building2,
  Receipt,
  Calendar,
  Printer,
  ArrowRight,
  Trash2,
  XCircle,
} from "lucide-react";
import {
  printOfficialReceipt,
  printReservationAcknowledgment,
  printViewingPass,
  type ViewingRecord,
} from "../lib/printDocuments";
import {
  supabase,
  type AgentRecord,
  type PaymentMethod,
  type PropertyRecord,
  type ReservationDocumentRecord,
  type ReservationHistoryRecord,
  type ReservationPaymentRecord,
  type ReservationRecord,
  type ReservationStatus,
} from "../lib/supabase";
import {
  formatDateTime,
  formatPHP,
  getPaymentStatusLabel,
  getPaymentStatusStyle,
  getReservationStatusStyle,
} from "../lib/format";

interface CustomerTrackingDashboardProps {
  userId: string;
  properties: PropertyRecord[];
  agents: AgentRecord[];
  initialTab?: "reservations" | "viewings";
  onBrowseProperties: () => void;
  onContactAgent: (property: PropertyRecord | null) => void;
  onReserveProperty?: (property: PropertyRecord) => void;
  onReservationsChanged?: () => void;
}

const LIFECYCLE_STEPS: ReservationStatus[] = [
  "Pending Payment",
  "Pending Verification",
  "Additional Requirements Needed",
  "Confirmed",
  "Processing",
  "Ready for Turnover",
  "Completed",
];

export function CustomerTrackingDashboard({
  userId,
  properties,
  agents,
  initialTab = "reservations",
  onBrowseProperties,
  onContactAgent,
  onReserveProperty,
  onReservationsChanged,
}: CustomerTrackingDashboardProps) {
  const [activeTab, setActiveTab] = useState<"reservations" | "viewings">(
    initialTab
  );
  const [reservations, setReservations] = useState<ReservationRecord[]>([]);
  const [viewings, setViewings] = useState<ViewingRecord[]>([]);
  const [payments, setPayments] = useState<
    Record<string, ReservationPaymentRecord[]>
  >({});
  const [documents, setDocuments] = useState<
    Record<string, ReservationDocumentRecord[]>
  >({});
  const [history, setHistory] = useState<
    Record<string, ReservationHistoryRecord[]>
  >({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [actionMsg, setActionMsg] = useState<string | null>(null);

  // Payment resubmission state
  const [payResId, setPayResId] = useState<string | null>(null);
  const [payMethod, setPayMethod] = useState<PaymentMethod>("GCash");
  const [payRef, setPayRef] = useState("");
  const [payFile, setPayFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);

  // Cancel / Delete confirmation state
  const [cancellingId, setCancellingId] = useState<string | null>(null);
  const [cancelReason, setCancelReason] = useState("");
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  // Reschedule viewing state
  const [reschedulingViewingId, setReschedulingViewingId] = useState<
    string | null
  >(null);
  const [reschedDate, setReschedDate] = useState("");
  const [reschedTime, setReschedTime] = useState("10:00 AM");
  const [reschedAgentId, setReschedAgentId] = useState<number>(1);
  const [reschedBookedSlots, setReschedBookedSlots] = useState<string[]>([]);

  useEffect(() => {
    setActiveTab(initialTab);
  }, [initialTab]);

  useEffect(() => {
    if (!reschedulingViewingId || !reschedDate || !reschedAgentId) {
      setReschedBookedSlots([]);
      return;
    }
    supabase
      .rpc("get_booked_viewing_slots", {
        p_agent_id: reschedAgentId,
        p_date: reschedDate,
      })
      .then(({ data }) => {
        setReschedBookedSlots(Array.isArray(data) ? (data as string[]) : []);
      });
  }, [reschedulingViewingId, reschedDate, reschedAgentId]);

  const loadData = async () => {
    setLoading(true);
    setError(null);
    try {
      const [{ data: resList, error: resErr }, { data: viewList }] =
        await Promise.all([
          supabase
            .from("reservations")
            .select("*")
            .eq("user_id", userId)
            .order("created_at", { ascending: false }),
          supabase
            .from("property_viewings")
            .select("*")
            .eq("user_id", userId)
            .order("preferred_date", { ascending: true }),
        ]);

      if (resErr) throw resErr;
      setViewings((viewList || []) as ViewingRecord[]);
      const list = (resList || []) as ReservationRecord[];
      setReservations(list);

      if (list.length > 0) {
        const ids = list.map((r) => r.reservation_id);

        const [{ data: payRows }, { data: docRows }, { data: histRows }] =
          await Promise.all([
            supabase
              .from("reservation_payments")
              .select("*")
              .in("reservation_id", ids)
              .order("submitted_at", { ascending: false }),
            supabase
              .from("reservation_documents")
              .select("*")
              .in("reservation_id", ids)
              .order("created_at", { ascending: false }),
            supabase
              .from("reservation_status_history")
              .select("*")
              .in("reservation_id", ids)
              .order("created_at", { ascending: true }),
          ]);

        const payMap: Record<string, ReservationPaymentRecord[]> = {};
        (payRows || []).forEach((p: ReservationPaymentRecord) => {
          if (!payMap[p.reservation_id]) payMap[p.reservation_id] = [];
          payMap[p.reservation_id].push(p);
        });
        setPayments(payMap);

        const docMap: Record<string, ReservationDocumentRecord[]> = {};
        (docRows || []).forEach((d: ReservationDocumentRecord) => {
          if (!docMap[d.reservation_id]) docMap[d.reservation_id] = [];
          docMap[d.reservation_id].push(d);
        });
        setDocuments(docMap);

        const histMap: Record<string, ReservationHistoryRecord[]> = {};
        (histRows || []).forEach((h: ReservationHistoryRecord) => {
          if (!histMap[h.reservation_id]) histMap[h.reservation_id] = [];
          histMap[h.reservation_id].push(h);
        });
        setHistory(histMap);
      }
    } catch (err: unknown) {
      setError(
        err instanceof Error ? err.message : "Failed to load reservations."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [userId]);

  const handleDownloadPrivateFile = async (bucket: string, path: string) => {
    const { data, error: signErr } = await supabase.storage
      .from(bucket)
      .createSignedUrl(path, 120);
    if (signErr || !data?.signedUrl) {
      setError("Unable to generate secure download link.");
      return;
    }
    window.open(data.signedUrl, "_blank", "noopener,noreferrer");
  };

  const handleResubmitPayment = async (res: ReservationRecord) => {
    setError(null);
    setActionMsg(null);
    if (payMethod !== "Cash / On-Site" && (!payRef.trim() || !payFile)) {
      setError(
        "Please provide both transaction reference number and proof of payment."
      );
      return;
    }

    setBusy(true);
    try {
      let proofPath: string | null = null;
      if (payFile) {
        const safeName = payFile.name.replace(/[^a-zA-Z0-9._-]/g, "_");
        proofPath = `${userId}/${res.reservation_id}/proof_${Date.now()}_${safeName}`;
        const { error: upErr } = await supabase.storage
          .from("payment-proofs")
          .upload(proofPath, payFile, { upsert: true });
        if (upErr) throw upErr;
      }

      const isElectronic = payMethod !== "Cash / On-Site";
      const { error: payErr } = await supabase
        .from("reservation_payments")
        .insert({
          reservation_id: res.reservation_id,
          user_id: userId,
          payment_method: payMethod,
          payment_reference: isElectronic ? payRef.trim() : null,
          proof_path: proofPath,
          amount: res.reservation_fee,
          status: isElectronic ? "pending_verification" : "unverified",
        });
      if (payErr) throw payErr;

      if (isElectronic) {
        await supabase
          .from("reservations")
          .update({
            status: "Pending Verification",
            payment_status: "pending_verification",
            payment_method: payMethod,
            payment_reference: payRef.trim(),
          })
          .eq("reservation_id", res.reservation_id);

        await supabase.from("reservation_status_history").insert({
          reservation_id: res.reservation_id,
          old_status: res.status,
          new_status: "Pending Verification",
          note: `Buyer submitted ${payMethod} payment proof (Ref: ${payRef.trim()}).`,
          changed_by: userId,
          changed_by_name: res.client_name,
          reason: "Payment submitted",
        });
      }

      setPayResId(null);
      setPayRef("");
      setPayFile(null);
      setActionMsg(
        "Payment submission recorded. Our Treasury team will verify it shortly."
      );
      await loadData();
    } catch (err: unknown) {
      setError(
        err instanceof Error ? err.message : "Failed to submit payment."
      );
    } finally {
      setBusy(false);
    }
  };

  const handleCancelReservation = async (res: ReservationRecord) => {
    setError(null);
    setActionMsg(null);
    setBusy(true);
    try {
      const reason = cancelReason.trim() || "Cancelled by customer";
      const { error: upErr } = await supabase
        .from("reservations")
        .update({
          status: "Cancelled",
          cancellation_reason: reason,
        })
        .eq("reservation_id", res.reservation_id)
        .eq("user_id", userId);
      if (upErr) throw upErr;

      await supabase.from("reservation_status_history").insert({
        reservation_id: res.reservation_id,
        old_status: res.status,
        new_status: "Cancelled",
        note: `Reservation cancelled by buyer: ${reason}`,
        changed_by: userId,
        changed_by_name: res.client_name,
        reason,
      });

      setCancellingId(null);
      setCancelReason("");
      setActionMsg(
        `Reservation ${res.reservation_number} has been cancelled.`
      );
      await loadData();
      onReservationsChanged?.();
    } catch (err: unknown) {
      const msg =
        err && typeof err === "object" && "message" in err
          ? String((err as { message: unknown }).message)
          : "Failed to cancel reservation.";
      setError(msg);
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteReservation = async (res: ReservationRecord) => {
    setError(null);
    setActionMsg(null);
    setBusy(true);
    try {
      const { error: delErr } = await supabase
        .from("reservations")
        .delete()
        .eq("reservation_id", res.reservation_id)
        .eq("user_id", userId);
      if (delErr) throw delErr;

      setConfirmDeleteId(null);
      setActionMsg(
        `Reservation ${res.reservation_number} has been permanently deleted.`
      );
      await loadData();
      onReservationsChanged?.();
    } catch (err: unknown) {
      const msg =
        err && typeof err === "object" && "message" in err
          ? String((err as { message: unknown }).message)
          : "Failed to delete reservation.";
      setError(msg);
    } finally {
      setBusy(false);
    }
  };

  const handleCancelViewing = async (viewingId: string) => {
    setError(null);
    setActionMsg(null);
    setBusy(true);
    try {
      const { error: upErr } = await supabase
        .from("property_viewings")
        .update({ status: "Cancelled" })
        .eq("viewing_id", viewingId)
        .eq("user_id", userId);
      if (upErr) throw upErr;
      setActionMsg("Property viewing has been cancelled.");
      await loadData();
    } catch (err: unknown) {
      const msg =
        err && typeof err === "object" && "message" in err
          ? String((err as { message: unknown }).message)
          : "Failed to cancel viewing.";
      setError(msg);
    } finally {
      setBusy(false);
    }
  };

  const handleRescheduleViewing = async (v: ViewingRecord) => {
    setError(null);
    setActionMsg(null);
    if (!reschedDate) {
      setError("Please select a new viewing date.");
      return;
    }
    if (reschedBookedSlots.includes(reschedTime)) {
      setError("Selected time slot is already booked for this agent.");
      return;
    }
    setBusy(true);
    try {
      const { error: upErr } = await supabase
        .from("property_viewings")
        .update({
          preferred_date: reschedDate,
          preferred_time: reschedTime,
          agent_id: reschedAgentId,
          status: "Requested",
        })
        .eq("viewing_id", v.viewing_id)
        .eq("user_id", userId);
      if (upErr) throw upErr;
      setReschedulingViewingId(null);
      setActionMsg("Viewing rescheduled successfully.");
      await loadData();
    } catch (err: unknown) {
      const msg =
        err && typeof err === "object" && "message" in err
          ? String((err as { message: unknown }).message)
          : "Failed to reschedule viewing.";
      setError(msg);
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteViewing = async (viewingId: string) => {
    setError(null);
    setBusy(true);
    try {
      const { error: delErr } = await supabase
        .from("property_viewings")
        .delete()
        .eq("viewing_id", viewingId)
        .eq("user_id", userId);
      if (delErr) throw delErr;
      setActionMsg("Scheduled viewing removed.");
      await loadData();
    } catch (err: unknown) {
      const msg =
        err && typeof err === "object" && "message" in err
          ? String((err as { message: unknown }).message)
          : "Failed to delete viewing.";
      setError(msg);
    } finally {
      setBusy(false);
    }
  };

  const handleUploadMissingDoc = async (
    res: ReservationRecord,
    file: File | undefined
  ) => {
    if (!file) return;
    setError(null);
    setBusy(true);
    try {
      const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_");
      const path = `${userId}/${res.reservation_id}/additional_${Date.now()}_${safeName}`;
      const { error: upErr } = await supabase.storage
        .from("reservation-documents")
        .upload(path, file, { upsert: true });
      if (upErr) throw upErr;

      await supabase.from("reservation_documents").insert({
        reservation_id: res.reservation_id,
        user_id: userId,
        document_type: "other",
        is_required: true,
        file_name: file.name,
        file_path: path,
        mime_type: file.type,
        file_size: file.size,
        status: "uploaded",
      });

      await supabase.from("reservation_status_history").insert({
        reservation_id: res.reservation_id,
        old_status: res.status,
        new_status: res.status,
        note: `Buyer uploaded additional requirement: ${file.name}`,
        changed_by: userId,
        changed_by_name: res.client_name,
        reason: "Additional document uploaded",
      });

      setActionMsg(`Uploaded ${file.name} for staff review.`);
      await loadData();
    } catch (err: unknown) {
      setError(
        err instanceof Error ? err.message : "Failed to upload document."
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#FFF0F5] py-10 px-4 sm:px-6">
      <div className="max-w-5xl mx-auto space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#D87093]">
              Buyer Portal
            </p>
            <h1 className="font-display text-3xl md:text-4xl font-semibold text-[#2D2427]">
              {activeTab === "viewings"
                ? "My Scheduled Property Viewings"
                : "My Property Reservations"}
            </h1>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex rounded-full bg-white p-1 border border-[#E6B8C2] shadow-sm">
              <button
                type="button"
                onClick={() => setActiveTab("reservations")}
                className={`px-4 py-1.5 rounded-full text-xs font-semibold transition-colors ${
                  activeTab === "reservations"
                    ? "bg-[#D87093] text-white"
                    : "text-[#880E4F] hover:bg-[#FFF0F5]"
                }`}
              >
                My Reservations ({reservations.length})
              </button>
              <button
                type="button"
                onClick={() => setActiveTab("viewings")}
                className={`px-4 py-1.5 rounded-full text-xs font-semibold transition-colors ${
                  activeTab === "viewings"
                    ? "bg-[#D87093] text-white"
                    : "text-[#880E4F] hover:bg-[#FFF0F5]"
                }`}
              >
                My Viewings ({viewings.length})
              </button>
            </div>
            <button
              type="button"
              onClick={loadData}
              className="btn-outline inline-flex items-center gap-2 py-2 px-4 text-xs"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              Refresh
            </button>
          </div>
        </div>

        {error && (
          <div className="flex items-start gap-2.5 rounded-xl bg-red-50 border border-red-200 p-4 text-xs text-red-800">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        {actionMsg && (
          <div className="flex items-start gap-2.5 rounded-xl bg-emerald-50 border border-emerald-200 p-4 text-xs text-emerald-800">
            <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{actionMsg}</span>
          </div>
        )}

        {loading ? (
          <div className="bg-white rounded-2xl border border-[#E6B8C2]/70 p-12 text-center text-sm text-[#8a7a7a]">
            Loading your viewings and reservations...
          </div>
        ) : activeTab === "viewings" ? (
          /* SCHEDULED PROPERTY VIEWINGS TAB */
          viewings.length === 0 ? (
            <div className="bg-white rounded-2xl border border-[#E6B8C2]/70 p-12 text-center space-y-4">
              <Calendar className="w-12 h-12 text-[#D87093] mx-auto" />
              <h2 className="font-display text-2xl font-semibold text-[#2D2427]">
                No Scheduled Viewings Yet
              </h2>
              <p className="text-xs text-[#8a7a7a] max-w-md mx-auto">
                Open any property details page and click Schedule a Property
                Viewing to book a private tour with your preferred specialist.
              </p>
              <button
                type="button"
                onClick={onBrowseProperties}
                className="btn-primary"
              >
                Browse Properties
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {viewings.map((v) => {
                const prop = properties.find(
                  (p) => p.property_id === v.property_id
                );
                const ag = agents.find((a) => a.agent_id === v.agent_id);
                const nextStepText =
                  v.status === "Requested"
                    ? "Awaiting confirmation from your assigned specialist. No payment or receipt is required for a viewing."
                    : v.status === "Confirmed"
                    ? "Confirmed. Please bring a valid ID and your Viewing Pass on your scheduled date."
                    : v.status === "Completed"
                    ? "Site tour completed. Ready to secure this property? Proceed to online reservation."
                    : "This viewing request was cancelled.";

                return (
                  <div
                    key={v.viewing_id}
                    className="bg-white rounded-2xl border border-[#E6B8C2] p-5 shadow-sm space-y-3"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-[11px] font-semibold uppercase tracking-wider text-[#D87093]">
                          VIEW-{v.viewing_id.slice(0, 8).toUpperCase()}
                        </p>
                        <h3 className="font-display text-lg font-semibold text-[#2D2427]">
                          {prop?.name || `Property #${v.property_id}`}
                        </h3>
                      </div>
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${
                          v.status === "Confirmed"
                            ? "bg-emerald-50 text-emerald-800 border-emerald-200"
                            : v.status === "Completed"
                            ? "bg-sky-50 text-sky-800 border-sky-200"
                            : v.status === "Cancelled"
                            ? "bg-red-50 text-red-800 border-red-200"
                            : "bg-amber-50 text-amber-800 border-amber-200"
                        }`}
                      >
                        {v.status}
                      </span>
                    </div>

                    <div className="text-xs text-[#2D2427] space-y-1">
                      <p>
                        <strong>Schedule:</strong> {v.preferred_date} at{" "}
                        {v.preferred_time}
                      </p>
                      <p>
                        <strong>Specialist:</strong>{" "}
                        {ag ? `${ag.name} (${ag.phone})` : "Assigned Agent"}
                      </p>
                    </div>

                    <p className="text-xs text-[#8a7a7a] bg-[#FFF0F5]/70 rounded-xl p-3 border border-[#E6B8C2]/60">
                      <strong>Next Step:</strong> {nextStepText}
                    </p>

                    <div className="flex flex-wrap gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => printViewingPass(v, prop, ag)}
                        className="btn-outline py-1.5 px-3 text-xs inline-flex items-center gap-1.5"
                      >
                        <Printer className="w-3.5 h-3.5" />
                        Print Viewing Pass
                      </button>
                      {ag && (
                        <a
                          href={`mailto:${ag.email}?subject=${encodeURIComponent(
                            `Viewing Inquiry: ${prop?.name || "AM Residences"}`
                          )}`}
                          className="py-1.5 px-3 rounded-full border border-[#E6B8C2] text-xs font-semibold text-[#880E4F] hover:bg-[#FFF0F5] inline-flex items-center gap-1"
                        >
                          <Mail className="w-3.5 h-3.5" />
                          Send Email
                        </a>
                      )}
                      {v.status !== "Cancelled" && v.status !== "Completed" && (
                        <>
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => {
                              setReschedulingViewingId(
                                reschedulingViewingId === v.viewing_id
                                  ? null
                                  : v.viewing_id
                              );
                              setReschedDate(v.preferred_date);
                              setReschedTime(v.preferred_time);
                              setReschedAgentId(
                                v.agent_id || agents[0]?.agent_id || 1
                              );
                            }}
                            className="py-1.5 px-3 rounded-full border border-[#E6B8C2] text-xs font-semibold text-[#880E4F] hover:bg-[#FFF0F5]"
                          >
                            Reschedule
                          </button>
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => handleCancelViewing(v.viewing_id)}
                            className="py-1.5 px-3 rounded-full border border-amber-300 text-xs font-semibold text-amber-800 hover:bg-amber-50"
                          >
                            Cancel Viewing
                          </button>
                        </>
                      )}
                      {prop &&
                        v.status !== "Cancelled" &&
                        onReserveProperty && (
                          <button
                            type="button"
                            onClick={() => onReserveProperty(prop)}
                            className="btn-primary py-1.5 px-3 text-xs inline-flex items-center gap-1.5"
                          >
                            Reserve Property
                            <ArrowRight className="w-3.5 h-3.5" />
                          </button>
                        )}
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => handleDeleteViewing(v.viewing_id)}
                        className="py-1.5 px-3 rounded-full border border-red-200 text-xs font-semibold text-red-700 hover:bg-red-50 inline-flex items-center gap-1"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        Delete
                      </button>
                    </div>

                    {reschedulingViewingId === v.viewing_id && (
                      <div className="mt-2 rounded-xl bg-[#FFF0F5] border border-[#E6B8C2] p-4 text-xs space-y-3">
                        <p className="font-semibold text-[#880E4F]">
                          Reschedule Viewing (Based on Agent Availability)
                        </p>
                        <div>
                          <label className="block font-medium mb-1">
                            Select Available Specialist
                          </label>
                          <select
                            value={reschedAgentId}
                            onChange={(e) =>
                              setReschedAgentId(Number(e.target.value))
                            }
                            className="input-field"
                          >
                            {agents.map((a) => (
                              <option
                                key={a.agent_id}
                                value={a.agent_id}
                                disabled={a.status !== "Available"}
                              >
                                {a.name} ({a.status})
                              </option>
                            ))}
                          </select>
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                          <div>
                            <label className="block font-medium mb-1">
                              New Date
                            </label>
                            <input
                              type="date"
                              min={new Date().toISOString().split("T")[0]}
                              value={reschedDate}
                              onChange={(e) => setReschedDate(e.target.value)}
                              className="input-field"
                            />
                          </div>
                          <div>
                            <label className="block font-medium mb-1">
                              New Time (9 AM – 6 PM)
                            </label>
                            <select
                              value={reschedTime}
                              onChange={(e) => setReschedTime(e.target.value)}
                              className="input-field"
                            >
                              {[
                                "09:00 AM",
                                "10:00 AM",
                                "11:00 AM",
                                "01:00 PM",
                                "02:00 PM",
                                "03:00 PM",
                                "04:00 PM",
                                "05:00 PM",
                              ].map((slot) => {
                                const booked = reschedBookedSlots.includes(slot);
                                return (
                                  <option
                                    key={slot}
                                    value={slot}
                                    disabled={booked}
                                  >
                                    {slot}
                                    {booked ? " — Booked" : ""}
                                  </option>
                                );
                              })}
                            </select>
                          </div>
                        </div>
                        <div className="flex gap-2">
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => handleRescheduleViewing(v)}
                            className="btn-primary py-1.5 px-4 text-xs"
                          >
                            {busy ? "Saving..." : "Confirm Reschedule"}
                          </button>
                          <button
                            type="button"
                            onClick={() => setReschedulingViewingId(null)}
                            className="btn-outline py-1.5 px-4 text-xs"
                          >
                            Cancel
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )
        ) : (
          <div className="space-y-8">
            {reservations.length === 0 ? (
              <div className="bg-white rounded-2xl border border-[#E6B8C2]/70 p-12 text-center space-y-4">
                <Building2 className="w-12 h-12 text-[#D87093] mx-auto" />
                <h2 className="font-display text-2xl font-semibold text-[#2D2427]">
                  No Reservations Yet
                </h2>
                <p className="text-xs text-[#8a7a7a] max-w-md mx-auto">
                  Explore our available residential properties to schedule a
                  private viewing or submit an online reservation application.
                </p>
                <button
                  type="button"
                  onClick={onBrowseProperties}
                  className="btn-primary"
                >
                  Browse Available Properties
                </button>
              </div>
            ) : (
              <div className="space-y-6">
            {reservations.map((res) => {
              const prop =
                properties.find((p) => p.property_id === res.property_id) ||
                null;
              const agent =
                agents.find((a) => a.agent_id === res.agent_id) || null;
              const resPayments = payments[res.reservation_id] || [];
              const latestPay = resPayments[0];
              const resDocs = documents[res.reservation_id] || [];
              const resHist = history[res.reservation_id] || [];

              const currentIdx = LIFECYCLE_STEPS.indexOf(
                res.status === "Pending" ? "Pending Payment" : res.status
              );
              const isTerminalNegative =
                res.status === "Cancelled" || res.status === "Expired";

              return (
                <div
                  key={res.reservation_id}
                  className="bg-white rounded-2xl border border-[#E6B8C2] shadow-sm overflow-hidden"
                >
                  {/* Card Header */}
                  <div className="bg-[#FFF0F5]/70 px-6 py-4 border-b border-[#E6B8C2]/60 flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <p className="text-[11px] uppercase tracking-wider text-[#8a7a7a]">
                        Reservation Reference
                      </p>
                      <p className="text-base font-bold text-[#880E4F]">
                        {res.reservation_number}
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`px-3 py-1 rounded-full text-xs font-semibold ${getReservationStatusStyle(
                          res.status
                        )}`}
                      >
                        {res.status}
                      </span>
                      <span
                        className={`px-3 py-1 rounded-full text-xs font-semibold ${getPaymentStatusStyle(
                          res.payment_status
                        )}`}
                      >
                        Payment: {getPaymentStatusLabel(res.payment_status)}
                      </span>
                    </div>
                  </div>

                  <div className="p-6 space-y-6">
                    {/* Property & Financial Summary */}
                    <div className="grid grid-cols-1 md:grid-cols-4 gap-4 text-xs">
                      <div>
                        <span className="text-[#8a7a7a] block">Property</span>
                        <span className="font-semibold text-[#2D2427] text-sm">
                          {prop?.name || `Property #${res.property_id}`}
                        </span>
                      </div>
                      <div>
                        <span className="text-[#8a7a7a] block">
                          Total Contract Price
                        </span>
                        <span className="font-semibold text-[#2D2427]">
                          {formatPHP(res.property_price)}
                        </span>
                      </div>
                      <div>
                        <span className="text-[#8a7a7a] block">
                          Reservation Fee
                        </span>
                        <span className="font-bold text-[#880E4F]">
                          {formatPHP(res.reservation_fee)}
                        </span>
                      </div>
                      <div>
                        <span className="text-[#8a7a7a] block">
                          Payment / Hold Deadline
                        </span>
                        <span className="font-medium text-[#2D2427] flex items-center gap-1">
                          <Clock className="w-3.5 h-3.5 text-[#D87093]" />
                          {formatDateTime(res.expires_at)}
                        </span>
                      </div>
                    </div>

                    {/* Visual Status Timeline */}
                    {!isTerminalNegative ? (
                      <div className="pt-2">
                        <p className="text-[11px] font-semibold uppercase tracking-wider text-[#880E4F] mb-3">
                          Reservation Progress Timeline
                        </p>
                        <div className="grid grid-cols-2 sm:grid-cols-7 gap-2">
                          {LIFECYCLE_STEPS.map((st, idx) => {
                            const reached =
                              currentIdx >= idx && currentIdx !== -1;
                            const isCurrent = currentIdx === idx;
                            return (
                              <div
                                key={st}
                                className={`rounded-xl p-2.5 border text-center transition-all ${
                                  isCurrent
                                    ? "border-[#D87093] bg-[#FFF0F5] text-[#880E4F] font-semibold"
                                    : reached
                                    ? "border-emerald-200 bg-emerald-50/70 text-emerald-800"
                                    : "border-[#E6B8C2]/40 bg-stone-50 text-[#8a7a7a]"
                                }`}
                              >
                                <p className="text-[10px] leading-tight">
                                  {st}
                                </p>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    ) : (
                      <div className="rounded-xl bg-red-50 border border-red-200 p-3.5 text-xs text-red-800">
                        <strong>Reservation {res.status}:</strong>{" "}
                        {res.cancellation_reason ||
                          "This reservation is no longer active."}
                      </div>
                    )}

                    {/* Alerts for Rejected Payment or Additional Requirements */}
                    {res.payment_status === "rejected" &&
                      latestPay?.rejection_reason && (
                        <div className="rounded-xl bg-red-50 border border-red-200 p-4 text-xs text-red-800 space-y-1">
                          <p className="font-semibold">
                            Payment Proof Rejected
                          </p>
                          <p>Reason: {latestPay.rejection_reason}</p>
                        </div>
                      )}

                    {res.status === "Additional Requirements Needed" &&
                      res.additional_requirements_note && (
                        <div className="rounded-xl bg-orange-50 border border-orange-200 p-4 text-xs text-orange-900 space-y-2">
                          <p className="font-semibold">
                            Additional Requirements Requested by Staff:
                          </p>
                          <p>{res.additional_requirements_note}</p>
                          <label className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-white border border-orange-300 text-xs font-semibold text-orange-900 cursor-pointer hover:bg-orange-100">
                            <Upload className="w-3.5 h-3.5" />
                            Upload Requested Document
                            <input
                              type="file"
                              accept=".pdf,.jpg,.jpeg,.png,.webp"
                              className="hidden"
                              onChange={(e) =>
                                handleUploadMissingDoc(res, e.target.files?.[0])
                              }
                            />
                          </label>
                        </div>
                      )}

                    {/* Printable Transactions & Official Receipt */}
                    <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-[#F9F6F0] border border-[#E6B8C2]/70 p-3.5 text-xs">
                      <div>
                        <p className="font-semibold text-[#2D2427]">
                          Printable Transaction Documents
                        </p>
                        <p className="text-[11px] text-[#8a7a7a]">
                          {res.payment_status === "approved" &&
                          res.receipt_number
                            ? `Official Receipt ${res.receipt_number} is ready to print.`
                            : "Official Receipt will be unlocked once AM Residences Treasury verifies your payment."}
                        </p>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={() =>
                            printReservationAcknowledgment(
                              res,
                              prop || undefined,
                              agent || undefined
                            )
                          }
                          className="btn-outline py-1.5 px-3 text-xs inline-flex items-center gap-1.5"
                        >
                          <Printer className="w-3.5 h-3.5" />
                          Print Acknowledgment Receipt
                        </button>
                        {res.payment_status === "approved" &&
                          res.receipt_number && (
                            <button
                              type="button"
                              onClick={() =>
                                printOfficialReceipt(
                                  res,
                                  prop || undefined,
                                  agent || undefined
                                )
                              }
                              className="btn-primary py-1.5 px-3 text-xs inline-flex items-center gap-1.5"
                            >
                              <Receipt className="w-3.5 h-3.5" />
                              Print Official Receipt
                            </button>
                          )}
                      </div>
                    </div>

                    {/* Payment Submission / Replacement Form */}
                    {(res.payment_status === "unverified" ||
                      res.payment_status === "rejected") &&
                      !isTerminalNegative && (
                        <div className="rounded-xl border border-[#E6B8C2] bg-[#FFF0F5]/40 p-4">
                          {payResId === res.reservation_id ? (
                            <div className="space-y-3">
                              <p className="text-xs font-semibold text-[#880E4F]">
                                Submit Payment Proof
                              </p>
                              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                <select
                                  value={payMethod}
                                  onChange={(e) =>
                                    setPayMethod(
                                      e.target.value as PaymentMethod
                                    )
                                  }
                                  className="input-field"
                                >
                                  <option value="GCash">GCash</option>
                                  <option value="Bank Transfer">
                                    Bank Transfer
                                  </option>
                                  <option value="Cash / On-Site">
                                    Cash / On-Site
                                  </option>
                                </select>
                                <input
                                  type="text"
                                  value={payRef}
                                  onChange={(e) => setPayRef(e.target.value)}
                                  placeholder="Transaction Reference Number"
                                  className="input-field"
                                />
                              </div>
                              <input
                                type="file"
                                accept=".pdf,.jpg,.jpeg,.png,.webp"
                                onChange={(e) =>
                                  setPayFile(e.target.files?.[0] || null)
                                }
                                className="text-xs"
                              />
                              <div className="flex gap-2">
                                <button
                                  type="button"
                                  disabled={busy}
                                  onClick={() => handleResubmitPayment(res)}
                                  className="btn-primary py-2 px-4 text-xs"
                                >
                                  {busy ? "Submitting..." : "Submit Payment"}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setPayResId(null)}
                                  className="btn-outline py-2 px-4 text-xs"
                                >
                                  Cancel
                                </button>
                              </div>
                            </div>
                          ) : (
                            <div className="flex flex-wrap items-center justify-between gap-3">
                              <p className="text-xs text-[#2D2427]">
                                {res.payment_status === "rejected"
                                  ? "Your previous payment proof was rejected. Please upload a valid payment proof."
                                  : "Awaiting reservation fee settlement."}
                              </p>
                              <button
                                type="button"
                                onClick={() => setPayResId(res.reservation_id)}
                                className="btn-primary py-2 px-4 text-xs"
                              >
                                {res.payment_status === "rejected"
                                  ? "Replace Payment Proof"
                                  : "Submit Payment Proof"}
                              </button>
                            </div>
                          )}
                        </div>
                      )}

                    {/* Uploaded Documents & History */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-5 pt-2 border-t border-[#E6B8C2]/40 text-xs">
                      <div>
                        <p className="font-semibold uppercase tracking-wider text-[#880E4F] mb-2">
                          Submitted Documents ({resDocs.length})
                        </p>
                        {resDocs.length === 0 ? (
                          <p className="text-[#8a7a7a]">
                            No documents uploaded yet.
                          </p>
                        ) : (
                          <ul className="space-y-1.5">
                            {resDocs.map((d) => (
                              <li
                                key={d.document_id}
                                className="flex items-center justify-between bg-[#FFF0F5]/50 rounded-lg px-3 py-2"
                              >
                                <span className="flex items-center gap-1.5 truncate">
                                  <FileText className="w-3.5 h-3.5 text-[#D87093] shrink-0" />
                                  <span className="truncate">
                                    {d.file_name}
                                  </span>
                                </span>
                                <button
                                  type="button"
                                  onClick={() =>
                                    handleDownloadPrivateFile(
                                      "reservation-documents",
                                      d.file_path
                                    )
                                  }
                                  className="inline-flex items-center gap-1 text-[#880E4F] font-semibold hover:underline shrink-0 ml-2"
                                >
                                  <Download className="w-3.5 h-3.5" />
                                  View
                                </button>
                              </li>
                            ))}
                          </ul>
                        )}
                      </div>

                      <div>
                        <p className="font-semibold uppercase tracking-wider text-[#880E4F] mb-2">
                          Audit & Status History
                        </p>
                        <ul className="space-y-1.5 max-h-36 overflow-y-auto">
                          {resHist.map((h) => (
                            <li
                              key={h.history_id}
                              className="bg-[#F9F6F0] rounded-lg px-3 py-2"
                            >
                              <div className="flex justify-between font-semibold text-[#2D2427]">
                                <span>{h.new_status}</span>
                                <span className="text-[10px] text-[#8a7a7a]">
                                  {formatDateTime(h.created_at)}
                                </span>
                              </div>
                              {h.note && (
                                <p className="text-[#8a7a7a] mt-0.5">
                                  {h.note}
                                </p>
                              )}
                            </li>
                          ))}
                        </ul>
                      </div>
                    </div>

                    {/* Assigned Agent & Customer Cancel / Delete Actions */}
                    <div className="pt-3 border-t border-[#E6B8C2]/40 space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-3 text-xs">
                        {agent ? (
                          <div className="flex flex-wrap items-center gap-4">
                            <span className="font-semibold text-[#2D2427]">
                              Agent: {agent.name}
                            </span>
                            <span className="flex items-center gap-1 text-[#8a7a7a]">
                              <Phone className="w-3.5 h-3.5 text-[#D87093]" />
                              {agent.phone}
                            </span>
                            <span className="flex items-center gap-1 text-[#8a7a7a]">
                              <Mail className="w-3.5 h-3.5 text-[#D87093]" />
                              {agent.email}
                            </span>
                          </div>
                        ) : (
                          <span />
                        )}

                        <div className="flex flex-wrap items-center gap-2">
                          {agent && (
                            <>
                              <a
                                href={`mailto:${agent.email}?subject=${encodeURIComponent(
                                  `Reservation ${res.reservation_number} — ${prop?.name || "AM Residences"}`
                                )}`}
                                className="px-3 py-1.5 rounded-full border border-[#E6B8C2] text-[#880E4F] font-semibold hover:bg-[#FFF0F5] inline-flex items-center gap-1"
                              >
                                <Mail className="w-3.5 h-3.5" />
                                Send Email
                              </a>
                              <button
                                type="button"
                                onClick={() => onContactAgent(prop)}
                                className="text-[#880E4F] font-semibold hover:underline mr-2"
                              >
                                Chat Agent
                              </button>
                            </>
                          )}
                          {!isTerminalNegative &&
                            res.status !== "Completed" && (
                              <button
                                type="button"
                                disabled={busy}
                                onClick={() => {
                                  setConfirmDeleteId(null);
                                  setCancellingId(
                                    cancellingId === res.reservation_id
                                      ? null
                                      : res.reservation_id
                                  );
                                }}
                                className="px-3 py-1.5 rounded-full border border-amber-300 text-amber-800 font-semibold hover:bg-amber-50 inline-flex items-center gap-1"
                              >
                                <XCircle className="w-3.5 h-3.5" />
                                Cancel Reservation
                              </button>
                            )}
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => {
                              setCancellingId(null);
                              setConfirmDeleteId(
                                confirmDeleteId === res.reservation_id
                                  ? null
                                  : res.reservation_id
                              );
                            }}
                            className="px-3 py-1.5 rounded-full border border-red-200 text-red-700 font-semibold hover:bg-red-50 inline-flex items-center gap-1"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            Delete
                          </button>
                        </div>
                      </div>

                      {cancellingId === res.reservation_id && (
                        <div className="rounded-xl bg-amber-50 border border-amber-200 p-4 text-xs space-y-2.5">
                          <p className="font-semibold text-amber-900">
                            Confirm Reservation Cancellation
                          </p>
                          <input
                            type="text"
                            value={cancelReason}
                            onChange={(e) => setCancelReason(e.target.value)}
                            placeholder="Optional reason for cancellation..."
                            className="input-field"
                          />
                          <div className="flex gap-2">
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => handleCancelReservation(res)}
                              className="px-4 py-1.5 rounded-full bg-amber-700 text-white font-semibold hover:bg-amber-800"
                            >
                              {busy ? "Cancelling..." : "Yes, Cancel Reservation"}
                            </button>
                            <button
                              type="button"
                              onClick={() => setCancellingId(null)}
                              className="px-4 py-1.5 rounded-full border border-amber-300 text-amber-900 font-semibold"
                            >
                              Keep Reservation
                            </button>
                          </div>
                        </div>
                      )}

                      {confirmDeleteId === res.reservation_id && (
                        <div className="rounded-xl bg-red-50 border border-red-200 p-4 text-xs space-y-2.5">
                          <p className="font-semibold text-red-900">
                            Permanently delete reservation{" "}
                            {res.reservation_number}? This action cannot be
                            undone.
                          </p>
                          <div className="flex gap-2">
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => handleDeleteReservation(res)}
                              className="px-4 py-1.5 rounded-full bg-red-600 text-white font-semibold hover:bg-red-700"
                            >
                              {busy ? "Deleting..." : "Yes, Delete Permanently"}
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(null)}
                              className="px-4 py-1.5 rounded-full border border-red-300 text-red-900 font-semibold"
                            >
                              Keep Record
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
