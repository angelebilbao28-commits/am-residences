import { useEffect, useState } from "react";
import {
  Shield,
  Search,
  CheckCircle2,
  XCircle,
  AlertCircle,
  FileText,
  ExternalLink,
  RefreshCw,
  Clock,
  Building2,
  Calendar,
  Printer,
} from "lucide-react";
import { printOfficialReceipt, type ViewingRecord } from "../lib/printDocuments";
import {
  supabase,
  type AgentRecord,
  type PropertyAvailabilityStatus,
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
  getPropertyStatusStyle,
  getReservationStatusStyle,
} from "../lib/format";

interface AdminDashboardProps {
  properties: PropertyRecord[];
  agents: AgentRecord[];
  onRefreshProperties: () => void;
}

export function AdminDashboard({
  properties,
  agents,
  onRefreshProperties,
}: AdminDashboardProps) {
  const [tab, setTab] = useState<"reservations" | "viewings" | "properties">(
    "reservations"
  );
  const [reservations, setReservations] = useState<ReservationRecord[]>([]);
  const [viewings, setViewings] = useState<ViewingRecord[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [payments, setPayments] = useState<ReservationPaymentRecord[]>([]);
  const [docs, setDocs] = useState<ReservationDocumentRecord[]>([]);
  const [history, setHistory] = useState<ReservationHistoryRecord[]>([]);

  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("All");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  // Action reason / note input
  const [actionReason, setActionReason] = useState("");
  const [assignAgentId, setAssignAgentId] = useState<number>(1);

  const loadReservations = async () => {
    setLoading(true);
    setError(null);
    try {
      const [{ data, error: err }, { data: viewData }] = await Promise.all([
        supabase
          .from("reservations")
          .select("*")
          .order("created_at", { ascending: false }),
        supabase
          .from("property_viewings")
          .select("*")
          .order("preferred_date", { ascending: true }),
      ]);
      if (err) throw err;
      setViewings((viewData || []) as ViewingRecord[]);
      const list = (data || []) as ReservationRecord[];
      setReservations(list);
      if (list.length > 0 && !selectedId) {
        setSelectedId(list[0].reservation_id);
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
    loadReservations();
  }, []);

  useEffect(() => {
    if (!selectedId) return;
    const res = reservations.find((r) => r.reservation_id === selectedId);
    if (res) setAssignAgentId(res.agent_id);

    const loadDetails = async () => {
      const [{ data: p }, { data: d }, { data: h }] = await Promise.all([
        supabase
          .from("reservation_payments")
          .select("*")
          .eq("reservation_id", selectedId)
          .order("submitted_at", { ascending: false }),
        supabase
          .from("reservation_documents")
          .select("*")
          .eq("reservation_id", selectedId)
          .order("created_at", { ascending: false }),
        supabase
          .from("reservation_status_history")
          .select("*")
          .eq("reservation_id", selectedId)
          .order("created_at", { ascending: true }),
      ]);
      setPayments((p || []) as ReservationPaymentRecord[]);
      setDocs((d || []) as ReservationDocumentRecord[]);
      setHistory((h || []) as ReservationHistoryRecord[]);
    };
    loadDetails();
  }, [selectedId, reservations]);

  const openSignedFile = async (bucket: string, path: string) => {
    const { data, error: signErr } = await supabase.storage
      .from(bucket)
      .createSignedUrl(path, 120);
    if (signErr || !data?.signedUrl) {
      setError("Failed to generate signed URL for document.");
      return;
    }
    window.open(data.signedUrl, "_blank", "noopener,noreferrer");
  };

  const runAdminAction = async (
    action: string,
    options?: {
      newStatus?: ReservationStatus;
      requireReason?: boolean;
      agentId?: number;
    }
  ) => {
    if (!selectedId) return;
    setError(null);
    setNotice(null);

    if (options?.requireReason && !actionReason.trim()) {
      setError("Please enter a reason or note in the Action Reason field.");
      return;
    }

    setBusy(true);
    try {
      const { error: rpcErr } = await supabase.rpc(
        "admin_process_reservation_action",
        {
          p_reservation_id: selectedId,
          p_action: action,
          p_reason: actionReason.trim(),
          p_new_status: options?.newStatus ?? null,
          p_agent_id: options?.agentId ?? null,
        }
      );
      if (rpcErr) throw rpcErr;
      setActionReason("");
      setNotice("Transaction completed and recorded in audit history.");
      await loadReservations();
      onRefreshProperties();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Action failed.");
    } finally {
      setBusy(false);
    }
  };

  const handleViewingStatusChange = async (
    viewingId: string,
    newStatus: ViewingRecord["status"]
  ) => {
    setError(null);
    setNotice(null);
    const { error: vErr } = await supabase
      .from("property_viewings")
      .update({ status: newStatus })
      .eq("viewing_id", viewingId);
    if (vErr) {
      setError(vErr.message);
      return;
    }
    setNotice(`Viewing status updated to ${newStatus}.`);
    await loadReservations();
  };

  const handlePropertyStatusChange = async (
    propertyId: number,
    newStatus: PropertyAvailabilityStatus
  ) => {
    setError(null);
    setNotice(null);
    const { error: upErr } = await supabase
      .from("properties")
      .update({ status: newStatus })
      .eq("property_id", propertyId);
    if (upErr) {
      setError(upErr.message);
      return;
    }
    setNotice(`Property #${propertyId} availability updated to ${newStatus}.`);
    onRefreshProperties();
  };

  const filteredReservations = reservations.filter((r) => {
    const matchesStatus = statusFilter === "All" || r.status === statusFilter;
    const q = searchTerm.toLowerCase();
    const matchesQuery =
      !q ||
      r.reservation_number.toLowerCase().includes(q) ||
      r.client_name.toLowerCase().includes(q) ||
      r.client_email.toLowerCase().includes(q);
    return matchesStatus && matchesQuery;
  });

  const selected = reservations.find((r) => r.reservation_id === selectedId);
  const selectedProp = selected
    ? properties.find((p) => p.property_id === selected.property_id)
    : null;

  return (
    <div className="min-h-screen bg-[#FFF0F5] py-8 px-4 sm:px-6">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#D87093] flex items-center gap-1.5">
              <Shield className="w-3.5 h-3.5" />
              Authorized Staff Management Console
            </p>
            <h1 className="font-display text-3xl font-semibold text-[#2D2427]">
              Reservation & Inventory Administration
            </h1>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setTab("reservations")}
              className={`px-4 py-2 rounded-full text-xs font-semibold border transition-colors ${
                tab === "reservations"
                  ? "bg-[#D87093] text-white border-[#D87093]"
                  : "bg-white text-[#880E4F] border-[#E6B8C2]"
              }`}
            >
              Reservations ({reservations.length})
            </button>
            <button
              type="button"
              onClick={() => setTab("viewings")}
              className={`px-4 py-2 rounded-full text-xs font-semibold border transition-colors ${
                tab === "viewings"
                  ? "bg-[#D87093] text-white border-[#D87093]"
                  : "bg-white text-[#880E4F] border-[#E6B8C2]"
              }`}
            >
              Viewings ({viewings.length})
            </button>
            <button
              type="button"
              onClick={() => setTab("properties")}
              className={`px-4 py-2 rounded-full text-xs font-semibold border transition-colors ${
                tab === "properties"
                  ? "bg-[#D87093] text-white border-[#D87093]"
                  : "bg-white text-[#880E4F] border-[#E6B8C2]"
              }`}
            >
              Property Inventory ({properties.length})
            </button>
            <button
              type="button"
              onClick={() => {
                loadReservations();
                onRefreshProperties();
              }}
              className="p-2 rounded-full bg-white border border-[#E6B8C2] text-[#880E4F] hover:bg-[#FFF0F5]"
              aria-label="Refresh admin data"
            >
              <RefreshCw className="w-4 h-4" />
            </button>
          </div>
        </div>

        {error && (
          <div className="flex items-start gap-2.5 rounded-xl bg-red-50 border border-red-200 p-4 text-xs text-red-800">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        {notice && (
          <div className="flex items-start gap-2.5 rounded-xl bg-emerald-50 border border-emerald-200 p-4 text-xs text-emerald-800">
            <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{notice}</span>
          </div>
        )}

        {tab === "reservations" ? (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Left List */}
            <div className="lg:col-span-5 bg-white rounded-2xl border border-[#E6B8C2] p-4 shadow-sm space-y-4">
              <div className="space-y-2.5">
                <div className="relative">
                  <Search className="w-4 h-4 text-[#8a7a7a] absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    placeholder="Search reference, buyer name, email..."
                    className="input-field pl-9"
                  />
                </div>
                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  className="input-field"
                >
                  <option value="All">All Statuses</option>
                  <option value="Pending Payment">Pending Payment</option>
                  <option value="Pending Verification">
                    Pending Verification
                  </option>
                  <option value="Additional Requirements Needed">
                    Additional Requirements Needed
                  </option>
                  <option value="Confirmed">Confirmed</option>
                  <option value="Processing">Processing</option>
                  <option value="Ready for Turnover">Ready for Turnover</option>
                  <option value="Completed">Completed</option>
                  <option value="Cancelled">Cancelled</option>
                  <option value="Expired">Expired</option>
                </select>
              </div>

              {loading ? (
                <p className="text-xs text-[#8a7a7a] py-8 text-center">
                  Loading reservations...
                </p>
              ) : filteredReservations.length === 0 ? (
                <p className="text-xs text-[#8a7a7a] py-8 text-center">
                  No matching reservations found.
                </p>
              ) : (
                <div className="space-y-2.5 max-h-[70vh] overflow-y-auto pr-1">
                  {filteredReservations.map((r) => {
                    const active = r.reservation_id === selectedId;
                    return (
                      <button
                        key={r.reservation_id}
                        type="button"
                        onClick={() => setSelectedId(r.reservation_id)}
                        className={`w-full text-left p-3.5 rounded-xl border transition-all ${
                          active
                            ? "border-[#D87093] bg-[#FFF0F5] shadow-sm"
                            : "border-[#E6B8C2]/50 bg-white hover:bg-[#FFF0F5]/40"
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-bold text-[#880E4F]">
                            {r.reservation_number}
                          </span>
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${getReservationStatusStyle(
                              r.status
                            )}`}
                          >
                            {r.status}
                          </span>
                        </div>
                        <p className="text-sm font-semibold text-[#2D2427] mt-1">
                          {r.client_name}
                        </p>
                        <div className="flex items-center justify-between text-[11px] text-[#8a7a7a] mt-1">
                          <span>{formatPHP(r.reservation_fee)}</span>
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-medium ${getPaymentStatusStyle(
                              r.payment_status
                            )}`}
                          >
                            {getPaymentStatusLabel(r.payment_status)}
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Right Detail Panel */}
            <div className="lg:col-span-7 bg-white rounded-2xl border border-[#E6B8C2] p-6 shadow-sm">
              {!selected ? (
                <p className="text-sm text-[#8a7a7a] py-12 text-center">
                  Select a reservation from the list to inspect and manage.
                </p>
              ) : (
                <div className="space-y-6">
                  <div className="flex flex-wrap items-start justify-between gap-3 pb-4 border-b border-[#E6B8C2]/50">
                    <div>
                      <p className="text-xs font-bold text-[#880E4F]">
                        {selected.reservation_number}
                      </p>
                      <h2 className="font-display text-2xl font-semibold text-[#2D2427]">
                        {selectedProp?.name || `Property #${selected.property_id}`}
                      </h2>
                      <p className="text-xs text-[#8a7a7a] flex items-center gap-1 mt-1">
                        <Clock className="w-3.5 h-3.5 text-[#D87093]" />
                        Hold expires: {formatDateTime(selected.expires_at)}
                      </p>
                    </div>
                    <div className="text-right space-y-1">
                      <span
                        className={`inline-block px-3 py-1 rounded-full text-xs font-semibold ${getReservationStatusStyle(
                          selected.status
                        )}`}
                      >
                        {selected.status}
                      </span>
                      {selected.receipt_number && (
                        <div className="flex items-center justify-end gap-2">
                          <p className="text-xs font-semibold text-emerald-700">
                            Official Receipt: {selected.receipt_number}
                          </p>
                          <button
                            type="button"
                            onClick={() =>
                              printOfficialReceipt(
                                selected,
                                selectedProp || undefined,
                                agents.find(
                                  (a) => a.agent_id === selected.agent_id
                                )
                              )
                            }
                            className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#880E4F] underline"
                          >
                            <Printer className="w-3 h-3" />
                            Print
                          </button>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Buyer Info */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs bg-[#FFF0F5]/50 rounded-xl p-4 border border-[#E6B8C2]/60">
                    <div>
                      <span className="text-[#8a7a7a] block">Buyer</span>
                      <span className="font-semibold text-[#2D2427]">
                        {selected.client_name}
                      </span>
                      <p className="text-[#8a7a7a]">
                        {selected.client_email} | {selected.client_mobile}
                      </p>
                    </div>
                    <div>
                      <span className="text-[#8a7a7a] block">
                        Contract Price / Fee
                      </span>
                      <span className="font-semibold text-[#2D2427]">
                        {formatPHP(selected.property_price)}
                      </span>
                      <p className="text-[#880E4F] font-semibold">
                        Fee: {formatPHP(selected.reservation_fee)} (
                        {selected.payment_method})
                      </p>
                    </div>
                  </div>

                  {/* Payments */}
                  <div className="space-y-2 text-xs">
                    <p className="font-semibold uppercase tracking-wider text-[#880E4F]">
                      Payment Submissions ({payments.length})
                    </p>
                    {payments.length === 0 ? (
                      <p className="text-[#8a7a7a]">
                        No payment proof submitted yet.
                      </p>
                    ) : (
                      payments.map((p) => (
                        <div
                          key={p.payment_id}
                          className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#E6B8C2]/60 p-3 bg-[#F9F6F0]"
                        >
                          <div>
                            <p className="font-semibold text-[#2D2427]">
                              {p.payment_method} — {formatPHP(p.amount)}
                            </p>
                            <p className="text-[#8a7a7a]">
                              Ref: {p.payment_reference || "N/A"} | Submitted:{" "}
                              {formatDateTime(p.submitted_at)}
                            </p>
                          </div>
                          <div className="flex items-center gap-2">
                            <span
                              className={`px-2.5 py-0.5 rounded-full font-semibold ${getPaymentStatusStyle(
                                p.status
                              )}`}
                            >
                              {getPaymentStatusLabel(p.status)}
                            </span>
                            {p.proof_path && (
                              <button
                                type="button"
                                onClick={() =>
                                  openSignedFile("payment-proofs", p.proof_path!)
                                }
                                className="inline-flex items-center gap-1 text-[#880E4F] font-semibold hover:underline"
                              >
                                <ExternalLink className="w-3.5 h-3.5" />
                                View Proof
                              </button>
                            )}
                          </div>
                        </div>
                      ))
                    )}
                  </div>

                  {/* Documents */}
                  <div className="space-y-2 text-xs">
                    <p className="font-semibold uppercase tracking-wider text-[#880E4F]">
                      Buyer Documents ({docs.length})
                    </p>
                    {docs.length === 0 ? (
                      <p className="text-[#8a7a7a]">No documents uploaded.</p>
                    ) : (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {docs.map((d) => (
                          <div
                            key={d.document_id}
                            className="flex items-center justify-between rounded-lg border border-[#E6B8C2]/60 px-3 py-2"
                          >
                            <span className="flex items-center gap-1.5 truncate">
                              <FileText className="w-3.5 h-3.5 text-[#D87093] shrink-0" />
                              <span className="truncate">{d.file_name}</span>
                            </span>
                            <button
                              type="button"
                              onClick={() =>
                                openSignedFile(
                                  "reservation-documents",
                                  d.file_path
                                )
                              }
                              className="text-[#880E4F] font-semibold hover:underline shrink-0 ml-2"
                            >
                              Open
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Staff Actions */}
                  <div className="pt-4 border-t border-[#E6B8C2]/50 space-y-4">
                    <div>
                      <label className="block text-xs font-semibold text-[#2D2427] mb-1">
                        Action Reason / Audit Note (Required for Rejections,
                        Cancellations, & Requirements)
                      </label>
                      <input
                        type="text"
                        value={actionReason}
                        onChange={(e) => setActionReason(e.target.value)}
                        placeholder="Enter verification note, rejection reason, or missing requirement..."
                        className="input-field"
                      />
                    </div>

                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => runAdminAction("approve_payment")}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-700 disabled:opacity-50"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        Approve Payment & Issue Receipt
                      </button>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() =>
                          runAdminAction("reject_payment", {
                            requireReason: true,
                          })
                        }
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-red-600 text-white text-xs font-semibold hover:bg-red-700 disabled:opacity-50"
                      >
                        <XCircle className="w-3.5 h-3.5" />
                        Reject Payment
                      </button>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() =>
                          runAdminAction("request_requirements", {
                            requireReason: true,
                          })
                        }
                        className="px-4 py-2 rounded-full bg-amber-600 text-white text-xs font-semibold hover:bg-amber-700 disabled:opacity-50"
                      >
                        Request Requirements
                      </button>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      {(
                        [
                          "Confirmed",
                          "Processing",
                          "Ready for Turnover",
                          "Completed",
                        ] as ReservationStatus[]
                      ).map((st) => (
                        <button
                          key={st}
                          type="button"
                          disabled={busy}
                          onClick={() =>
                            runAdminAction("update_status", { newStatus: st })
                          }
                          className="px-3 py-1.5 rounded-full border border-[#E6B8C2] text-xs font-semibold text-[#880E4F] hover:bg-[#FFF0F5]"
                        >
                          Mark {st}
                        </button>
                      ))}
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() =>
                          runAdminAction("update_status", {
                            newStatus: "Cancelled",
                            requireReason: true,
                          })
                        }
                        className="px-3 py-1.5 rounded-full border border-red-300 text-xs font-semibold text-red-700 hover:bg-red-50"
                      >
                        Cancel & Release Property
                      </button>
                    </div>

                    {/* Reassign Agent */}
                    <div className="flex flex-wrap items-center gap-2 pt-2">
                      <select
                        value={assignAgentId}
                        onChange={(e) =>
                          setAssignAgentId(Number(e.target.value))
                        }
                        className="input-field max-w-xs"
                      >
                        {agents.map((a) => (
                          <option key={a.agent_id} value={a.agent_id}>
                            {a.name} — {a.title}
                          </option>
                        ))}
                      </select>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() =>
                          runAdminAction("assign_agent", {
                            agentId: assignAgentId,
                          })
                        }
                        className="btn-outline py-2 px-4 text-xs"
                      >
                        Assign Agent
                      </button>
                    </div>
                  </div>

                  {/* Audit Trail */}
                  <div className="pt-4 border-t border-[#E6B8C2]/50 text-xs">
                    <p className="font-semibold uppercase tracking-wider text-[#880E4F] mb-2">
                      Status Audit Trail
                    </p>
                    <div className="space-y-1.5 max-h-44 overflow-y-auto">
                      {history.map((h) => (
                        <div
                          key={h.history_id}
                          className="rounded-lg bg-[#FFF0F5]/50 px-3 py-2 flex flex-wrap justify-between gap-2"
                        >
                          <div>
                            <span className="font-semibold text-[#2D2427]">
                              {h.old_status
                                ? `${h.old_status} -> ${h.new_status}`
                                : h.new_status}
                            </span>
                            {h.note && (
                              <p className="text-[#8a7a7a]">{h.note}</p>
                            )}
                          </div>
                          <div className="text-right text-[10px] text-[#8a7a7a]">
                            <p>{h.changed_by_name || "System"}</p>
                            <p>{formatDateTime(h.created_at)}</p>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        ) : tab === "viewings" ? (
          /* Property Viewings Management Tab */
          <div className="bg-white rounded-2xl border border-[#E6B8C2] p-6 shadow-sm">
            <div className="flex items-center gap-2 mb-4">
              <Calendar className="w-5 h-5 text-[#D87093]" />
              <h2 className="font-display text-2xl font-semibold text-[#2D2427]">
                Property Viewing Requests
              </h2>
            </div>
            {viewings.length === 0 ? (
              <p className="text-xs text-[#8a7a7a] py-8 text-center">
                No property viewing requests yet.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-[#E6B8C2]/60 text-[#880E4F] uppercase tracking-wider">
                      <th className="py-3 px-3">Visitor</th>
                      <th className="py-3 px-3">Property</th>
                      <th className="py-3 px-3">Schedule</th>
                      <th className="py-3 px-3">Status</th>
                      <th className="py-3 px-3">Update Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E6B8C2]/30">
                    {viewings.map((v) => {
                      const prop = properties.find(
                        (p) => p.property_id === v.property_id
                      );
                      return (
                        <tr key={v.viewing_id}>
                          <td className="py-3 px-3">
                            <p className="font-semibold text-[#2D2427]">
                              {v.visitor_name}
                            </p>
                            <p className="text-[#8a7a7a]">
                              {v.visitor_email} · {v.visitor_phone}
                            </p>
                          </td>
                          <td className="py-3 px-3 font-medium">
                            {prop?.name || `Property #${v.property_id}`}
                          </td>
                          <td className="py-3 px-3">
                            {v.preferred_date} at {v.preferred_time}
                          </td>
                          <td className="py-3 px-3 font-semibold">
                            {v.status}
                          </td>
                          <td className="py-3 px-3">
                            <select
                              value={v.status}
                              onChange={(e) =>
                                handleViewingStatusChange(
                                  v.viewing_id,
                                  e.target.value as ViewingRecord["status"]
                                )
                              }
                              className="input-field max-w-[160px] py-1.5 text-xs"
                            >
                              <option value="Requested">Requested</option>
                              <option value="Confirmed">Confirmed</option>
                              <option value="Completed">Completed</option>
                              <option value="Cancelled">Cancelled</option>
                            </select>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        ) : (
          /* Property Availability Management Tab */
          <div className="bg-white rounded-2xl border border-[#E6B8C2] p-6 shadow-sm">
            <div className="flex items-center gap-2 mb-4">
              <Building2 className="w-5 h-5 text-[#D87093]" />
              <h2 className="font-display text-2xl font-semibold text-[#2D2427]">
                Property Availability Management
              </h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-[#E6B8C2]/60 text-[#880E4F] uppercase tracking-wider">
                    <th className="py-3 px-3">Property</th>
                    <th className="py-3 px-3">Type</th>
                    <th className="py-3 px-3">Contract Price</th>
                    <th className="py-3 px-3">Current Status</th>
                    <th className="py-3 px-3">Update Availability</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E6B8C2]/30">
                  {properties.map((p) => (
                    <tr key={p.property_id}>
                      <td className="py-3 px-3 font-semibold text-[#2D2427]">
                        {p.name}
                      </td>
                      <td className="py-3 px-3 text-[#8a7a7a]">{p.type}</td>
                      <td className="py-3 px-3 font-medium">
                        {formatPHP(p.price)}
                      </td>
                      <td className="py-3 px-3">
                        <span
                          className={`px-2.5 py-0.5 rounded-full font-semibold ${getPropertyStatusStyle(
                            p.status
                          )}`}
                        >
                          {p.status}
                        </span>
                      </td>
                      <td className="py-3 px-3">
                        <select
                          value={p.status}
                          onChange={(e) =>
                            handlePropertyStatusChange(
                              p.property_id,
                              e.target.value as PropertyAvailabilityStatus
                            )
                          }
                          className="input-field max-w-[200px] py-1.5 text-xs"
                        >
                          <option value="Available">Available</option>
                          <option value="Low Availability / Pre-Selling">
                            Low Availability / Pre-Selling
                          </option>
                          <option value="On Hold">On Hold</option>
                          <option value="Reserved">Reserved</option>
                          <option value="Sold">Sold</option>
                          <option value="Unavailable">Unavailable</option>
                        </select>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
