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
import { DocumentKind, Dossier, DossierType, QuoteLine, Client } from "@/types";
import {
  Sparkles, Download, FileText, FileCheck2, Mail, Receipt, FileSignature,
  ShieldCheck, Plane, Plus, Trash2, ArrowLeft, ArrowRight, Check, UserPlus, Search
} from "lucide-react";
import { useMemo, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { toast } from "sonner";

type DocCard = {
  kind: DocumentKind;
  label: string;
  description: string;
  icon: any;
  color: string;
};

const DOC_CARDS: DocCard[] = [
  { kind: "devis", label: "Devis", description: "Proposition tarifaire détaillée", icon: FileSignature, color: "from-blue-500 to-blue-600" },
  { kind: "facture", label: "Facture", description: "Document comptable officiel", icon: Receipt, color: "from-emerald-500 to-emerald-600" },
  { kind: "assurance", label: "Assurance", description: "Attestation d'assurance voyage", icon: ShieldCheck, color: "from-violet-500 to-violet-600" },
  { kind: "reservation", label: "Réservation", description: "Confirmation de réservation", icon: Plane, color: "from-amber-500 to-amber-600" },
  { kind: "formulaire", label: "Formulaire", description: "Formulaire administratif", icon: FileText, color: "from-rose-500 to-rose-600" },
  { kind: "attestation", label: "Attestation", description: "Attestation officielle", icon: FileCheck2, color: "from-cyan-500 to-cyan-600" },
  { kind: "lettre", label: "Lettre", description: "Lettre type personnalisée", icon: Mail, color: "from-slate-500 to-slate-600" },
];

export default function NewDossier() {
  const { clients, settings, dossiers } = useStore();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const dupId = params.get("dup");
  const preselectKind = params.get("kind") as DocumentKind | null;
  const dupSrc = useMemo(() => dossiers.find(d => d.id === dupId), [dupId, dossiers]);

  // Wizard step
  const [step, setStep] = useState(0); // 0: docs, 1: client, 2: details, 3: confirm

  // Form state
  const [selected, setSelected] = useState<DocumentKind[]>(
    preselectKind ? [preselectKind] : (dupSrc ? ["devis"] : [])
  );
  const [clientId, setClientId] = useState(dupSrc?.clientId ?? "");
  const [clientSearch, setClientSearch] = useState("");
  const [showNewClient, setShowNewClient] = useState(false);

  // Quick new client
  const [ncName, setNcName] = useState("");
  const [ncPhone, setNcPhone] = useState("");
  const [ncEmail, setNcEmail] = useState("");
  const [ncPassport, setNcPassport] = useState("");

  const [type, setType] = useState<DossierType>(dupSrc?.type ?? "visa");
  const [destination, setDestination] = useState(dupSrc?.destination ?? "");
  const [startDate, setStartDate] = useState(dupSrc?.startDate ?? "");
  const [endDate, setEndDate] = useState(dupSrc?.endDate ?? "");
  const [visaType, setVisaType] = useState(dupSrc?.visaType ?? "");
  const [notes, setNotes] = useState(dupSrc?.notes ?? "");
  const [amount, setAmount] = useState<string>(dupSrc?.amount?.toString() ?? "");

  const [quoteLines, setQuoteLines] = useState<QuoteLine[]>(
    dupSrc?.quoteLines ?? [{ description: "", quantity: 1, unitPrice: 0 }]
  );
  const [vatRate, setVatRate] = useState<string>(dupSrc?.vatRate?.toString() ?? "20");
  const [paymentMethod, setPaymentMethod] = useState(dupSrc?.paymentMethod ?? "");
  const [paymentDate, setPaymentDate] = useState(dupSrc?.paymentDate ?? "");
  const [validityDays, setValidityDays] = useState<string>(dupSrc?.validityDays?.toString() ?? "30");

  const [insuranceCompany, setInsuranceCompany] = useState(dupSrc?.insuranceCompany ?? "");
  const [policyNumber, setPolicyNumber] = useState(dupSrc?.policyNumber ?? "");
  const [coverageType, setCoverageType] = useState(dupSrc?.coverageType ?? "Assistance + Annulation");
  const [coverageAmount, setCoverageAmount] = useState<string>(dupSrc?.coverageAmount?.toString() ?? "");
  const [insurancePremium, setInsurancePremium] = useState<string>(dupSrc?.insurancePremium?.toString() ?? "");
  const [insuranceConditions, setInsuranceConditions] = useState(dupSrc?.insuranceConditions ?? "");

  const [bookingReference, setBookingReference] = useState(dupSrc?.bookingReference ?? "");
  const [bookingProvider, setBookingProvider] = useState(dupSrc?.bookingProvider ?? "");
  const [flightDetails, setFlightDetails] = useState(dupSrc?.flightDetails ?? "");
  const [hotelDetails, setHotelDetails] = useState(dupSrc?.hotelDetails ?? "");
  const [participants, setParticipants] = useState(dupSrc?.participants ?? "");

  const client = clients.find(c => c.id === clientId);
  const filteredClients = clients.filter(c =>
    c.fullName.toLowerCase().includes(clientSearch.toLowerCase()) ||
    (c.passportNumber || "").toLowerCase().includes(clientSearch.toLowerCase())
  );

  const showQuoteSection = selected.includes("devis") || selected.includes("facture");
  const showInsurance = selected.includes("assurance");
  const showBooking = selected.includes("reservation");

  const toggle = (k: DocumentKind) => {
    setSelected(s => s.includes(k) ? s.filter(x => x !== k) : [...s, k]);
  };

  const updateLine = (i: number, patch: Partial<QuoteLine>) => {
    setQuoteLines(lines => lines.map((l, idx) => (idx === i ? { ...l, ...patch } : l)));
  };
  const addLine = () => setQuoteLines(l => [...l, { description: "", quantity: 1, unitPrice: 0 }]);
  const removeLine = (i: number) => setQuoteLines(l => l.filter((_, idx) => idx !== i));

  const subtotal = quoteLines.reduce((s, l) => s + (l.quantity || 0) * (l.unitPrice || 0), 0);
  const vatPct = parseFloat(vatRate) || 0;
  const total = subtotal * (1 + vatPct / 100);

  const createQuickClient = () => {
    if (!ncName.trim()) { toast.error("Nom du client requis"); return; }
    const newClient: Client = {
      id: uid(),
      fullName: ncName.trim(),
      birthDate: "",
      passportNumber: ncPassport,
      nationality: "",
      phone: ncPhone,
      email: ncEmail,
      createdAt: new Date().toISOString(),
    };
    store.saveClients([newClient, ...store.getClients()]);
    setClientId(newClient.id);
    setShowNewClient(false);
    setNcName(""); setNcPhone(""); setNcEmail(""); setNcPassport("");
    toast.success("Client ajouté");
  };

  const canNext = () => {
    if (step === 0) return selected.length > 0;
    if (step === 1) return !!clientId;
    if (step === 2) return true;
    return true;
  };

  const next = () => {
    if (!canNext()) {
      if (step === 0) toast.error("Choisissez au moins un document");
      if (step === 1) toast.error("Sélectionnez un client");
      return;
    }
    setStep(s => Math.min(3, s + 1));
  };
  const back = () => setStep(s => Math.max(0, s - 1));

  const generate = () => {
    if (!client) { toast.error("Veuillez sélectionner un client"); setStep(1); return; }
    if (selected.length === 0) { toast.error("Sélectionnez au moins un document"); setStep(0); return; }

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

    toast.success(`✨ ${selected.length} document(s) généré(s) !`);
    navigate("/documents");
  };

  const STEPS = [
    { n: 1, title: "Documents", desc: "Que voulez-vous créer ?" },
    { n: 2, title: "Client", desc: "Pour qui ?" },
    { n: 3, title: "Détails", desc: "Informations du voyage" },
    { n: 4, title: "Génération", desc: "Vérifier & créer" },
  ];

  return (
    <div>
      <PageHeader
        title="Nouveau dossier"
        description="Suivez les étapes pour générer vos documents en quelques clics"
      />

      {/* Stepper */}
      <Card className="p-4 mb-6 shadow-card">
        <div className="flex items-center justify-between gap-2 overflow-x-auto">
          {STEPS.map((s, i) => {
            const done = i < step;
            const active = i === step;
            return (
              <div key={s.n} className="flex items-center gap-3 flex-1 min-w-0">
                <button
                  onClick={() => i < step && setStep(i)}
                  className={`flex items-center gap-3 ${i < step ? "cursor-pointer" : "cursor-default"}`}
                >
                  <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full font-semibold transition-all ${
                    done ? "bg-primary text-primary-foreground" :
                    active ? "gradient-primary text-primary-foreground shadow-glow" :
                    "bg-muted text-muted-foreground"
                  }`}>
                    {done ? <Check className="h-5 w-5" /> : s.n}
                  </div>
                  <div className="hidden md:block text-left">
                    <div className={`text-sm font-semibold ${active ? "text-foreground" : "text-muted-foreground"}`}>{s.title}</div>
                    <div className="text-xs text-muted-foreground">{s.desc}</div>
                  </div>
                </button>
                {i < STEPS.length - 1 && (
                  <div className={`flex-1 h-0.5 rounded ${i < step ? "bg-primary" : "bg-border"}`} />
                )}
              </div>
            );
          })}
        </div>
      </Card>

      {/* Step content */}
      <Card className="p-6 md:p-8 shadow-card mb-6">
        {/* STEP 0 - Documents */}
        {step === 0 && (
          <div>
            <h2 className="font-display font-bold text-2xl mb-2">Quels documents souhaitez-vous générer ?</h2>
            <p className="text-muted-foreground mb-6">Sélectionnez un ou plusieurs documents. Vous pourrez tout générer d'un coup.</p>
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {DOC_CARDS.map(({ kind, label, description, icon: Icon, color }) => {
                const active = selected.includes(kind);
                return (
                  <button
                    key={kind}
                    type="button"
                    onClick={() => toggle(kind)}
                    className={`relative flex flex-col items-start gap-3 p-5 rounded-2xl border-2 transition-all text-left group ${
                      active ? "border-primary bg-primary-soft shadow-glow" : "border-border hover:border-primary/40 hover:shadow-card"
                    }`}
                  >
                    {active && (
                      <div className="absolute top-3 right-3 flex h-6 w-6 items-center justify-center rounded-full bg-primary text-primary-foreground">
                        <Check className="h-4 w-4" />
                      </div>
                    )}
                    <div className={`flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-br ${color} text-white shadow-md`}>
                      <Icon className="h-6 w-6" />
                    </div>
                    <div>
                      <div className="font-semibold">{label}</div>
                      <div className="text-xs text-muted-foreground mt-0.5">{description}</div>
                    </div>
                  </button>
                );
              })}
            </div>
            {selected.length > 0 && (
              <div className="mt-6 p-4 rounded-xl bg-primary-soft text-sm font-medium text-primary">
                ✓ {selected.length} document{selected.length > 1 ? "s" : ""} sélectionné{selected.length > 1 ? "s" : ""}
              </div>
            )}
          </div>
        )}

        {/* STEP 1 - Client */}
        {step === 1 && (
          <div>
            <h2 className="font-display font-bold text-2xl mb-2">Pour quel client ?</h2>
            <p className="text-muted-foreground mb-6">Choisissez un client existant ou créez-en un nouveau.</p>

            {!showNewClient && (
              <>
                <div className="relative mb-4">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    className="pl-10 h-12"
                    placeholder="Rechercher par nom ou n° de passeport..."
                    value={clientSearch}
                    onChange={e => setClientSearch(e.target.value)}
                  />
                </div>

                <button
                  type="button"
                  onClick={() => setShowNewClient(true)}
                  className="w-full flex items-center gap-3 p-4 rounded-xl border-2 border-dashed border-primary/40 hover:border-primary hover:bg-primary-soft transition-all mb-4"
                >
                  <div className="flex h-10 w-10 items-center justify-center rounded-full gradient-primary text-primary-foreground">
                    <UserPlus className="h-5 w-5" />
                  </div>
                  <div className="text-left">
                    <div className="font-semibold">Ajouter un nouveau client</div>
                    <div className="text-xs text-muted-foreground">Création rapide en quelques secondes</div>
                  </div>
                </button>

                <div className="space-y-2 max-h-96 overflow-y-auto">
                  {filteredClients.length === 0 && (
                    <div className="text-center py-8 text-muted-foreground text-sm">
                      {clients.length === 0 ? "Aucun client. Ajoutez-en un ci-dessus." : "Aucun résultat."}
                    </div>
                  )}
                  {filteredClients.map(c => {
                    const active = clientId === c.id;
                    return (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => setClientId(c.id)}
                        className={`w-full flex items-center gap-4 p-4 rounded-xl border-2 transition-all text-left ${
                          active ? "border-primary bg-primary-soft" : "border-border hover:border-primary/40"
                        }`}
                      >
                        <div className={`flex h-11 w-11 items-center justify-center rounded-full font-bold ${
                          active ? "gradient-primary text-primary-foreground" : "bg-muted text-muted-foreground"
                        }`}>
                          {c.fullName.split(" ").map(n => n[0]).slice(0, 2).join("").toUpperCase()}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="font-semibold truncate">{c.fullName}</div>
                          <div className="text-xs text-muted-foreground truncate">
                            {c.passportNumber && `Passeport ${c.passportNumber}`}
                            {c.passportNumber && c.phone && " · "}
                            {c.phone}
                          </div>
                        </div>
                        {active && <Check className="h-5 w-5 text-primary" />}
                      </button>
                    );
                  })}
                </div>
              </>
            )}

            {showNewClient && (
              <div className="space-y-4 max-w-xl">
                <div>
                  <Label>Nom complet *</Label>
                  <Input value={ncName} onChange={e => setNcName(e.target.value)} placeholder="ex. Sokhna Amie Diop" autoFocus />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label>Téléphone</Label>
                    <Input value={ncPhone} onChange={e => setNcPhone(e.target.value)} placeholder="+221 ..." />
                  </div>
                  <div>
                    <Label>Email</Label>
                    <Input type="email" value={ncEmail} onChange={e => setNcEmail(e.target.value)} />
                  </div>
                </div>
                <div>
                  <Label>N° de passeport</Label>
                  <Input value={ncPassport} onChange={e => setNcPassport(e.target.value)} />
                </div>
                <div className="flex gap-2">
                  <Button onClick={createQuickClient} className="gradient-primary">
                    <Check className="mr-2 h-4 w-4" /> Enregistrer
                  </Button>
                  <Button variant="outline" onClick={() => setShowNewClient(false)}>Annuler</Button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* STEP 2 - Details */}
        {step === 2 && (
          <div className="space-y-6">
            <div>
              <h2 className="font-display font-bold text-2xl mb-2">Détails du voyage</h2>
              <p className="text-muted-foreground">Renseignez les informations principales. Les champs sont adaptés à vos documents.</p>
            </div>

            <div className="grid md:grid-cols-2 gap-4">
              <div>
                <Label>Type de dossier</Label>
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
                <div className="md:col-span-2">
                  <Label>Type de visa</Label>
                  <Input value={visaType} onChange={e => setVisaType(e.target.value)} placeholder="ex. Schengen court séjour" />
                </div>
              )}
              {!showQuoteSection && (
                <div className="md:col-span-2">
                  <Label>Montant indicatif (€)</Label>
                  <Input type="number" value={amount} onChange={e => setAmount(e.target.value)} placeholder="0.00" />
                </div>
              )}
              <div className="md:col-span-2">
                <Label>Notes (optionnel)</Label>
                <Textarea rows={2} value={notes} onChange={e => setNotes(e.target.value)} />
              </div>
            </div>

            {showQuoteSection && (
              <div className="p-5 rounded-xl border bg-muted/30">
                <h3 className="font-semibold mb-4 flex items-center gap-2">
                  <FileSignature className="h-4 w-4 text-primary" /> Prestations (Devis / Facture)
                </h3>
                <div className="space-y-2">
                  {quoteLines.map((l, i) => (
                    <div key={i} className="grid grid-cols-12 gap-2 items-end">
                      <div className="col-span-12 md:col-span-6">
                        {i === 0 && <Label className="text-xs">Description</Label>}
                        <Input value={l.description} onChange={e => updateLine(i, { description: e.target.value })} placeholder="ex. Billet d'avion A/R" />
                      </div>
                      <div className="col-span-3 md:col-span-2">
                        {i === 0 && <Label className="text-xs">Qté</Label>}
                        <Input type="number" value={l.quantity} onChange={e => updateLine(i, { quantity: parseFloat(e.target.value) || 0 })} />
                      </div>
                      <div className="col-span-7 md:col-span-3">
                        {i === 0 && <Label className="text-xs">Prix unit. (€)</Label>}
                        <Input type="number" step="0.01" value={l.unitPrice} onChange={e => updateLine(i, { unitPrice: parseFloat(e.target.value) || 0 })} />
                      </div>
                      <div className="col-span-2 md:col-span-1">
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
                <div className="grid grid-cols-3 gap-4 mt-4 pt-4 border-t">
                  <div>
                    <Label>TVA (%)</Label>
                    <Input type="number" value={vatRate} onChange={e => setVatRate(e.target.value)} />
                  </div>
                  <div>
                    <Label>Validité (jours)</Label>
                    <Input type="number" value={validityDays} onChange={e => setValidityDays(e.target.value)} />
                  </div>
                  <div className="text-right self-end">
                    <div className="text-xs text-muted-foreground">Total TTC</div>
                    <div className="text-2xl font-bold text-primary">{total.toFixed(2)} €</div>
                  </div>
                </div>
                {selected.includes("facture") && (
                  <div className="grid grid-cols-2 gap-4 mt-4 pt-4 border-t">
                    <div>
                      <Label>Mode de paiement</Label>
                      <Input value={paymentMethod} onChange={e => setPaymentMethod(e.target.value)} placeholder="Virement, CB..." />
                    </div>
                    <div>
                      <Label>Date de paiement</Label>
                      <Input type="date" value={paymentDate} onChange={e => setPaymentDate(e.target.value)} />
                    </div>
                  </div>
                )}
              </div>
            )}

            {showInsurance && (
              <div className="p-5 rounded-xl border bg-muted/30">
                <h3 className="font-semibold mb-4 flex items-center gap-2">
                  <ShieldCheck className="h-4 w-4 text-primary" /> Assurance voyage
                </h3>
                <div className="grid md:grid-cols-2 gap-4">
                  <div>
                    <Label>Compagnie</Label>
                    <Input value={insuranceCompany} onChange={e => setInsuranceCompany(e.target.value)} placeholder="ex. AXA Assistance" />
                  </div>
                  <div>
                    <Label>N° de police</Label>
                    <Input value={policyNumber} onChange={e => setPolicyNumber(e.target.value)} />
                  </div>
                  <div>
                    <Label>Type de couverture</Label>
                    <Input value={coverageType} onChange={e => setCoverageType(e.target.value)} />
                  </div>
                  <div>
                    <Label>Montant garanti (€)</Label>
                    <Input type="number" value={coverageAmount} onChange={e => setCoverageAmount(e.target.value)} />
                  </div>
                  <div>
                    <Label>Prime (€)</Label>
                    <Input type="number" step="0.01" value={insurancePremium} onChange={e => setInsurancePremium(e.target.value)} />
                  </div>
                  <div className="md:col-span-2">
                    <Label>Conditions</Label>
                    <Textarea rows={2} value={insuranceConditions} onChange={e => setInsuranceConditions(e.target.value)} />
                  </div>
                </div>
              </div>
            )}

            {showBooking && (
              <div className="p-5 rounded-xl border bg-muted/30">
                <h3 className="font-semibold mb-4 flex items-center gap-2">
                  <Plane className="h-4 w-4 text-primary" /> Réservation
                </h3>
                <div className="grid md:grid-cols-2 gap-4">
                  <div>
                    <Label>Référence</Label>
                    <Input value={bookingReference} onChange={e => setBookingReference(e.target.value)} placeholder="ex. ABC123" />
                  </div>
                  <div>
                    <Label>Prestataire</Label>
                    <Input value={bookingProvider} onChange={e => setBookingProvider(e.target.value)} placeholder="Compagnie, hôtel..." />
                  </div>
                  <div className="md:col-span-2">
                    <Label>Vols</Label>
                    <Textarea rows={2} value={flightDetails} onChange={e => setFlightDetails(e.target.value)} placeholder="ex. AF123 — Paris → Tunis 12/05 10:30" />
                  </div>
                  <div className="md:col-span-2">
                    <Label>Hébergement</Label>
                    <Textarea rows={2} value={hotelDetails} onChange={e => setHotelDetails(e.target.value)} />
                  </div>
                  <div className="md:col-span-2">
                    <Label>Participants</Label>
                    <Textarea rows={2} value={participants} onChange={e => setParticipants(e.target.value)} placeholder="Un voyageur par ligne" />
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* STEP 3 - Confirm */}
        {step === 3 && (
          <div>
            <div className="flex flex-col items-center text-center mb-8">
              <div className="flex h-16 w-16 items-center justify-center rounded-2xl gradient-primary shadow-glow mb-4">
                <Sparkles className="h-8 w-8 text-primary-foreground" />
              </div>
              <h2 className="font-display font-bold text-2xl mb-2">Tout est prêt !</h2>
              <p className="text-muted-foreground">Vérifiez le récapitulatif puis lancez la génération.</p>
            </div>

            <div className="grid md:grid-cols-2 gap-4 mb-6">
              <div className="p-4 rounded-xl border">
                <div className="text-xs uppercase tracking-wide text-muted-foreground mb-1">Client</div>
                <div className="font-semibold">{client?.fullName || "—"}</div>
                {client?.passportNumber && <div className="text-sm text-muted-foreground">Passeport : {client.passportNumber}</div>}
              </div>
              <div className="p-4 rounded-xl border">
                <div className="text-xs uppercase tracking-wide text-muted-foreground mb-1">Voyage</div>
                <div className="font-semibold">{destination || "—"}</div>
                <div className="text-sm text-muted-foreground">
                  {startDate || "?"} → {endDate || "?"}
                </div>
              </div>
              {showQuoteSection && (
                <div className="p-4 rounded-xl border md:col-span-2 bg-primary-soft">
                  <div className="text-xs uppercase tracking-wide text-muted-foreground mb-1">Total TTC</div>
                  <div className="text-2xl font-bold text-primary">{total.toFixed(2)} €</div>
                </div>
              )}
              <div className="p-4 rounded-xl border md:col-span-2">
                <div className="text-xs uppercase tracking-wide text-muted-foreground mb-2">Documents à générer ({selected.length})</div>
                <div className="flex flex-wrap gap-2">
                  {selected.map(k => {
                    const card = DOC_CARDS.find(c => c.kind === k);
                    if (!card) return null;
                    const Icon = card.icon;
                    return (
                      <span key={k} className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-muted text-sm font-medium">
                        <Icon className="h-3.5 w-3.5" /> {card.label}
                      </span>
                    );
                  })}
                </div>
              </div>
            </div>

            <Button onClick={generate} size="lg" className="w-full gradient-primary shadow-glow text-base h-14">
              <Download className="mr-2 h-5 w-5" /> Générer {selected.length} document{selected.length > 1 ? "s" : ""} en PDF
            </Button>
          </div>
        )}
      </Card>

      {/* Navigation */}
      <div className="flex items-center justify-between gap-3">
        <Button variant="outline" onClick={back} disabled={step === 0}>
          <ArrowLeft className="mr-2 h-4 w-4" /> Précédent
        </Button>
        <div className="text-sm text-muted-foreground">
          Étape {step + 1} sur {STEPS.length}
        </div>
        {step < 3 ? (
          <Button onClick={next} className="gradient-primary">
            Suivant <ArrowRight className="ml-2 h-4 w-4" />
          </Button>
        ) : (
          <Button onClick={generate} className="gradient-primary shadow-glow">
            <Sparkles className="mr-2 h-4 w-4" /> Générer
          </Button>
        )}
      </div>
    </div>
  );
}
