import jsPDF from "jspdf";
import { AgencySettings, Client, DocumentKind, Dossier } from "@/types";
import { format } from "date-fns";
import { fr } from "date-fns/locale";

const TITLES: Record<DocumentKind, string> = {
  formulaire: "Formulaire officiel",
  attestation: "Attestation",
  lettre: "Lettre",
  facture: "Facture",
};

function fmtDate(d?: string) {
  if (!d) return "—";
  try {
    return format(new Date(d), "dd MMMM yyyy", { locale: fr });
  } catch {
    return d;
  }
}

function drawHeader(doc: jsPDF, settings: AgencySettings, kind: DocumentKind) {
  const pageW = doc.internal.pageSize.getWidth();
  // Top color band
  doc.setFillColor(37, 99, 235);
  doc.rect(0, 0, pageW, 6, "F");

  if (settings.logoDataUrl) {
    try {
      doc.addImage(settings.logoDataUrl, "PNG", 15, 14, 28, 28);
    } catch {
      /* ignore */
    }
  }

  doc.setFont("helvetica", "bold");
  doc.setFontSize(16);
  doc.setTextColor(17, 24, 39);
  doc.text(settings.agencyName || "Doc Pilot", settings.logoDataUrl ? 50 : 15, 24);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.setTextColor(107, 114, 128);
  const lines = [settings.address, settings.phone, settings.email, settings.website].filter(Boolean);
  lines.forEach((line, i) => {
    doc.text(line, settings.logoDataUrl ? 50 : 15, 30 + i * 4);
  });

  // Title block right
  doc.setFont("helvetica", "bold");
  doc.setFontSize(20);
  doc.setTextColor(37, 99, 235);
  doc.text(TITLES[kind].toUpperCase(), pageW - 15, 24, { align: "right" });
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.setTextColor(107, 114, 128);
  doc.text(`Date : ${format(new Date(), "dd/MM/yyyy", { locale: fr })}`, pageW - 15, 30, { align: "right" });
  doc.text(`Réf : ${Math.random().toString(36).slice(2, 8).toUpperCase()}`, pageW - 15, 35, { align: "right" });

  // Divider
  doc.setDrawColor(229, 231, 235);
  doc.setLineWidth(0.4);
  doc.line(15, 48, pageW - 15, 48);
}

function drawFooter(doc: jsPDF, settings: AgencySettings) {
  const pageW = doc.internal.pageSize.getWidth();
  const pageH = doc.internal.pageSize.getHeight();
  doc.setDrawColor(229, 231, 235);
  doc.line(15, pageH - 22, pageW - 15, pageH - 22);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8);
  doc.setTextColor(107, 114, 128);
  doc.text(
    `${settings.agencyName || "Doc Pilot"} • Document généré via Doc Pilot`,
    pageW / 2,
    pageH - 15,
    { align: "center" }
  );
}

function drawSignature(doc: jsPDF, settings: AgencySettings, y: number) {
  const pageW = doc.internal.pageSize.getWidth();
  doc.setFont("helvetica", "normal");
  doc.setFontSize(10);
  doc.setTextColor(55, 65, 81);
  doc.text("Signature et cachet :", pageW - 75, y);
  if (settings.signatureDataUrl) {
    try {
      doc.addImage(settings.signatureDataUrl, "PNG", pageW - 75, y + 4, 50, 22);
    } catch {
      /* ignore */
    }
  }
  if (settings.signatoryName) {
    doc.setFont("helvetica", "bold");
    doc.setFontSize(9);
    doc.text(settings.signatoryName, pageW - 75, y + 32);
  }
}

function field(doc: jsPDF, label: string, value: string, x: number, y: number, w = 85) {
  doc.setFont("helvetica", "bold");
  doc.setFontSize(8);
  doc.setTextColor(107, 114, 128);
  doc.text(label.toUpperCase(), x, y);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(11);
  doc.setTextColor(17, 24, 39);
  doc.text(value || "—", x, y + 5, { maxWidth: w });
}

export function buildPdf(
  kind: DocumentKind,
  client: Client,
  dossier: Dossier,
  settings: AgencySettings
): jsPDF {
  const doc = new jsPDF({ unit: "mm", format: "a4" });
  drawHeader(doc, settings, kind);

  let y = 60;
  const pageW = doc.internal.pageSize.getWidth();

  // Recipient block
  doc.setFillColor(239, 246, 255);
  doc.roundedRect(15, y, pageW - 30, 32, 2, 2, "F");
  doc.setFont("helvetica", "bold");
  doc.setFontSize(9);
  doc.setTextColor(37, 99, 235);
  doc.text("INFORMATIONS CLIENT", 20, y + 7);
  field(doc, "Nom complet", client.fullName, 20, y + 14);
  field(doc, "Passeport", client.passportNumber, 110, y + 14);
  field(doc, "Nationalité", client.nationality, 20, y + 24);
  field(doc, "Date de naissance", fmtDate(client.birthDate), 110, y + 24);

  y += 42;

  // Body per kind
  doc.setFont("helvetica", "bold");
  doc.setFontSize(12);
  doc.setTextColor(17, 24, 39);

  if (kind === "formulaire") {
    doc.text("Détails du dossier", 15, y);
    y += 8;
    field(doc, "Type de dossier", dossier.type, 15, y);
    field(doc, "Destination", dossier.destination, 110, y);
    y += 14;
    field(doc, "Date de départ", fmtDate(dossier.startDate), 15, y);
    field(doc, "Date de retour", fmtDate(dossier.endDate), 110, y);
    y += 14;
    if (dossier.visaType) {
      field(doc, "Type de visa", dossier.visaType, 15, y);
      y += 14;
    }
    if (dossier.notes) {
      doc.setFont("helvetica", "bold");
      doc.setFontSize(8);
      doc.setTextColor(107, 114, 128);
      doc.text("INFORMATIONS COMPLÉMENTAIRES", 15, y);
      doc.setFont("helvetica", "normal");
      doc.setFontSize(10);
      doc.setTextColor(17, 24, 39);
      doc.text(doc.splitTextToSize(dossier.notes, pageW - 30), 15, y + 6);
    }
  } else if (kind === "attestation") {
    doc.text("Objet : Attestation de prise en charge", 15, y);
    y += 10;
    doc.setFont("helvetica", "normal");
    doc.setFontSize(11);
    doc.setTextColor(55, 65, 81);
    const text = `Nous, soussignés ${settings.agencyName || "l'agence"}, attestons par la présente que ${client.fullName}, titulaire du passeport n° ${client.passportNumber}, est bien client de notre agence pour un voyage à destination de ${dossier.destination || "—"}, prévu du ${fmtDate(dossier.startDate)} au ${fmtDate(dossier.endDate)}.\n\nLa présente attestation est délivrée à la demande de l'intéressé pour servir et valoir ce que de droit.`;
    doc.text(doc.splitTextToSize(text, pageW - 30), 15, y, { lineHeightFactor: 1.6 });
    y += 60;
  } else if (kind === "lettre") {
    doc.text("Objet : Demande de visa", 15, y);
    y += 10;
    doc.setFont("helvetica", "normal");
    doc.setFontSize(11);
    doc.setTextColor(55, 65, 81);
    const text = `Madame, Monsieur,\n\nPar la présente, nous avons l'honneur de solliciter votre bienveillance pour l'octroi d'un visa ${dossier.visaType || ""} à notre client ${client.fullName}, en vue d'un voyage à destination de ${dossier.destination || "—"} du ${fmtDate(dossier.startDate)} au ${fmtDate(dossier.endDate)}.\n\nNous nous portons garants de son retour et restons à votre disposition pour toute information complémentaire.\n\nDans l'attente d'une suite favorable, nous vous prions d'agréer, Madame, Monsieur, l'expression de nos salutations distinguées.`;
    doc.text(doc.splitTextToSize(text, pageW - 30), 15, y, { lineHeightFactor: 1.6 });
    y += 80;
  } else if (kind === "facture") {
    doc.text("Détail de la facture", 15, y);
    y += 8;
    // Table header
    doc.setFillColor(37, 99, 235);
    doc.rect(15, y, pageW - 30, 9, "F");
    doc.setTextColor(255, 255, 255);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(10);
    doc.text("Description", 18, y + 6);
    doc.text("Montant", pageW - 18, y + 6, { align: "right" });
    y += 9;
    doc.setFont("helvetica", "normal");
    doc.setTextColor(17, 24, 39);
    doc.text(`Prestation ${dossier.type} – ${dossier.destination || ""}`, 18, y + 6);
    const amount = dossier.amount ?? 0;
    doc.text(`${amount.toFixed(2)} €`, pageW - 18, y + 6, { align: "right" });
    doc.setDrawColor(229, 231, 235);
    doc.line(15, y + 9, pageW - 15, y + 9);
    y += 18;
    doc.setFont("helvetica", "bold");
    doc.setFontSize(12);
    doc.text("Total TTC", pageW - 60, y);
    doc.setTextColor(37, 99, 235);
    doc.text(`${amount.toFixed(2)} €`, pageW - 18, y, { align: "right" });
    y += 14;
  }

  drawSignature(doc, settings, Math.max(y + 10, 220));
  drawFooter(doc, settings);

  return doc;
}

export function downloadPdf(doc: jsPDF, fileName: string) {
  doc.save(fileName);
}

export function pdfFileName(kind: DocumentKind, client: Client) {
  const safe = client.fullName.replace(/[^a-z0-9]+/gi, "_");
  return `${kind}_${safe}_${Date.now()}.pdf`;
}
