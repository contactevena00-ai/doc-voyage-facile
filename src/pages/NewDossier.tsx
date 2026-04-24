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
import { DocumentKind, Dossier, DossierType, QuoteLine } from "@/types";
import { Sparkles, Download, FileText, FileCheck2, Mail, Receipt, FileSignature, ShieldCheck, Plane, Plus, Trash2 } from "lucide-react";
import { useMemo, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { toast } from "sonner";

const KINDS: { kind: DocumentKind; label: string; icon: any }[] = [
  { kind: "formulaire", label: "Formulaire", icon: FileText },
  { kind: "attestation", label: "Attestation", icon: FileCheck2 },
  { kind: "lettre", label: "Lettre", icon: Mail },
  { kind: "devis", label: "Devis", icon: FileSignature },
  { kind: "facture", label: "Facture", icon: Receipt },
  { kind: "assurance", label: "Assurance", icon: ShieldCheck },
  { kind: "reservation", label: "Réservation", icon: Plane },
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
  const [selected, setSelected] = useState<DocumentKind[]>(["formulaire", "devis", "facture"]);

  // Devis / Facture
  const [quoteLines, setQuoteLines] = useState<QuoteLine[]>(
    dupSrc?.quoteLines ?? [{ description: "", quantity: 1, unitPrice: 0 }]
  );
  const [vatRate, setVatRate] = useState<string>(dupSrc?.vatRate?.toString() ?? "20");
  const [paymentMethod, setPaymentMethod] = useState(dupSrc?.paymentMethod ?? "");
  const [paymentDate, setPaymentDate] = useState(dupSrc?.paymentDate ?? "");
  const [validityDays, setValidityDays] = useState<string>(dupSrc?.validityDays?.toString() ?? "30");

  // Assurance
  const [insuranceCompany, setInsuranceCompany] = useState(dupSrc?.insuranceCompany ?? "");
  const [policyNumber, setPolicyNumber] = useState(dupSrc?.policyNumber ?? "");
  const [coverageType, setCoverageType] = useState(dupSrc?.coverageType ?? "Assistance + Annulation");
  const [coverageAmount, setCoverageAmount] = useState<string>(dupSrc?.coverageAmount?.toString() ?? "");
  const [insurancePremium, setInsurancePremium] = useState<string>(dupSrc?.insurancePremium?.toString() ?? "");
  const [insuranceConditions, setInsuranceConditions] = useState(dupSrc?.insuranceConditions ?? "");

  // Réservation
  const [bookingReference, setBookingReference] = useState(dupSrc?.bookingReference ?? "");
  const [bookingProvider, setBookingProvider] = useState(dupSrc?.bookingProvider ?? "");
  const [flightDetails, setFlightDetails] = useState(dupSrc?.flightDetails ?? "");
  const [hotelDetails, setHotelDetails] = useState(dupSrc?.hotelDetails ?? "");
  const [participants, setParticipants] = useState(dupSrc?.participants ?? "");

  const client = clients.find(c => c.id === clientId);

  const toggle = (k: DocumentKind) => {
    setSelected(s => s.includes(k) ? s.filter(x => x !== k) : [...s, k]);
  };

  const showQuoteSection = selected.includes("devis") || selected.includes("facture");
  const showInsurance = selected.includes("assurance");
  const showBooking = selected.includes("reservation");

  const updateLine = (i: number, patch: Partial<QuoteLine>) => {
    setQuoteLines(lines => lines.map((l, idx) => (idx === i ? { ...l, ...patch } : l)));
  };
  const addLine = () => setQuoteLines(l => [...l, { description: "", quantity: 1, unitPrice: 0 }]);
  const removeLine = (i: number) => setQuoteLines(l => l.filter((_, idx) => idx !== i));

  const subtotal = quoteLines.reduce((s, l) => s + (l.quantity || 0) * (l.unitPrice || 0), 0);
  const vatPct = parseFloat(vatRate) || 0;
  const total = subtotal * (1 + vatPct / 100);

  const generate = () => {
    if (!client) { toast.error("Veuillez sélectionner un client"); return; }
    if (selected.length === 0) { toast.error("Sélectionnez au moins un document"); return; }

    const cleanedLines = quoteLines.filter(l => l.description.trim());
    const computedAmount = cleanedLines.length
      ? cleanedLines.reduce((s, l) => s + l.quantity * l.unitPrice, 0) * (1 + vatPct / 100)
      : amount ? parseFloat(amount) : undefined;

    const dossier: Dossier = {
      id: uid(),
      clientId,
      type,
      destination,
      startDate,
      endDate,
      visaType: visaType || undefined,
      notes: notes || undefined,
      amount: computedAmount,
      createdAt: new Date().toISOString(),
      quoteLines: cleanedLines.length ? cleanedLines : undefined,
      vatRate: vatPct,
      paymentMethod: paymentMethod || undefined,
      paymentDate: paymentDate || undefined,
      validityDays: parseInt(validityDays) || undefined,
      insuranceCompany: insuranceCompany || undefined,
      policyNumber: policyNumber || undefined,
      coverageType: coverageType || undefined,
      coverageAmount: coverageAmount ? parseFloat(coverageAmount) : undefined,
      insurancePremium: insurancePremium ? parseFloat(insurancePremium) : undefined,
      insuranceConditions: insuranceConditions || undefined,
      bookingReference: bookingReference || undefined,
      bookingProvider: bookingProvider || undefined,
      flightDetails: flightDetails || undefined,
      hotelDetails: hotelDetails || undefined,
      participants: participants || undefined,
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
                <Label>Montant indicatif (€) — utilisé si pas de lignes de devis</Label>
                <Input type="number" value={amount} onChange={e => setAmount(e.target.value)} placeholder="0.00" />
              </div>
              <div className="col-span-2">
                <Label>Informations complémentaires</Label>
                <Textarea rows={3} value={notes} onChange={e => setNotes(e.target.value)} />
              </div>
            </div>
          </Card>

          {showQuoteSection && (
            <Card className="p-6 shadow-card">
              <h2 className="font-display font-semibold text-lg mb-4 flex items-center gap-2">
                <FileSignature className="h-5 w-5 text-primary" /> Devis / Facture — Prestations
              </h2>
              <div className="space-y-2">
                {quoteLines.map((l, i) => (
                  <div key={i} className="grid grid-cols-12 gap-2 items-end">
                    <div className="col-span-6">
                      {i === 0 && <Label className="text-xs">Description</Label>}
                      <Input value={l.description} onChange={e => updateLine(i, { description: e.target.value })} placeholder="ex. Billet d'avion A/R" />
                    </div>
                    <div className="col-span-2">
                      {i === 0 && <Label className="text-xs">Qté</Label>}
                      <Input type="number" value={l.quantity} onChange={e => updateLine(i, { quantity: parseFloat(e.target.value) || 0 })} />
                    </div>
                    <div className="col-span-3">
                      {i === 0 && <Label className="text-xs">Prix unitaire (€)</Label>}
                      <Input type="number" step="0.01" value={l.unitPrice} onChange={e => updateLine(i, { unitPrice: parseFloat(e.target.value) || 0 })} />
                    </div>
                    <div className="col-span-1">
                      <Button type="button" variant="ghost" size="icon" onClick={() => removeLine(i)} disabled={quoteLines.length === 1}>
                        <Trash2 className="h-4 w-4 text-destructive" />
                      </Button>
                    </div>
                  </div>
                ))}
                <Button type="button" variant="outline" size="sm" onClick={addLine}>
                  <Plus className="h-3.5 w-3.5 mr-1" /> Ajouter une ligne
                </Button>
              </div>

              <div className="grid grid-cols-3 gap-4 mt-6 pt-4 border-t">
                <div>
                  <Label>TVA (%)</Label>
                  <Input type="number" value={vatRate} onChange={e => setVatRate(e.target.value)} />
                </div>
                <div>
                  <Label>Validité devis (jours)</Label>
                  <Input type="number" value={validityDays} onChange={e => setValidityDays(e.target.value)} />
                </div>
                <div className="text-right self-end">
                  <div className="text-xs text-muted-foreground">Total TTC</div>
                  <div className="text-xl font-bold text-primary">{total.toFixed(2)} €</div>
                </div>
              </div>

              {selected.includes("facture") && (
                <div className="grid grid-cols-2 gap-4 mt-4 pt-4 border-t">
                  <div>
                    <Label>Mode de paiement</Label>
                    <Input value={paymentMethod} onChange={e => setPaymentMethod(e.target.value)} placeholder="Virement, CB, Espèces..." />
                  </div>
                  <div>
                    <Label>Date de paiement</Label>
                    <Input type="date" value={paymentDate} onChange={e => setPaymentDate(e.target.value)} />
                  </div>
                </div>
              )}
            </Card>
          )}

          {showInsurance && (
            <Card className="p-6 shadow-card">
              <h2 className="font-display font-semibold text-lg mb-4 flex items-center gap-2">
                <ShieldCheck className="h-5 w-5 text-primary" /> Assurance voyage
              </h2>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label>Compagnie d'assurance</Label>
                  <Input value={insuranceCompany} onChange={e => setInsuranceCompany(e.target.value)} placeholder="ex. AXA Assistance" />
                </div>
                <div>
                  <Label>N° de police</Label>
                  <Input value={policyNumber} onChange={e => setPolicyNumber(e.target.value)} />
                </div>
                <div>
                  <Label>Type de couverture</Label>
                  <Input value={coverageType} onChange={e => setCoverageType(e.target.value)} placeholder="Assistance, Annulation, Multirisque" />
                </div>
                <div>
                  <Label>Montant garanti (€)</Label>
                  <Input type="number" value={coverageAmount} onChange={e => setCoverageAmount(e.target.value)} />
                </div>
                <div>
                  <Label>Prime d'assurance (€)</Label>
                  <Input type="number" step="0.01" value={insurancePremium} onChange={e => setInsurancePremium(e.target.value)} />
                </div>
                <div className="col-span-2">
                  <Label>Conditions particulières</Label>
                  <Textarea rows={3} value={insuranceConditions} onChange={e => setInsuranceConditions(e.target.value)} />
                </div>
              </div>
            </Card>
          )}

          {showBooking && (
            <Card className="p-6 shadow-card">
              <h2 className="font-display font-semibold text-lg mb-4 flex items-center gap-2">
                <Plane className="h-5 w-5 text-primary" /> Confirmation de réservation
              </h2>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label>Référence de réservation</Label>
                  <Input value={bookingReference} onChange={e => setBookingReference(e.target.value)} placeholder="ex. ABC123" />
                </div>
                <div>
                  <Label>Prestataire</Label>
                  <Input value={bookingProvider} onChange={e => setBookingProvider(e.target.value)} placeholder="Compagnie, hôtel, T.O..." />
                </div>
                <div className="col-span-2">
                  <Label>Détails des vols</Label>
                  <Textarea rows={3} value={flightDetails} onChange={e => setFlightDetails(e.target.value)} placeholder="ex. AF123 — Paris CDG → Tunis 12/05/2025 10:30 → 12:50" />
                </div>
                <div className="col-span-2">
                  <Label>Détails de l'hébergement</Label>
                  <Textarea rows={3} value={hotelDetails} onChange={e => setHotelDetails(e.target.value)} placeholder="ex. Hôtel Royal 5* — Chambre double — 7 nuits en demi-pension" />
                </div>
                <div className="col-span-2">
                  <Label>Participants</Label>
                  <Textarea rows={2} value={participants} onChange={e => setParticipants(e.target.value)} placeholder="Liste des voyageurs (un par ligne)" />
                </div>
              </div>
            </Card>
          )}
        </div>

        <div className="space-y-6">
          <Card className="p-6 shadow-card sticky top-4">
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
