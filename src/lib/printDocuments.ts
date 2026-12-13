import { formatDate, formatDateTime, formatPHP, getPaymentStatusLabel } from "./format";
import type { AgentRecord, PropertyRecord, ReservationRecord } from "./supabase";

export interface ViewingRecord {
  viewing_id: string;
  property_id: number;
  agent_id: number | null;
  user_id: string | null;
  visitor_name: string;
  visitor_email: string;
  visitor_phone: string;
  preferred_date: string;
  preferred_time: string;
  notes: string;
  status: "Requested" | "Confirmed" | "Completed" | "Cancelled";
  created_at: string;
}

function openPrintWindow(title: string, bodyHtml: string) {
  const win = window.open("", "_blank", "width=820,height=900");
  if (!win) return;
  win.document.write(`<!doctype html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <title>${title}</title>
  <style>
    body { font-family: Georgia, 'Times New Roman', serif; color: #2D2427; margin: 40px; line-height: 1.5; }
    .header { border-bottom: 2px solid #880E4F; padding-bottom: 14px; margin-bottom: 24px; display: flex; justify-content: space-between; align-items: flex-end; }
    .brand { font-size: 24px; font-weight: bold; color: #2D2427; }
    .brand span { color: #D87093; }
    .doc-title { font-size: 13px; text-transform: uppercase; letter-spacing: 2px; color: #880E4F; font-family: Arial, sans-serif; font-weight: 700; }
    .box { background: #FFF0F5; border: 1px solid #E6B8C2; border-radius: 8px; padding: 16px; margin-bottom: 20px; }
    table { width: 100%; border-collapse: collapse; margin-bottom: 20px; font-family: Arial, sans-serif; font-size: 13px; }
    th, td { text-align: left; padding: 10px 12px; border-bottom: 1px solid #E6B8C2; }
    th { color: #880E4F; width: 38%; font-weight: 600; }
    .footer { margin-top: 32px; padding-top: 14px; border-top: 1px solid #E6B8C2; font-family: Arial, sans-serif; font-size: 11px; color: #666; }
    .badge { display: inline-block; padding: 3px 10px; border-radius: 999px; font-size: 11px; font-weight: 700; background: #FFF0F5; color: #880E4F; border: 1px solid #E6B8C2; font-family: Arial, sans-serif; }
    @media print { body { margin: 20px; } }
  </style>
</head>
<body>
  <div class="header">
    <div>
      <div class="brand">AM <span>Residences</span></div>
      <div style="font-family: Arial, sans-serif; font-size: 11px; color: #666;">AM Residences Property Holdings Corp. · Negros Occidental, Philippines</div>
    </div>
    <div class="doc-title">${title}</div>
  </div>
  ${bodyHtml}
  <div class="footer">
    Generated on ${new Date().toLocaleString("en-PH")} · Official AM Residences Transaction Record
  </div>
  <script>window.onload = function() { window.print(); };</script>
</body>
</html>`);
  win.document.close();
}

export function printViewingPass(
  viewing: ViewingRecord,
  property: PropertyRecord | undefined,
  agent: AgentRecord | undefined
) {
  openPrintWindow(
    "Property Viewing Pass",
    `
    <div class="box">
      <strong>Viewing Reference:</strong> VIEW-${viewing.viewing_id.slice(0, 8).toUpperCase()}
      &nbsp;&nbsp;<span class="badge">${viewing.status}</span>
    </div>
    <table>
      <tr><th>Property</th><td>${property?.name || `Property #${viewing.property_id}`}</td></tr>
      <tr><th>Location</th><td>${property?.location || "Negros Occidental"}</td></tr>
      <tr><th>Visitor Name</th><td>${viewing.visitor_name}</td></tr>
      <tr><th>Contact Details</th><td>${viewing.visitor_email} · ${viewing.visitor_phone}</td></tr>
      <tr><th>Scheduled Date &amp; Time</th><td>${formatDate(viewing.preferred_date)} at ${viewing.preferred_time}</td></tr>
      <tr><th>Assigned Specialist</th><td>${agent ? `${agent.name} (${agent.phone})` : "AM Residences Specialist"}</td></tr>
      <tr><th>Notes</th><td>${viewing.notes || "None"}</td></tr>
    </table>
    <p style="font-family: Arial, sans-serif; font-size: 12px;">
      <strong>Next Steps:</strong> Present this Viewing Pass upon arrival. After completing your site tour, you may proceed directly to online reservation from your My Reservations &amp; Viewings dashboard. No payment is required for property viewing.
    </p>
    `
  );
}

export function printReservationAcknowledgment(
  res: ReservationRecord,
  property: PropertyRecord | undefined,
  agent: AgentRecord | undefined
) {
  openPrintWindow(
    "Reservation Acknowledgment Summary",
    `
    <div class="box">
      <strong>Reservation Reference:</strong> ${res.reservation_number}
      &nbsp;&nbsp;<span class="badge">${res.status}</span>
      &nbsp;&nbsp;<span class="badge">Payment: ${getPaymentStatusLabel(res.payment_status)}</span>
    </div>
    <table>
      <tr><th>Property</th><td>${property?.name || `Property #${res.property_id}`}</td></tr>
      <tr><th>Primary Buyer</th><td>${res.client_name}</td></tr>
      <tr><th>Contact Details</th><td>${res.client_email} · ${res.client_mobile}</td></tr>
      <tr><th>Financing Arrangement</th><td>${res.financing_method}${res.financing_method !== "Cash Payment" ? ` (${res.initial_payment_pct}% DP, ${res.loan_term_years} yrs)` : ""}</td></tr>
      <tr><th>Total Contract Price</th><td>${formatPHP(res.property_price)}</td></tr>
      <tr><th>Reservation Fee</th><td><strong>${formatPHP(res.reservation_fee)}</strong> (${res.payment_method})</td></tr>
      <tr><th>Hold Expiration</th><td>${formatDateTime(res.expires_at)}</td></tr>
      <tr><th>Assigned Specialist</th><td>${agent ? `${agent.name} (${agent.phone})` : "AM Residences Specialist"}</td></tr>
    </table>
    <p style="font-family: Arial, sans-serif; font-size: 12px;">
      <strong>Important Notice:</strong> This document is a Reservation Acknowledgment Summary only and does not serve as an Official Payment Receipt. An Official Receipt is issued solely upon verification of your reservation fee by AM Residences Treasury.
    </p>
    `
  );
}

export function printOfficialReceipt(
  res: ReservationRecord,
  property: PropertyRecord | undefined,
  agent: AgentRecord | undefined
) {
  if (res.payment_status !== "approved" || !res.receipt_number) return;
  openPrintWindow(
    "Official Payment Receipt",
    `
    <div class="box">
      <strong>Official Receipt Number:</strong> ${res.receipt_number}
      &nbsp;&nbsp;<span class="badge">PAYMENT VERIFIED &amp; APPROVED</span>
    </div>
    <table>
      <tr><th>Reservation Reference</th><td>${res.reservation_number}</td></tr>
      <tr><th>Date Verified</th><td>${formatDateTime(res.reviewed_at || res.updated_at)}</td></tr>
      <tr><th>Received From (Buyer)</th><td>${res.client_name}</td></tr>
      <tr><th>Property Reserved</th><td>${property?.name || `Property #${res.property_id}`}</td></tr>
      <tr><th>Total Contract Price</th><td>${formatPHP(res.property_price)}</td></tr>
      <tr><th>Reservation Fee Paid</th><td><strong>${formatPHP(res.reservation_fee)}</strong></td></tr>
      <tr><th>Payment Method &amp; Ref</th><td>${res.payment_method}${res.payment_reference ? ` (Ref: ${res.payment_reference})` : ""}</td></tr>
      <tr><th>Assigned Specialist</th><td>${agent ? `${agent.name} (${agent.email})` : "AM Residences"}</td></tr>
    </table>
    <p style="font-family: Arial, sans-serif; font-size: 12px;">
      This Official Payment Receipt confirms that AM Residences Property Holdings Corp. has received and verified the reservation fee above, deductible from your down payment upon contract execution.
    </p>
    `
  );
}
