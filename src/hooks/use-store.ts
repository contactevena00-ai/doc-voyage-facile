import { useEffect, useState } from "react";
import { store } from "@/lib/storage";
import { AgencySettings, Client, Dossier, GeneratedDocument } from "@/types";

export function useStore() {
  const [clients, setClients] = useState<Client[]>(store.getClients());
  const [dossiers, setDossiers] = useState<Dossier[]>(store.getDossiers());
  const [documents, setDocuments] = useState<GeneratedDocument[]>(store.getDocuments());
  const [settings, setSettings] = useState<AgencySettings>(store.getSettings());

  useEffect(() => {
    const refresh = () => {
      setClients(store.getClients());
      setDossiers(store.getDossiers());
      setDocuments(store.getDocuments());
      setSettings(store.getSettings());
    };
    window.addEventListener("docpilot:update", refresh);
    return () => window.removeEventListener("docpilot:update", refresh);
  }, []);

  return { clients, dossiers, documents, settings };
}
