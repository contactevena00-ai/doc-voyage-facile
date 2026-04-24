import PageHeader from "@/components/PageHeader";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useStore } from "@/hooks/use-store";
import { store } from "@/lib/storage";
import { Upload, Save } from "lucide-react";
import { useState, ChangeEvent } from "react";
import { toast } from "sonner";
import { AgencySettings } from "@/types";

export default function Settings() {
  const { settings } = useStore();
  const [form, setForm] = useState<AgencySettings>(settings);

  const handleFile = (e: ChangeEvent<HTMLInputElement>, key: "logoDataUrl" | "signatureDataUrl") => {
    const f = e.target.files?.[0];
    if (!f) return;
    const reader = new FileReader();
    reader.onload = () => setForm(prev => ({ ...prev, [key]: reader.result as string }));
    reader.readAsDataURL(f);
  };

  const save = () => {
    store.saveSettings(form);
    toast.success("Paramètres enregistrés");
  };

  return (
    <div className="max-w-4xl">
      <PageHeader title="Paramètres" description="Configurez votre agence et la personnalisation des documents" />

      <div className="space-y-6">
        <Card className="p-6 shadow-card">
          <h2 className="font-display font-semibold text-lg mb-4">Informations de l'agence</h2>
          <div className="grid md:grid-cols-2 gap-4">
            <div className="md:col-span-2">
              <Label>Nom de l'agence</Label>
              <Input value={form.agencyName} onChange={e => setForm({ ...form, agencyName: e.target.value })} />
            </div>
            <div className="md:col-span-2">
              <Label>Adresse</Label>
              <Input value={form.address} onChange={e => setForm({ ...form, address: e.target.value })} />
            </div>
            <div>
              <Label>Téléphone</Label>
              <Input value={form.phone} onChange={e => setForm({ ...form, phone: e.target.value })} />
            </div>
            <div>
              <Label>Email</Label>
              <Input type="email" value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} />
            </div>
            <div className="md:col-span-2">
              <Label>Site web</Label>
              <Input value={form.website} onChange={e => setForm({ ...form, website: e.target.value })} />
            </div>
          </div>
        </Card>

        <Card className="p-6 shadow-card">
          <h2 className="font-display font-semibold text-lg mb-4">Identité visuelle</h2>
          <div className="grid md:grid-cols-2 gap-6">
            <div>
              <Label className="mb-2 block">Logo</Label>
              <div className="border-2 border-dashed rounded-xl p-4 text-center">
                {form.logoDataUrl ? (
                  <img src={form.logoDataUrl} alt="Logo" className="h-24 mx-auto object-contain mb-3" />
                ) : (
                  <Upload className="h-10 w-10 mx-auto text-muted-foreground/40 mb-2" />
                )}
                <Input type="file" accept="image/*" onChange={e => handleFile(e, "logoDataUrl")} />
              </div>
            </div>
            <div>
              <Label className="mb-2 block">Signature</Label>
              <div className="border-2 border-dashed rounded-xl p-4 text-center">
                {form.signatureDataUrl ? (
                  <img src={form.signatureDataUrl} alt="Signature" className="h-24 mx-auto object-contain mb-3" />
                ) : (
                  <Upload className="h-10 w-10 mx-auto text-muted-foreground/40 mb-2" />
                )}
                <Input type="file" accept="image/*" onChange={e => handleFile(e, "signatureDataUrl")} />
              </div>
            </div>
            <div className="md:col-span-2">
              <Label>Nom du signataire</Label>
              <Input value={form.signatoryName} onChange={e => setForm({ ...form, signatoryName: e.target.value })} placeholder="ex. Mr. Dupont — Directeur" />
            </div>
          </div>
        </Card>

        <div className="flex justify-end">
          <Button onClick={save} className="gradient-primary shadow-glow" size="lg">
            <Save className="mr-2 h-4 w-4" /> Enregistrer les paramètres
          </Button>
        </div>
      </div>
    </div>
  );
}
