export interface Client {
  id: string;
  fullName: string;
  birthDate: string;
  passportNumber: string;
  nationality: string;
  phone: string;
  email: string;
  createdAt: string;
}

export type DossierType = "visa" | "assurance" | "billet" | "autre";

export interface QuoteLine {
  description: string;
  quantity: number;
  unitPrice: number;
}

export interface Dossier {
  id: string;
  clientId: string;
  type: DossierType;
  destination: string;
  startDate: string;
  endDate: string;
  visaType?: string;
  notes?: string;
  amount?: number;
  createdAt: string;

  // Devis / Facture
  quoteLines?: QuoteLine[];
  vatRate?: number; // %
  paymentMethod?: string;
  paymentDate?: string;
  invoiceNumber?: string;
  quoteNumber?: string;
  validityDays?: number;

  // Assurance
  insuranceCompany?: string;
  policyNumber?: string;
  coverageType?: string; // assistance, annulation, multirisque
  coverageAmount?: number;
  insurancePremium?: number;
  insuranceConditions?: string;

  // Réservation
  bookingReference?: string;
  bookingProvider?: string; // ex. compagnie, hôtel
  flightDetails?: string;
  hotelDetails?: string;
  participants?: string; // liste libre
}

export type DocumentKind =
  | "formulaire"
  | "attestation"
  | "lettre"
  | "facture"
  | "devis"
  | "assurance"
  | "reservation";

export interface GeneratedDocument {
  id: string;
  dossierId: string;
  clientId: string;
  kind: DocumentKind;
  fileName: string;
  createdAt: string;
}

export interface AgencySettings {
  agencyName: string;
  address: string;
  phone: string;
  email: string;
  website: string;
  logoDataUrl: string;
  signatureDataUrl: string;
  signatoryName: string;
  siret?: string;
  vatNumber?: string;
  iban?: string;
  bic?: string;
}
