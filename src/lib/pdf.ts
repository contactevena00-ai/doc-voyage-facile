import jsPDF from "jspdf";
import { AgencySettings, Client, DocumentKind, Dossier, QuoteLine } from "@/types";
import { format } from "date-fns";
import { fr } from "date-fns/locale";

const TITLES: Record<DocumentKind, string> = {
  formulaire: "Formulaire officiel",
  attestation: "Attestation",
  lettre: "Lettre",
  facture: "Facture",
  devis: "Devis",
  assurance: "Attestation d'assurance",
  reservation: "Confirmation de réservation",
};

const PREFIX: Record<DocumentKind, string> = {
  formulaire: "FORM",
  attestation: "ATT",
  lettre: "LET",
  facture: "FAC",
  devis: "DEV",
  assurance: "ASS",
  reservation: "RES",
};

function fmtDate(d?: string) {
  if (!d) return "—";
  try {
    return format(new Date(d), "dd MMMM yyyy", { locale: fr });
  } catch {
    return d;
  }
}

function fmtMoney(n: number) {
  return `${n.toFixed(2)} €`;
}

function ref(kind: DocumentKind) {
  const ts = Date.now().toString(36).toUpperCase().slice(-5);
  return `${PREFIX[kind]}-${new Date().getFullYear()}-${ts}`;
}

function drawHeader(doc: jsPDF, settings: AgencySettings, kind: DocumentKind, refNumber: string) {
  const pageW = doc.internal.pageSize.getWidth();
  doc.setFillColor(37, 99, 235);
  doc.rect(0, 0, pageW, 6, "F");

  if (settings.logoDataUrl) {
    try { doc.addImage(settings.logoDataUrl, "PNG", 15, 14, 28, 28); } catch { /* ignore */ }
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
    doc.text(String(line), settings.logoDataUrl ? 50 : 15, 30 + i * 4);
  });

  doc.setFont("helvetica", "bold");
  doc.setFontSize(20);
  doc.setTextColor(37, 99, 235);
  doc.text(TITLES[kind].toUpperCase(), pageW - 15, 24, { align: "right" });
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.setTextColor(107, 114, 128);
  doc.text(`Date : ${format(new Date(), "dd/MM/yyyy", { locale: fr })}`, pageW - 15, 30, { align: "right" });
  doc.text(`Réf : ${refNumber}`, pageW - 15, 35, { align: "right" });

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
  const legal = [settings.agencyName || "Doc Pilot"];
  if (settings.siret) legal.push(`SIRET ${settings.siret}`);
  if (settings.vatNumber) legal.push(`TVA ${settings.vatNumber}`);
  doc.text(legal.join(" • "), pageW / 2, pageH - 17, { align: "center" });
  doc.text("Document généré via Doc Pilot", pageW / 2, pageH - 12, { align: "center" });
}

function drawSignature(doc: jsPDF, settings: AgencySettings, y: number) {
  const pageW = doc.internal.pageSize.getWidth();
  doc.setFont("helvetica", "normal");
  doc.setFontSize(10);
  doc.setTextColor(55, 65, 81);
  doc.text("Signature et cachet :", pageW - 75, y);
  if (settings.signatureDataUrl) {
    try { doc.addImage(settings.signatureDataUrl, "PNG", pageW - 75, y + 4, 50, 22); } catch { /* ignore */ }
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

function clientBlock(doc: jsPDF, client: Client, y: number) {
  const pageW = doc.internal.pageSize.getWidth();
  doc.setFillColor(239, 246, 255);
  doc.roundedRect(15, y, pageW - 30, 36, 2, 2, "F");
  doc.setFont("helvetica", "bold");
  doc.setFontSize(9);
  doc.setTextColor(37, 99, 235);
  doc.text("INFORMATIONS CLIENT", 20, y + 7);
  field(doc, "Nom complet", client.fullName, 20, y + 14);
  field(doc, "Passeport", client.passportNumber, 110, y + 14);
  field(doc, "Nationalité", client.nationality, 20, y + 24);
  field(doc, "Date de naissance", fmtDate(client.birthDate), 110, y + 24);
  return y + 42;
}

function sectionTitle(doc: jsPDF, text: string, y: number) {
  doc.setFont("helvetica", "bold");
  doc.setFontSize(12);
  doc.setTextColor(17, 24, 39);
  doc.text(text, 15, y);
  doc.setDrawColor(37, 99, 235);
  doc.setLineWidth(0.6);
  doc.line(15, y + 1.5, 50, y + 1.5);
  return y + 8;
}

function defaultLines(dossier: Dossier): QuoteLine[] {
  if (dossier.quoteLines && dossier.quoteLines.length) return dossier.quoteLines;
  const desc = `Prestation ${dossier.type}${dossier.destination ? " – " + dossier.destination : ""}`;
  return [{ description: desc, quantity: 1, unitPrice: dossier.amount ?? 0 }];
}

function drawTable(
  doc: jsPDF,
  startY: number,
  lines: QuoteLine[]
): number {
  const pageW = doc.internal.pageSize.getWidth();
  const x = 15;
  const w = pageW - 30;
  // header
  doc.setFillColor(37, 99, 235);
  doc.rect(x, startY, w, 9, "F");
  doc.setTextColor(255, 255, 255);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(10);
  doc.text("Description", x + 3, startY + 6);
  doc.text("Qté", x + w - 70, startY + 6, { align: "right" });
  doc.text("P.U.", x + w - 40, startY + 6, { align: "right" });
  doc.text("Total", x + w - 3, startY + 6, { align: "right" });

  let y = startY + 9;
  doc.setFont("helvetica", "normal");
  doc.setTextColor(17, 24, 39);
  doc.setFontSize(10);
  lines.forEach((l, i) => {
    if (i % 2 === 0) {
      doc.setFillColor(249, 250, 251);
      doc.rect(x, y, w, 9, "F");
    }
    const total = l.quantity * l.unitPrice;
    const descLines = doc.splitTextToSize(l.description || "—", w - 90);
    doc.text(descLines, x + 3, y + 6);
    doc.text(String(l.quantity), x + w - 70, y + 6, { align: "right" });
    doc.text(fmtMoney(l.unitPrice), x + w - 40, y + 6, { align: "right" });
    doc.text(fmtMoney(total), x + w - 3, y + 6, { align: "right" });
    y += Math.max(9, descLines.length * 5 + 4);
  });
  doc.setDrawColor(229, 231, 235);
  doc.line(x, y, x + w, y);
  return y + 4;
}

function drawTotals(
  doc: jsPDF,
  y: number,
  subtotal: number,
  vatRate: number
): number {
  const pageW = doc.internal.pageSize.getWidth();
  const vat = subtotal * (vatRate / 100);
  const total = subtotal + vat;
  const xLabel = pageW - 80;
  const xVal = pageW - 18;

  doc.setFont("helvetica", "normal");
  doc.setFontSize(10);
  doc.setTextColor(55, 65, 81);
  doc.text("Sous-total HT", xLabel, y);
  doc.text(fmtMoney(subtotal), xVal, y, { align: "right" });
  y += 6;
  doc.text(`TVA (${vatRate}%)`, xLabel, y);
  doc.text(fmtMoney(vat), xVal, y, { align: "right" });
  y += 4;
  doc.setDrawColor(37, 99, 235);
  doc.line(xLabel, y, xVal, y);
  y += 6;
  doc.setFont("helvetica", "bold");
  doc.setFontSize(13);
  doc.setTextColor(37, 99, 235);
  doc.text("Total TTC", xLabel, y);
  doc.text(fmtMoney(total), xVal, y, { align: "right" });
  return y + 8;
}

export function buildPdf(
  kind: DocumentKind,
  client: Client,
  dossier: Dossier,
  settings: AgencySettings
): jsPDF {
  const doc = new jsPDF({ unit: "mm", format: "a4" });
  const refNumber =
    (kind === "facture" && dossier.invoiceNumber) ||
    (kind === "devis" && dossier.quoteNumber) ||
    (kind === "reservation" && dossier.bookingReference) ||
    (kind === "assurance" && dossier.policyNumber) ||
    ref(kind);

  drawHeader(doc, settings, kind, refNumber);
  let y = 60;
  const pageW = doc.internal.pageSize.getWidth();

  y = clientBlock(doc, client, y);

  if (kind === "formulaire") {
    y = sectionTitle(doc, "Détails du dossier", y);
    field(doc, "Type de dossier", dossier.type, 15, y);
    field(doc, "Destination", dossier.destination, 110, y);
    y += 14;
    field(doc, "Date de départ", fmtDate(dossier.startDate), 15, y);
    field(doc, "Date de retour", fmtDate(dossier.endDate), 110, y);
    y += 14;
    if (dossier.visaType) { field(doc, "Type de visa", dossier.visaType, 15, y); y += 14; }
    if (dossier.notes) {
      doc.setFont("helvetica", "bold"); doc.setFontSize(8); doc.setTextColor(107, 114, 128);
      doc.text("INFORMATIONS COMPLÉMENTAIRES", 15, y);
      doc.setFont("helvetica", "normal"); doc.setFontSize(10); doc.setTextColor(17, 24, 39);
      doc.text(doc.splitTextToSize(dossier.notes, pageW - 30), 15, y + 6);
    }
  } else if (kind === "attestation") {
    y = sectionTitle(doc, "Objet : Attestation de prise en charge", y);
    doc.setFont("helvetica", "normal"); doc.setFontSize(11); doc.setTextColor(55, 65, 81);
    const text = `Nous, soussignés ${settings.agencyName || "l'agence"}, attestons par la présente que ${client.fullName}, titulaire du passeport n° ${client.passportNumber || "—"}, est bien client de notre agence pour un voyage à destination de ${dossier.destination || "—"}, prévu du ${fmtDate(dossier.startDate)} au ${fmtDate(dossier.endDate)}.\n\nLa présente attestation est délivrée à la demande de l'intéressé pour servir et valoir ce que de droit.`;
    doc.text(doc.splitTextToSize(text, pageW - 30), 15, y, { lineHeightFactor: 1.6 });
    y += 60;
  } else if (kind === "lettre") {
    y = sectionTitle(doc, "Objet : Demande de visa", y);
    doc.setFont("helvetica", "normal"); doc.setFontSize(11); doc.setTextColor(55, 65, 81);
    const text = `Madame, Monsieur,\n\nPar la présente, nous avons l'honneur de solliciter votre bienveillance pour l'octroi d'un visa ${dossier.visaType || ""} à notre client ${client.fullName}, en vue d'un voyage à destination de ${dossier.destination || "—"} du ${fmtDate(dossier.startDate)} au ${fmtDate(dossier.endDate)}.\n\nNous nous portons garants de son retour et restons à votre disposition pour toute information complémentaire.\n\nDans l'attente d'une suite favorable, nous vous prions d'agréer, Madame, Monsieur, l'expression de nos salutations distinguées.`;
    doc.text(doc.splitTextToSize(text, pageW - 30), 15, y, { lineHeightFactor: 1.6 });
    y += 80;
  } else if (kind === "devis" || kind === "facture") {
    const isInvoice = kind === "facture";
    y = sectionTitle(doc, isInvoice ? "Détail de la facture" : "Proposition tarifaire", y);

    // Voyage info
    doc.setFillColor(249, 250, 251);
    doc.roundedRect(15, y, pageW - 30, 22, 2, 2, "F");
    field(doc, "Destination", dossier.destination, 20, y + 6, 80);
    field(doc, "Période", `${fmtDate(dossier.startDate)} → ${fmtDate(dossier.endDate)}`, 110, y + 6, 90);
    y += 28;

    const lines = defaultLines(dossier);
    y = drawTable(doc, y, lines);
    const subtotal = lines.reduce((s, l) => s + l.quantity * l.unitPrice, 0);
    const vatRate = dossier.vatRate ?? 20;
    y = drawTotals(doc, y + 4, subtotal, vatRate);

    if (isInvoice) {
      doc.setFont("helvetica", "bold"); doc.setFontSize(9); doc.setTextColor(107, 114, 128);
      doc.text("MODALITÉS DE PAIEMENT", 15, y + 4);
      doc.setFont("helvetica", "normal"); doc.setFontSize(10); doc.setTextColor(17, 24, 39);
      const pay = [
        `Mode de paiement : ${dossier.paymentMethod || "—"}`,
        `Date de paiement : ${fmtDate(dossier.paymentDate)}`,
      ];
      if (settings.iban) pay.push(`IBAN : ${settings.iban}`);
      if (settings.bic) pay.push(`BIC : ${settings.bic}`);
      pay.forEach((p, i) => doc.text(p, 15, y + 10 + i * 5));
      y += 10 + pay.length * 5 + 4;
      doc.setFontSize(8); doc.setTextColor(107, 114, 128);
      doc.text("TVA acquittée sur les encaissements. Facture acquittée — merci de votre confiance.", 15, y);
    } else {
      doc.setFont("helvetica", "bold"); doc.setFontSize(9); doc.setTextColor(107, 114, 128);
      doc.text("CONDITIONS", 15, y + 4);
      doc.setFont("helvetica", "normal"); doc.setFontSize(10); doc.setTextColor(17, 24, 39);
      const validity = dossier.validityDays ?? 30;
      const conds = [
        `Devis valable ${validity} jours à compter de la date d'émission.`,
        "Bon pour accord — signature précédée de la mention « Bon pour accord ».",
        "Acompte de 30% à la réservation, solde avant le départ.",
      ];
      conds.forEach((c, i) => doc.text(`• ${c}`, 15, y + 10 + i * 5));
      y += 10 + conds.length * 5;
    }
  } else if (kind === "assurance") {
    y = sectionTitle(doc, "Attestation d'assurance voyage", y);
    doc.setFont("helvetica", "normal"); doc.setFontSize(11); doc.setTextColor(55, 65, 81);
    const intro = `${settings.agencyName || "L'agence"} atteste par la présente que ${client.fullName} bénéficie d'un contrat d'assurance voyage pour le séjour mentionné ci-dessous.`;
    doc.text(doc.splitTextToSize(intro, pageW - 30), 15, y, { lineHeightFactor: 1.6 });
    y += 18;

    doc.setFillColor(239, 246, 255);
    doc.roundedRect(15, y, pageW - 30, 50, 2, 2, "F");
    doc.setFont("helvetica", "bold"); doc.setFontSize(9); doc.setTextColor(37, 99, 235);
    doc.text("INFORMATIONS DU CONTRAT", 20, y + 7);
    field(doc, "Compagnie d'assurance", dossier.insuranceCompany || "", 20, y + 14);
    field(doc, "N° de police", dossier.policyNumber || refNumber, 110, y + 14);
    field(doc, "Type de couverture", dossier.coverageType || "Assistance + Annulation", 20, y + 24);
    field(doc, "Montant garanti", dossier.coverageAmount ? fmtMoney(dossier.coverageAmount) : "—", 110, y + 24);
    field(doc, "Destination", dossier.destination, 20, y + 34);
    field(doc, "Période de validité", `${fmtDate(dossier.startDate)} → ${fmtDate(dossier.endDate)}`, 110, y + 34);
    y += 56;

    y = sectionTitle(doc, "Garanties principales", y);
    doc.setFont("helvetica", "normal"); doc.setFontSize(10); doc.setTextColor(17, 24, 39);
    const garanties = [
      "Assistance médicale et rapatriement (frais réels)",
      "Frais médicaux à l'étranger",
      "Annulation de voyage (causes garanties)",
      "Bagages : perte, vol, détérioration",
      "Responsabilité civile vie privée à l'étranger",
      "Retard de transport et interruption de séjour",
    ];
    garanties.forEach((g, i) => doc.text(`• ${g}`, 18, y + i * 5.5));
    y += garanties.length * 5.5 + 4;

    if (dossier.insurancePremium) {
      doc.setFont("helvetica", "bold"); doc.setFontSize(11); doc.setTextColor(37, 99, 235);
      doc.text(`Prime d'assurance : ${fmtMoney(dossier.insurancePremium)}`, 15, y + 4);
      y += 10;
    }
    if (dossier.insuranceConditions) {
      doc.setFont("helvetica", "bold"); doc.setFontSize(8); doc.setTextColor(107, 114, 128);
      doc.text("CONDITIONS PARTICULIÈRES", 15, y + 2);
      doc.setFont("helvetica", "normal"); doc.setFontSize(9); doc.setTextColor(55, 65, 81);
      doc.text(doc.splitTextToSize(dossier.insuranceConditions, pageW - 30), 15, y + 8);
    }
  } else if (kind === "reservation") {
    y = sectionTitle(doc, "Confirmation de réservation", y);
    doc.setFont("helvetica", "normal"); doc.setFontSize(11); doc.setTextColor(55, 65, 81);
    doc.text(
      doc.splitTextToSize(
        `Nous confirmons par la présente la réservation effectuée au nom de ${client.fullName} pour le voyage détaillé ci-dessous.`,
        pageW - 30
      ),
      15, y, { lineHeightFactor: 1.5 }
    );
    y += 14;

    doc.setFillColor(239, 246, 255);
    doc.roundedRect(15, y, pageW - 30, 38, 2, 2, "F");
    doc.setFont("helvetica", "bold"); doc.setFontSize(9); doc.setTextColor(37, 99, 235);
    doc.text("DÉTAILS DE LA RÉSERVATION", 20, y + 7);
    field(doc, "Référence", dossier.bookingReference || refNumber, 20, y + 14);
    field(doc, "Prestataire", dossier.bookingProvider || "", 110, y + 14);
    field(doc, "Destination", dossier.destination, 20, y + 24);
    field(doc, "Période", `${fmtDate(dossier.startDate)} → ${fmtDate(dossier.endDate)}`, 110, y + 24);
    y += 44;

    if (dossier.flightDetails) {
      y = sectionTitle(doc, "Vols", y);
      doc.setFont("helvetica", "normal"); doc.setFontSize(10); doc.setTextColor(17, 24, 39);
      const t = doc.splitTextToSize(dossier.flightDetails, pageW - 30);
      doc.text(t, 15, y, { lineHeightFactor: 1.5 });
      y += t.length * 5 + 4;
    }
    if (dossier.hotelDetails) {
      y = sectionTitle(doc, "Hébergement", y);
      doc.setFont("helvetica", "normal"); doc.setFontSize(10); doc.setTextColor(17, 24, 39);
      const t = doc.splitTextToSize(dossier.hotelDetails, pageW - 30);
      doc.text(t, 15, y, { lineHeightFactor: 1.5 });
      y += t.length * 5 + 4;
    }
    if (dossier.participants) {
      y = sectionTitle(doc, "Participants", y);
      doc.setFont("helvetica", "normal"); doc.setFontSize(10); doc.setTextColor(17, 24, 39);
      const t = doc.splitTextToSize(dossier.participants, pageW - 30);
      doc.text(t, 15, y, { lineHeightFactor: 1.5 });
      y += t.length * 5 + 4;
    }
    if (dossier.amount) {
      doc.setFont("helvetica", "bold"); doc.setFontSize(11); doc.setTextColor(37, 99, 235);
      doc.text(`Montant total de la réservation : ${fmtMoney(dossier.amount)}`, 15, y + 4);
      y += 8;
    }
    doc.setFont("helvetica", "italic"); doc.setFontSize(9); doc.setTextColor(107, 114, 128);
    doc.text("Merci de présenter ce document lors de l'enregistrement.", 15, y + 6);
  }

  drawSignature(doc, settings, Math.max(y + 10, 230));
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
