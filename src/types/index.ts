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
}

export type DocumentKind = "formulaire" | "attestation" | "lettre" | "facture";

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
}
