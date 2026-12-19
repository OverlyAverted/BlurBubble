import { signStructuredAuditDocument } from './identityKeyStore';
import { CitizenState, DetectionLog } from '../types';

export async function exportAuditLogs(
  format: 'csv' | 'pdf' | 'json',
  logs: DetectionLog[],
  state: CitizenState
): Promise<void> {
  if (!logs || logs.length === 0) return;

  if (format === 'json') {
    const signedEnvelope = await signStructuredAuditDocument({
      title: 'BLURBUBBLE PRIVACY COMPLIANCE HANDSHAKE LEDGER',
      export_date: new Date().toISOString(),
      regulatory_core: 'v2.4 SECURE REGULATORY CORE',
      user_metadata: {
        primary_anonymous_id: state.anonymousId,
        active_shield_broadcast: state.isBroadcasting ? 'ACTIVE' : 'STANDBY',
        retention_period: state.dataRetentionPref,
      },
      records: logs,
    });
    const blob = new Blob([JSON.stringify(signedEnvelope, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `blurbubble_signed_ledger_${new Date().toISOString().slice(0, 10)}.json`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    return;
  }

  if (format === 'csv') {
    const headers = ['Timestamp', 'Device Model', 'Action/Event', 'Shield Enforced', 'Distance (m)', 'Temporal Beacon ID'];
    const rows = logs.map((log) => [
      `"${log.timestamp.replace(/"/g, '""')}"`,
      `"${log.deviceModel.replace(/"/g, '""')}"`,
      `"${log.action.replace(/"/g, '""')}"`,
      `"${log.shieldApplied.replace(/"/g, '""')}"`,
      log.distance.toFixed(2),
      `"${log.rotatedId}"`,
    ]);
    const csvContent = [headers.join(','), ...rows.map((e) => e.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `blurbubble_privacy_audit_logs_${new Date().toISOString().slice(0, 10)}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    return;
  }

  const { jsPDF } = await import('jspdf');
  const doc = new jsPDF();

  doc.setFillColor(15, 23, 42);
  doc.rect(0, 0, 210, 40, 'F');

  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(22);
  doc.text('BLURBUBBLE PRIVACY PROTECTION NETWORK', 15, 18);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(16, 185, 129);
  doc.text('SECURED DIGITAL COMPLIANCE AUDIT RECORD', 15, 26);

  doc.setTextColor(200, 200, 200);
  doc.text(`Generated: ${new Date().toLocaleString()}`, 15, 33);

  doc.setTextColor(51, 65, 85);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.text('AUDIT PARAMETERS & DEVICE STATUS:', 15, 50);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(71, 85, 105);
  doc.text(`Broadcasting Shield: ${state.isBroadcasting ? 'ACTIVE' : 'MUTED'}`, 15, 57);
  doc.text(`Primary Privacy Level: ${state.privacyLevel.toUpperCase()}`, 15, 63);
  doc.text(`Temporal Anonymous Rotating ID: ${state.anonymousId}`, 15, 69);
  doc.text(`Facial Recognition Opt-Out: ${state.facialRecognitionOptOut ? 'ENABLED' : 'DISABLED'}`, 110, 57);
  doc.text(`Data Retention Preference: ${state.dataRetentionPref.toUpperCase()}`, 110, 63);
  doc.text(`Protected Active Tags: ${state.registeredEntities.filter((e) => e.isActive).length} devices`, 110, 69);

  doc.setDrawColor(226, 232, 240);
  doc.setLineWidth(0.5);
  doc.line(15, 75, 195, 75);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.setTextColor(15, 23, 42);
  doc.text('Timestamp', 15, 83);
  doc.text('Intercepted Device Model', 45, 83);
  doc.text('Action', 105, 83);
  doc.text('Enforced Shield', 130, 83);
  doc.text('Dist (m)', 175, 83);

  doc.line(15, 86, 195, 86);

  let yPosition = 93;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);

  logs.forEach((log, idx) => {
    if (idx % 2 === 0) {
      doc.setFillColor(248, 250, 252);
      doc.rect(14, yPosition - 5, 182, 7.5, 'F');
    }

    doc.setTextColor(100, 116, 139);
    doc.text(log.timestamp, 15, yPosition);

    doc.setTextColor(15, 23, 42);
    doc.text(log.deviceModel, 45, yPosition);

    if (log.action === 'censored') {
      doc.setTextColor(220, 38, 38);
    } else if (log.action === 'discovered' || log.action === 'erased') {
      doc.setTextColor(5, 150, 105);
    } else {
      doc.setTextColor(100, 116, 139);
    }
    doc.text(log.action.toUpperCase(), 105, yPosition);

    doc.setTextColor(71, 85, 105);
    doc.text(log.shieldApplied, 130, yPosition);

    doc.setTextColor(100, 116, 139);
    doc.text(`${log.distance.toFixed(1)}m`, 175, yPosition);

    yPosition += 7.5;

    if (yPosition > 275) {
      doc.addPage();
      doc.setFillColor(15, 23, 42);
      doc.rect(0, 0, 210, 15, 'F');
      doc.setTextColor(255, 255, 255);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8);
      doc.text('BLURBUBBLE PRIVACY PROTECTION NETWORK — COMPLIANCE AUDIT', 15, 10);

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8.5);
      yPosition = 25;
    }
  });

  if (yPosition > 255) {
    doc.addPage();
    yPosition = 30;
  } else {
    yPosition += 10;
  }

  doc.setDrawColor(226, 232, 240);
  doc.setLineWidth(0.5);
  doc.line(15, yPosition, 195, yPosition);

  yPosition += 8;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.setTextColor(71, 85, 105);
  doc.text('LEGAL COMPLIANCE ASSURANCE:', 15, yPosition);

  yPosition += 5;
  doc.setFont('helvetica', 'oblique');
  doc.setFontSize(7.5);
  doc.setTextColor(100, 116, 139);

  const disclaimerLines = [
    'This document is a certified local record of spatial and biometric opt-out broadcasts transmitted under proposed RFC-9402 protocols.',
    'Nearby devices identifying this beacon are bound under public compliance frameworks to enforce automatic blurring or data erasure.',
    'Failure of external hardware vendors to apply corresponding shielding constitutes an unauthorized tracking violation.',
  ];

  disclaimerLines.forEach((line) => {
    doc.text(line, 15, yPosition);
    yPosition += 4;
  });

  doc.save(`blurbubble_privacy_audit_report_${new Date().toISOString().slice(0, 10)}.pdf`);
}
