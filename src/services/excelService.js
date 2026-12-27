import ExcelJS from 'exceljs';

/**
 * Export AI Calls Report to Excel (.xlsx) using ExcelJS
 */
export async function exportAiCallsExcel(callLogs) {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = 'TRUESLOT Healthcare AI Platform';
  workbook.created = new Date();

  const worksheet = workbook.addWorksheet('AI Calls Report', {
    properties: { tabColor: { argb: '059669' } },
    views: [{ showGridLines: true }]
  });

  // Define Columns matching PRD Section 11
  worksheet.columns = [
    { header: 'Call ID', key: 'callId', width: 14 },
    { header: 'Booking Ref', key: 'bookingReference', width: 16 },
    { header: 'Hospital Name', key: 'hospitalName', width: 28 },
    { header: 'Doctor Name', key: 'doctorName', width: 22 },
    { header: 'Patient Name', key: 'patientName', width: 20 },
    { header: 'Patient Phone', key: 'patientPhoneMasked', width: 18 },
    { header: 'Call Start Time', key: 'callStartTime', width: 22 },
    { header: 'Duration (Sec)', key: 'durationSeconds', width: 16 },
    { header: 'Language', key: 'language', width: 14 },
    { header: 'Call Outcome', key: 'outcome', width: 16 },
    { header: 'Patient Confirmation Status', key: 'patientConfirmationStatus', width: 34 },
    { header: 'Appointment Status', key: 'appointmentStatus', width: 20 },
    { header: 'Retry Count', key: 'retryCount', width: 14 },
    { header: 'Est. Cost (INR)', key: 'estimatedCost', width: 16 },
    { header: 'Follow-up Req.', key: 'followUpRequired', width: 16 },
  ];

  // Header Styling
  const headerRow = worksheet.getRow(1);
  headerRow.height = 28;
  headerRow.font = { name: 'Poppins', size: 11, bold: true, color: { argb: 'FFFFFF' } };
  headerRow.fill = {
    type: 'pattern',
    pattern: 'solid',
    fgColor: { argb: '047857' } // Emerald-700
  };
  headerRow.alignment = { vertical: 'middle', horizontal: 'center' };

  // Populate data
  callLogs.forEach(call => {
    worksheet.addRow({
      callId: call.callId,
      bookingReference: call.bookingReference,
      hospitalName: call.hospitalName || call.clinicName,
      doctorName: call.doctorName,
      patientName: call.patientName,
      patientPhoneMasked: call.patientPhoneMasked,
      callStartTime: call.callStartTime,
      durationSeconds: call.durationSeconds,
      language: call.language,
      outcome: call.outcome.toUpperCase(),
      patientConfirmationStatus: call.patientConfirmationStatus,
      appointmentStatus: call.appointmentStatus.toUpperCase(),
      retryCount: call.retryCount,
      estimatedCost: `₹${(call.estimatedCostPaise / 100).toFixed(2)}`,
      followUpRequired: call.followUpRequired ? 'YES' : 'NO',
    });
  });

  // Apply row fonts & alignment
  worksheet.eachRow((row, rowNumber) => {
    if (rowNumber > 1) {
      row.font = { name: 'Poppins', size: 10 };
      row.height = 22;
      row.alignment = { vertical: 'middle' };
    }
  });

  // Generate buffer and trigger browser download
  const buffer = await workbook.xlsx.writeBuffer();
  triggerDownload(buffer, `TRUESLOT_AI_Calls_Report_${new Date().toISOString().slice(0, 10)}.xlsx`);
}

/**
 * Export Appointments Report to Excel (.xlsx) using ExcelJS
 */
export async function exportAppointmentsExcel(appointments) {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = 'TRUESLOT Healthcare AI Platform';
  workbook.created = new Date();

  const worksheet = workbook.addWorksheet('Appointments Registry', {
    properties: { tabColor: { argb: '0284C7' } },
    views: [{ showGridLines: true }]
  });

  worksheet.columns = [
    { header: 'Booking Ref', key: 'bookingReference', width: 18 },
    { header: 'Patient Name', key: 'patientName', width: 22 },
    { header: 'Phone Number', key: 'patientPhone', width: 18 },
    { header: 'Age', key: 'patientAge', width: 10 },
    { header: 'Gender', key: 'patientGender', width: 12 },
    { header: 'Hospital', key: 'hospitalName', width: 28 },
    { header: 'Doctor', key: 'doctorName', width: 22 },
    { header: 'Speciality', key: 'doctorSpeciality', width: 20 },
    { header: 'Date', key: 'slotDate', width: 14 },
    { header: 'Time Slot', key: 'slotTime', width: 14 },
    { header: 'Status', key: 'status', width: 22 },
    { header: 'Payment Mode', key: 'paymentMode', width: 18 },
    { header: 'Payment Status', key: 'paymentStatus', width: 16 },
    { header: 'Fee (₹)', key: 'feeAmount', width: 14 },
  ];

  // Header Styling
  const headerRow = worksheet.getRow(1);
  headerRow.height = 28;
  headerRow.font = { name: 'Poppins', size: 11, bold: true, color: { argb: 'FFFFFF' } };
  headerRow.fill = {
    type: 'pattern',
    pattern: 'solid',
    fgColor: { argb: '0284C7' } // Sky-600
  };
  headerRow.alignment = { vertical: 'middle', horizontal: 'center' };

  appointments.forEach(apt => {
    worksheet.addRow({
      bookingReference: apt.bookingReference,
      patientName: apt.patientName,
      patientPhone: apt.patientPhone,
      patientAge: apt.patientAge || '-',
      patientGender: apt.patientGender || '-',
      hospitalName: apt.hospitalName || apt.clinicName,
      doctorName: apt.doctorName,
      doctorSpeciality: apt.doctorSpeciality,
      slotDate: apt.slotDate,
      slotTime: apt.slotTime,
      status: apt.status.toUpperCase(),
      paymentMode: (apt.paymentMode === 'clinic_counter' || apt.paymentMode === 'hospital_counter') ? 'Hospital Counter' : 'Online',
      paymentStatus: apt.paymentStatus.toUpperCase(),
      feeAmount: apt.feeAmount,
    });
  });

  worksheet.eachRow((row, rowNumber) => {
    if (rowNumber > 1) {
      row.font = { name: 'Poppins', size: 10 };
      row.height = 22;
      row.alignment = { vertical: 'middle' };
    }
  });

  const buffer = await workbook.xlsx.writeBuffer();
  triggerDownload(buffer, `TRUESLOT_Appointments_${new Date().toISOString().slice(0, 10)}.xlsx`);
}

function triggerDownload(buffer, filename) {
  const blob = new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
  const url = window.URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  window.URL.revokeObjectURL(url);
}
