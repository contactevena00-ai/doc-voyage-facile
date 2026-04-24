import { AgencySettings, Client, Dossier, GeneratedDocument } from "@/types";

const KEYS = {
  clients: "docpilot.clients",
  dossiers: "docpilot.dossiers",
  documents: "docpilot.documents",
  settings: "docpilot.settings",
} as const;

function read<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function write<T>(key: string, value: T) {
  localStorage.setItem(key, JSON.stringify(value));
  window.dispatchEvent(new Event("docpilot:update"));
}

export const store = {
  getClients: () => read<Client[]>(KEYS.clients, []),
  saveClients: (v: Client[]) => write(KEYS.clients, v),
  getDossiers: () => read<Dossier[]>(KEYS.dossiers, []),
  saveDossiers: (v: Dossier[]) => write(KEYS.dossiers, v),
  getDocuments: () => read<GeneratedDocument[]>(KEYS.documents, []),
  saveDocuments: (v: GeneratedDocument[]) => write(KEYS.documents, v),
  getSettings: (): AgencySettings =>
    read<AgencySettings>(KEYS.settings, {
      agencyName: "Mon Agence de Voyage",
      address: "",
      phone: "",
      email: "",
      website: "",
      logoDataUrl: "",
      signatureDataUrl: "",
      signatoryName: "",
    }),
  saveSettings: (v: AgencySettings) => write(KEYS.settings, v),
};

export function uid() {
  return Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
}
