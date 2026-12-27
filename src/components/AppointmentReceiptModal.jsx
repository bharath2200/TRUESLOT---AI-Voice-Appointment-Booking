import React, { useState, useMemo } from 'react';
import {
  X,
  Download,
  Printer,
  Copy,
  Check,
  Clock,
  ShieldCheck,
  Building2,
  Stethoscope,
  Calendar,
  User,
  Receipt,
  MapPin,
} from 'lucide-react';
import trueslotLogo from '../assets/TRUESLOT.png';

/**
 * Compute readable calendar date from slotDate ('Today', 'Tomorrow', 'Day After') and createdAt
 */
export function getReadableSlotDate(apt) {
  if (!apt) return '';
  if (apt.calendarDate) return `${apt.slotDate} (${apt.calendarDate})`;

  const base = apt.createdAt ? new Date(apt.createdAt) : new Date();
  if (Number.isNaN(base.getTime())) return apt.slotDate || '';

  const target = new Date(base);
  if (apt.slotDate === 'Tomorrow') target.setDate(target.getDate() + 1);
  else if (apt.slotDate === 'Day After') target.setDate(target.getDate() + 2);

  const formatted = target.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
  return apt.slotDate ? `${apt.slotDate} (${formatted})` : formatted;
}

/**
 * Generate a deterministic 9x9 verification matrix from booking reference
 */
function buildVerificationMatrix(seedStr = 'TRUESLOT') {
  const size = 9;
  const grid = [];
  let hash = 2166136261;
  for (let i = 0; i < seedStr.length; i += 1) {
    hash ^= seedStr.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }

  for (let r = 0; r < size; r += 1) {
    const row = [];
    for (let c = 0; c < size; c += 1) {
      // Corner finder anchors
      const inTopLeft = r < 3 && c < 3;
      const inTopRight = r < 3 && c >= size - 3;
      const inBottomLeft = r >= size - 3 && c < 3;
      if (inTopLeft || inTopRight || inBottomLeft) {
        const lr = r < 3 ? r : r - (size - 3);
        const lc = c < 3 ? c : c - (size - 3);
        row.push(lr === 0 || lr === 2 || lc === 0 || lc === 2 || (lr === 1 && lc === 1));
      } else {
        hash ^= (r * 31 + c * 17) & 0xff;
        hash = Math.imul(hash, 16777619);
        row.push((hash >>> 0) % 2 === 0);
      }
    }
    grid.push(row);
  }
  return grid;
}

/**
 * Draw rounded rectangle on HTML5 Canvas
 */
function drawRoundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

/**
 * Truncate text neatly to fit maxWidth on Canvas
 */
function fitText(ctx, text, maxWidth) {
  const str = String(text || '');
  if (ctx.measureText(str).width <= maxWidth) return str;
  let clipped = str;
  while (clipped.length > 0 && ctx.measureText(`${clipped}...`).width > maxWidth) {
    clipped = clipped.slice(0, -1);
  }
  return `${clipped}...`;
}

/**
 * Render and download a crisp PNG Hospital Pass & Short Receipt Card via Canvas
 */
function downloadPassAsPng(apt, displayDate, matrix) {
  const width = 840;
  const height = 1080;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  // Outer soft background
  ctx.fillStyle = '#f1f5f9';
  ctx.fillRect(0, 0, width, height);

  // Main Card Container
  drawRoundRect(ctx, 32, 32, width - 64, height - 64, 32);
  ctx.fillStyle = '#ffffff';
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = '#cbd5e1';
  ctx.stroke();

  // Header Gradient Banner
  ctx.save();
  drawRoundRect(ctx, 32, 32, width - 64, 154, 32);
  ctx.clip();
  const grad = ctx.createLinearGradient(32, 32, width - 32, 186);
  grad.addColorStop(0, '#059669');
  grad.addColorStop(1, '#0d9488');
  ctx.fillStyle = grad;
  ctx.fillRect(32, 32, width - 64, 154);
  ctx.restore();

  // Header Text
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 30px sans-serif';
  ctx.fillText('TRUESLOT', 72, 92);

  ctx.fillStyle = '#d1fae5';
  ctx.font = '600 16px sans-serif';
  ctx.fillText('HOSPITAL OPD PASS & SHORT RECEIPT', 72, 122);

  ctx.fillStyle = '#ecfdf5';
  ctx.font = '500 14px sans-serif';
  ctx.fillText('Present this saved pass at the Hospital Reception Counter', 72, 152);

  // Status Pill in Header
  const statusLabel =
    apt.status === 'confirmed'
      ? 'CONFIRMED'
      : apt.status === 'completed'
      ? 'COMPLETED'
      : apt.status === 'pending_ai_confirmation'
      ? 'HOLD PENDING'
      : String(apt.status || 'BOOKED').toUpperCase();
  ctx.font = 'bold 15px sans-serif';
  const pillW = Math.max(136, ctx.measureText(statusLabel).width + 36);
  drawRoundRect(ctx, width - 72 - pillW, 66, pillW, 40, 20);
  ctx.fillStyle = '#ffffff';
  ctx.fill();
  ctx.fillStyle = apt.status === 'confirmed' || apt.status === 'completed' ? '#047857' : '#b45309';
  ctx.textAlign = 'center';
  ctx.fillText(statusLabel, width - 72 - pillW / 2, 91);
  ctx.textAlign = 'left';

  // Booking Reference + QR Box
  drawRoundRect(ctx, 64, 214, width - 128, 156, 20);
  ctx.fillStyle = '#f8fafc';
  ctx.fill();
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = '#e2e8f0';
  ctx.stroke();

  ctx.fillStyle = '#64748b';
  ctx.font = 'bold 13px sans-serif';
  ctx.fillText('BOOKING REFERENCE / TOKEN', 92, 248);

  ctx.fillStyle = '#0f172a';
  ctx.font = 'bold 34px monospace';
  ctx.fillText(apt.bookingReference || apt.appointmentId, 92, 294);

  ctx.fillStyle = '#047857';
  ctx.font = '600 15px sans-serif';
  const checkInCode = `Check-in Code: ${(apt.bookingReference || '').split('-').pop() || 'PASS'}`;
  ctx.fillText(checkInCode, 92, 326);

  ctx.fillStyle = '#64748b';
  ctx.font = '500 13px sans-serif';
  ctx.fillText(`Booked: ${(apt.createdAt || '').slice(0, 10) || 'Today'}`, 92, 350);

  // Verification Matrix on right
  const qrSize = 108;
  const qrX = width - 92 - qrSize;
  const qrY = 238;
  drawRoundRect(ctx, qrX - 8, qrY - 8, qrSize + 16, qrSize + 16, 12);
  ctx.fillStyle = '#ffffff';
  ctx.fill();
  ctx.strokeStyle = '#cbd5e1';
  ctx.stroke();

  const cell = qrSize / matrix.length;
  ctx.fillStyle = '#0f172a';
  matrix.forEach((row, r) => {
    row.forEach((on, c) => {
      if (on) {
        ctx.fillRect(qrX + c * cell, qrY + r * cell, Math.ceil(cell), Math.ceil(cell));
      }
    });
  });

  // Hospital & Doctor Details Box
  drawRoundRect(ctx, 64, 392, width - 128, 178, 20);
  ctx.fillStyle = '#ecfdf5';
  ctx.fill();
  ctx.strokeStyle = '#a7f3d0';
  ctx.stroke();

  ctx.fillStyle = '#047857';
  ctx.font = 'bold 13px sans-serif';
  ctx.fillText('HOSPITAL & DOCTOR DETAILS', 92, 424);

  ctx.fillStyle = '#0f172a';
  ctx.font = 'bold 24px sans-serif';
  ctx.fillText(fitText(ctx, apt.hospitalName || apt.clinicName || 'Partner Hospital', width - 200), 92, 460);

  if (apt.hospitalAddress) {
    ctx.fillStyle = '#475569';
    ctx.font = '500 15px sans-serif';
    ctx.fillText(fitText(ctx, apt.hospitalAddress, width - 200), 92, 486);
  }

  ctx.fillStyle = '#065f46';
  ctx.font = 'bold 20px sans-serif';
  ctx.fillText(
    fitText(
      ctx,
      `${apt.doctorName || 'Doctor'}  •  ${apt.doctorSpeciality || 'Consultation'}${apt.doctorRoomNo ? `  •  ${apt.doctorRoomNo}` : ''}`,
      width - 200
    ),
    92,
    526
  );

  // Date & Time Highlight Row
  const halfW = (width - 144) / 2;
  drawRoundRect(ctx, 64, 592, halfW, 96, 18);
  ctx.fillStyle = '#f8fafc';
  ctx.fill();
  ctx.strokeStyle = '#e2e8f0';
  ctx.stroke();
  ctx.fillStyle = '#64748b';
  ctx.font = 'bold 12px sans-serif';
  ctx.fillText('APPOINTMENT DATE', 88, 622);
  ctx.fillStyle = '#0f172a';
  ctx.font = 'bold 20px sans-serif';
  ctx.fillText(fitText(ctx, displayDate, halfW - 44), 88, 658);

  drawRoundRect(ctx, 80 + halfW, 592, halfW, 96, 18);
  ctx.fillStyle = '#f8fafc';
  ctx.fill();
  ctx.strokeStyle = '#e2e8f0';
  ctx.stroke();
  ctx.fillStyle = '#64748b';
  ctx.font = 'bold 12px sans-serif';
  ctx.fillText('10-MIN SLOT TIME', 104 + halfW, 622);
  ctx.fillStyle = '#047857';
  ctx.font = 'bold 24px monospace';
  ctx.fillText(apt.slotTime || '--', 104 + halfW, 660);

  // Patient Details Box
  drawRoundRect(ctx, 64, 710, width - 128, 112, 18);
  ctx.fillStyle = '#ffffff';
  ctx.fill();
  ctx.strokeStyle = '#e2e8f0';
  ctx.stroke();

  ctx.fillStyle = '#64748b';
  ctx.font = 'bold 12px sans-serif';
  ctx.fillText('PATIENT INFORMATION', 92, 740);

  ctx.fillStyle = '#0f172a';
  ctx.font = 'bold 20px sans-serif';
  ctx.fillText(
    fitText(
      ctx,
      `${apt.patientName || 'Patient'} (${apt.patientAge || '-'} yrs, ${apt.patientGender || '-'})`,
      width - 200
    ),
    92,
    774
  );

  ctx.fillStyle = '#475569';
  ctx.font = '500 15px monospace';
  ctx.fillText(`Mobile: ${apt.patientPhone || '-'}`, 92, 802);

  // Short Invoice / Payment Summary
  drawRoundRect(ctx, 64, 842, width - 128, 144, 18);
  ctx.fillStyle = '#f8fafc';
  ctx.fill();
  ctx.strokeStyle = '#cbd5e1';
  ctx.stroke();

  ctx.fillStyle = '#64748b';
  ctx.font = 'bold 12px sans-serif';
  ctx.fillText('SHORT INVOICE / PAYMENT SUMMARY', 92, 872);

  ctx.fillStyle = '#334155';
  ctx.font = '500 16px sans-serif';
  ctx.fillText('Consultation Fee', 92, 904);
  ctx.textAlign = 'right';
  ctx.fillText(`Rs. ${apt.feeAmount || 0}`, width - 92, 904);

  ctx.textAlign = 'left';
  ctx.fillText('TRUESLOT Platform Fee', 92, 930);
  ctx.textAlign = 'right';
  ctx.fillText('Rs. 0', width - 92, 930);

  ctx.beginPath();
  ctx.moveTo(92, 944);
  ctx.lineTo(width - 92, 944);
  ctx.strokeStyle = '#cbd5e1';
  ctx.stroke();

  ctx.textAlign = 'left';
  ctx.fillStyle = '#0f172a';
  ctx.font = 'bold 18px sans-serif';
  const payLabel =
    apt.paymentMode === 'online' ? 'Total Paid (Online)' : 'Pay at Hospital Counter';
  ctx.fillText(payLabel, 92, 972);
  ctx.textAlign = 'right';
  ctx.fillStyle = '#047857';
  ctx.fillText(`Rs. ${apt.feeAmount || 0}`, width - 92, 972);
  ctx.textAlign = 'left';

  // Bottom Note
  ctx.fillStyle = '#64748b';
  ctx.font = '500 13px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(
    'Arrive 10 minutes early. Show this pass card at the hospital reception desk.',
    width / 2,
    1020
  );

  const link = document.createElement('a');
  link.download = `TRUESLOT-Pass-${apt.bookingReference || apt.appointmentId}.png`;
  link.href = canvas.toDataURL('image/png');
  link.click();
}

export default function AppointmentReceiptModal({ appointment, onClose }) {
  const [copied, setCopied] = useState(false);

  const displayDate = useMemo(() => getReadableSlotDate(appointment), [appointment]);
  const matrix = useMemo(
    () => buildVerificationMatrix(`${appointment?.bookingReference || ''}_${appointment?.appointmentId || ''}`),
    [appointment?.bookingReference, appointment?.appointmentId]
  );

  if (!appointment) return null;

  const hospitalName = appointment.hospitalName || appointment.clinicName || 'Partner Hospital';
  const isConfirmed = appointment.status === 'confirmed';
  const isCompleted = appointment.status === 'completed';
  const isPending = appointment.status === 'pending_ai_confirmation';
  const checkInToken = (appointment.bookingReference || '').split('-').pop() || '0000';

  const handleCopySummary = async () => {
    const lines = [
      'TRUESLOT OPD HOSPITAL PASS & RECEIPT',
      `Booking Ref: ${appointment.bookingReference}`,
      `Status: ${String(appointment.status || '').toUpperCase()}`,
      `Hospital: ${hospitalName}`,
      appointment.hospitalAddress ? `Address: ${appointment.hospitalAddress}` : null,
      `Doctor: ${appointment.doctorName} (${appointment.doctorSpeciality})`,
      appointment.doctorRoomNo ? `OPD Room: ${appointment.doctorRoomNo}` : null,
      `Date & Time: ${displayDate} at ${appointment.slotTime}`,
      `Patient: ${appointment.patientName} (${appointment.patientPhone})`,
      `Fee: ₹${appointment.feeAmount} (${appointment.paymentMode === 'online' ? 'Paid Online' : 'Pay at Hospital Counter'})`,
    ].filter(Boolean);

    try {
      await navigator.clipboard.writeText(lines.join('\n'));
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard blocked
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-slate-900/65 backdrop-blur-md overflow-y-auto print:bg-white print:p-0">
      <div className="relative w-full max-w-lg my-auto rounded-3xl overflow-hidden bg-white border border-slate-200 shadow-2xl text-slate-900 font-sans animate-fadeIn print:shadow-none print:border-slate-300 print-receipt-root">
        {/* Top Modal Controls (hidden on print) */}
        <div className="px-5 py-3 bg-slate-50 border-b border-slate-200 flex items-center justify-between print:hidden">
          <div className="flex items-center gap-2 text-xs font-bold text-slate-800">
            <Receipt className="w-4 h-4 text-emerald-600" />
            <span>Hospital Pass &amp; Short Receipt</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-500 hover:text-slate-800 transition"
            title="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Printable / Shareable Hospital Pass Card */}
        <div className="bg-white">
          {/* Emerald Header Band */}
          <div className="px-6 py-5 bg-gradient-to-r from-emerald-600 to-teal-600 text-white flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <img
                src={trueslotLogo}
                alt="TRUESLOT"
                className="w-11 h-11 rounded-xl object-contain bg-white p-1 shadow-xs shrink-0"
              />
              <div className="min-w-0">
                <span className="text-[10px] font-bold uppercase tracking-widest text-emerald-100 block">
                  OPD Appointment Pass &amp; Receipt
                </span>
                <h3 className="text-lg font-bold text-white tracking-tight truncate">
                  TRUESLOT Verified
                </h3>
              </div>
            </div>

            <span
              className={`px-3 py-1 rounded-full text-[11px] font-extrabold uppercase tracking-wider shrink-0 shadow-xs ${
                isConfirmed || isCompleted
                  ? 'bg-white text-emerald-700'
                  : isPending
                  ? 'bg-amber-100 text-amber-800'
                  : 'bg-slate-100 text-slate-700'
              }`}
            >
              {isConfirmed ? 'Confirmed' : isCompleted ? 'Completed' : isPending ? 'Hold Pending' : appointment.status}
            </span>
          </div>

          <div className="p-5 sm:p-6 space-y-4">
            {/* Reference & Verification QR Row */}
            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 flex items-center justify-between gap-4">
              <div className="min-w-0">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block">
                  Booking Reference / Token
                </span>
                <p className="text-xl sm:text-2xl font-extrabold font-mono text-slate-900 tracking-tight mt-0.5">
                  {appointment.bookingReference}
                </p>
                <div className="flex items-center gap-2 mt-1 flex-wrap">
                  <span className="px-2 py-0.5 rounded-md bg-emerald-100 text-emerald-800 font-mono text-[11px] font-bold">
                    Token #{checkInToken}
                  </span>
                  <span className="text-[11px] text-slate-500">
                    Booked {(appointment.createdAt || '').slice(0, 10) || 'Today'}
                  </span>
                </div>
              </div>

              {/* Crisp Deterministic Verification QR Matrix */}
              <div className="p-2 rounded-xl bg-white border border-slate-200 shadow-2xs shrink-0" title="Show at hospital counter">
                <svg width="72" height="72" viewBox="0 0 90 90" aria-label="Booking verification code">
                  {matrix.map((row, r) =>
                    row.map((on, c) =>
                      on ? (
                        <rect
                          key={`${r}-${c}`}
                          x={c * 10}
                          y={r * 10}
                          width="10"
                          height="10"
                          rx="1.5"
                          fill="#0f172a"
                        />
                      ) : null
                    )
                  )}
                </svg>
              </div>
            </div>

            {/* Hospital & Doctor Card */}
            <div className="p-4 rounded-2xl bg-emerald-50/70 border border-emerald-200 space-y-2">
              <div className="flex items-start gap-2.5">
                <Building2 className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
                <div className="min-w-0">
                  <p className="text-sm font-bold text-slate-900 leading-snug">{hospitalName}</p>
                  {appointment.hospitalAddress && (
                    <p className="text-[11px] text-slate-600 flex items-center gap-1 mt-0.5">
                      <MapPin className="w-3 h-3 text-slate-400 shrink-0" />
                      <span>{appointment.hospitalAddress}</span>
                    </p>
                  )}
                </div>
              </div>

              <div className="pt-2 border-t border-emerald-200/80 flex items-center justify-between gap-2 flex-wrap">
                <div className="flex items-center gap-2">
                  <Stethoscope className="w-4 h-4 text-emerald-700 shrink-0" />
                  <div>
                    <p className="text-xs font-bold text-slate-900">{appointment.doctorName}</p>
                    <p className="text-[11px] text-emerald-800 font-medium">{appointment.doctorSpeciality}</p>
                  </div>
                </div>
                {appointment.doctorRoomNo && (
                  <span className="px-2.5 py-1 rounded-lg bg-white border border-emerald-200 text-emerald-800 text-[11px] font-bold">
                    {appointment.doctorRoomNo}
                  </span>
                )}
              </div>
            </div>

            {/* Date & Slot Grid */}
            <div className="grid grid-cols-2 gap-3">
              <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1">
                  <Calendar className="w-3 h-3 text-emerald-600" />
                  Date
                </span>
                <p className="text-xs sm:text-sm font-bold text-slate-900 mt-1">{displayDate}</p>
              </div>
              <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1">
                  <Clock className="w-3 h-3 text-teal-600" />
                  10-Min Slot
                </span>
                <p className="text-sm sm:text-base font-extrabold font-mono text-emerald-700 mt-1">
                  {appointment.slotTime}
                </p>
              </div>
            </div>

            {/* Patient Row */}
            <div className="p-3.5 rounded-2xl bg-white border border-slate-200 flex items-center justify-between gap-3 flex-wrap">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-slate-100 flex items-center justify-center text-slate-600">
                  <User className="w-4 h-4" />
                </div>
                <div>
                  <p className="text-xs font-bold text-slate-900">{appointment.patientName}</p>
                  <p className="text-[11px] text-slate-500">
                    {appointment.patientAge ? `${appointment.patientAge} yrs` : 'Age -'} • {appointment.patientGender || 'Patient'}
                  </p>
                </div>
              </div>
              <span className="text-xs font-mono font-semibold text-slate-700">
                {appointment.patientPhone}
              </span>
            </div>

            {/* Short Invoice / Fee Summary */}
            <div className="p-4 rounded-2xl bg-slate-50 border border-dashed border-slate-300 space-y-2 text-xs">
              <div className="flex items-center justify-between text-slate-600">
                <span>Doctor Consultation Fee</span>
                <span className="font-mono font-semibold text-slate-900">₹{appointment.feeAmount}</span>
              </div>
              <div className="flex items-center justify-between text-slate-600">
                <span>TRUESLOT Booking Fee</span>
                <span className="font-mono font-semibold text-emerald-700">₹0 (Free)</span>
              </div>
              <div className="pt-2 border-t border-slate-200 flex items-center justify-between">
                <span className="font-bold text-slate-900">
                  {appointment.paymentMode === 'online' ? 'Paid Online' : 'Pay at Hospital Counter'}
                </span>
                <span className="text-base font-extrabold font-mono text-emerald-700">
                  ₹{appointment.feeAmount}
                </span>
              </div>

              {appointment.aiConfirmation?.outcome === 'confirmed' && (
                <div className="pt-1.5 flex items-center justify-between text-[11px] text-emerald-700">
                  <span className="flex items-center gap-1 font-semibold">
                    <ShieldCheck className="w-3.5 h-3.5" />
                    AI Voice Verified
                  </span>
                  <span className="font-mono text-slate-500">
                    {appointment.aiConfirmation.providerCallId}
                  </span>
                </div>
              )}
            </div>

            <p className="text-center text-[11px] text-slate-500 leading-relaxed">
              Show this saved card or Token <strong className="font-mono text-slate-800">#{checkInToken}</strong> at the{' '}
              <strong className="text-slate-700">{hospitalName}</strong> reception counter 10 minutes before your slot.
            </p>
          </div>
        </div>

        {/* Save / Print Action Footer (hidden when printing) */}
        <div className="px-5 py-4 bg-slate-50 border-t border-slate-200 flex flex-wrap items-center justify-between gap-2.5 print:hidden">
          <button
            type="button"
            onClick={() => downloadPassAsPng(appointment, displayDate, matrix)}
            className="flex-1 min-w-[140px] py-2.5 px-4 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-bold text-xs shadow-md shadow-emerald-600/20 flex items-center justify-center gap-1.5 transition"
          >
            <Download className="w-4 h-4" />
            <span>Save Card (PNG)</span>
          </button>

          <button
            type="button"
            onClick={() => window.print()}
            className="py-2.5 px-3.5 rounded-xl bg-white hover:bg-slate-100 border border-slate-300 text-slate-800 font-semibold text-xs flex items-center justify-center gap-1.5 transition shadow-2xs"
          >
            <Printer className="w-4 h-4" />
            <span>Print / PDF</span>
          </button>

          <button
            type="button"
            onClick={handleCopySummary}
            className="py-2.5 px-3.5 rounded-xl bg-white hover:bg-slate-100 border border-slate-300 text-slate-800 font-semibold text-xs flex items-center justify-center gap-1.5 transition shadow-2xs"
            title="Copy pass details"
          >
            {copied ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4" />}
            <span>{copied ? 'Copied' : 'Copy'}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
