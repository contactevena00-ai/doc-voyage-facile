import PageHeader from "@/components/PageHeader";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { useStore } from "@/hooks/use-store";
import { store, uid } from "@/lib/storage";
import { buildPdf, downloadPdf, pdfFileName } from "@/lib/pdf";
import { DocumentKind, Dossier, DossierType } from "@/types";
import { Sparkles, Download, FileText, FileCheck2, Mail, Receipt } from "lucide-react";
import { useMemo, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { toast } from "sonner";

const KINDS: { kind: DocumentKind; label: string; icon: any }[] = [
  { kind: "formulaire", label: "Formulaire", icon: FileText },
  { kind: "attestation", label: "Attestation", icon: FileCheck2 },
  { kind: "lettre", label: "Lettre", icon: Mail },
  { kind: "facture", label: "Facture", icon: Receipt },
];

export default function NewDossier() {
  const { clients, settings, dossiers } = useStore();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const dupId = params.get("dup");
  const dupSrc = useMemo(() => dossiers.find(d => d.id === dupId), [dupId, dossiers]);

  const [clientId, setClientId] = useState(dupSrc?.clientId ?? "");
  const [type, setType] = useState<DossierType>(dupSrc?.type ?? "visa");
  const [destination, setDestination] = useState(dupSrc?.destination ?? "");
  const [startDate, setStartDate] = useState(dupSrc?.startDate ?? "");
  const [endDate, setEndDate] = useState(dupSrc?.endDate ?? "");
  const [visaType, setVisaType] = useState(dupSrc?.visaType ?? "");
  const [notes, setNotes] = useState(dupSrc?.notes ?? "");
  const [amount, setAmount] = useState<string>(dupSrc?.amount?.toString() ?? "");
  const [selected, setSelected] = useState<DocumentKind[]>(["formulaire", "attestation", "lettre", "facture"]);

  const client = clients.find(c => c.id === clientId);

  const toggle = (k: DocumentKind) => {
    setSelected(s => s.includes(k) ? s.filter(x => x !== k) : [...s, k]);
  };

  const generate = () => {
    if (!client) { toast.error("Veuillez sélectionner un client"); return; }
    if (selected.length === 0) { toast.error("Sélectionnez au moins un document"); return; }

    const dossier: Dossier = {
      id: uid(),
      clientId,
      type,
      destination,
      startDate,
      endDate,
      visaType: visaType || undefined,
      notes: notes || undefined,
      amount: amount ? parseFloat(amount) : undefined,
      createdAt: new Date().toISOString(),
    };
    store.saveDossiers([dossier, ...store.getDossiers()]);

    const docs = store.getDocuments();
    const newDocs = selected.map(kind => {
      const pdf = buildPdf(kind, client, dossier, settings);
      const fileName = pdfFileName(kind, client);
      downloadPdf(pdf, fileName);
      return { id: uid(), dossierId: dossier.id, clientId, kind, fileName, createdAt: new Date().toISOString() };
    });
    store.saveDocuments([...newDocs, ...docs]);

    toast.success(`${selected.length} document(s) généré(s) en PDF`);
    navigate("/documents");
  };

  return (
    <div>
      <PageHeader
        title="Nouveau dossier"
        description="Créez un dossier et générez les documents en quelques secondes"
      />

      <div className="grid lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          <Card className="p-6 shadow-card">
            <h2 className="font-display font-semibold text-lg mb-4">1. Client</h2>
            <Label>Sélectionner un client *</Label>
            <Select value={clientId} onValueChange={setClientId}>
              <SelectTrigger>
                <SelectValue placeholder={clients.length ? "Choisir un client..." : "Aucun client — ajoutez-en un d'abord"} />
              </SelectTrigger>
              <SelectContent>
                {clients.map(c => (
                  <SelectItem key={c.id} value={c.id}>{c.fullName} {c.passportNumber && `· ${c.passportNumber}`}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            {client && (
              <div className="mt-4 p-3 rounded-lg bg-primary-soft text-sm grid grid-cols-2 gap-2">
                <div><span className="text-muted-foreground">Passeport :</span> {client.passportNumber || "—"}</div>
                <div><span className="text-muted-foreground">Nationalité :</span> {client.nationality || "—"}</div>
                <div><span className="text-muted-foreground">Tél :</span> {client.phone || "—"}</div>
                <div><span className="text-muted-foreground">Email :</span> {client.email || "—"}</div>
              </div>
            )}
          </Card>

          <Card className="p-6 shadow-card">
            <h2 className="font-display font-semibold text-lg mb-4">2. Détails du dossier</h2>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label>Type</Label>
                <Select value={type} onValueChange={(v) => setType(v as DossierType)}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="visa">Visa</SelectItem>
                    <SelectItem value="assurance">Assurance</SelectItem>
                    <SelectItem value="billet">Billet</SelectItem>
                    <SelectItem value="autre">Autre</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label>Destination</Label>
                <Input value={destination} onChange={e => setDestination(e.target.value)} placeholder="ex. France" />
              </div>
              <div>
                <Label>Date de départ</Label>
                <Input type="date" value={startDate} onChange={e => setStartDate(e.target.value)} />
              </div>
              <div>
                <Label>Date de retour</Label>
                <Input type="date" value={endDate} onChange={e => setEndDate(e.target.value)} />
              </div>
              {type === "visa" && (
                <div className="col-span-2">
                  <Label>Type de visa</Label>
                  <Input value={visaType} onChange={e => setVisaType(e.target.value)} placeholder="ex. Schengen court séjour" />
                </div>
              )}
              <div className="col-span-2">
                <Label>Montant facture (€)</Label>
                <Input type="number" value={amount} onChange={e => setAmount(e.target.value)} placeholder="0.00" />
              </div>
              <div className="col-span-2">
                <Label>Informations complémentaires</Label>
                <Textarea rows={3} value={notes} onChange={e => setNotes(e.target.value)} />
              </div>
            </div>
          </Card>
        </div>

        <div className="space-y-6">
          <Card className="p-6 shadow-card">
            <h2 className="font-display font-semibold text-lg mb-4">3. Documents à générer</h2>
            <div className="grid grid-cols-2 gap-2">
              {KINDS.map(({ kind, label, icon: Icon }) => {
                const active = selected.includes(kind);
                return (
                  <button
                    key={kind}
                    type="button"
                    onClick={() => toggle(kind)}
                    className={`flex flex-col items-start p-3 rounded-xl border-2 transition-all text-left ${
                      active ? "border-primary bg-primary-soft" : "border-border hover:border-primary/40"
                    }`}
                  >
                    <Icon className={`h-5 w-5 mb-1 ${active ? "text-primary" : "text-muted-foreground"}`} />
                    <span className="text-sm font-medium">{label}</span>
                  </button>
                );
              })}
            </div>
          </Card>

          <Card className="p-6 shadow-card gradient-soft">
            <Sparkles className="h-6 w-6 text-primary mb-2" />
            <h3 className="font-display font-semibold mb-1">Génération automatique</h3>
            <p className="text-sm text-muted-foreground mb-4">
              Tous les documents seront générés en PDF avec votre logo et signature.
            </p>
            <Button onClick={generate} className="w-full gradient-primary shadow-glow" size="lg">
              <Download className="mr-2 h-4 w-4" /> Générer les documents
            </Button>
          </Card>
        </div>
      </div>
    </div>
  );
}
