import PageHeader from "@/components/PageHeader";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useStore } from "@/hooks/use-store";
import { store } from "@/lib/storage";
import { buildPdf, downloadPdf } from "@/lib/pdf";
import { Download, Trash2, Search, FileText, Copy, Send } from "lucide-react";
import { useMemo, useState } from "react";
import { format } from "date-fns";
import { fr } from "date-fns/locale";
import { toast } from "sonner";
import { Link } from "react-router-dom";

export default function Documents() {
  const { documents, clients, dossiers, settings } = useStore();
  const [q, setQ] = useState("");

  const list = useMemo(() => {
    const s = q.toLowerCase();
    return documents
      .map(d => ({
        ...d,
        client: clients.find(c => c.id === d.clientId),
        dossier: dossiers.find(x => x.id === d.dossierId),
      }))
      .filter(d => !s || d.client?.fullName.toLowerCase().includes(s) || d.kind.includes(s))
      .sort((a, b) => +new Date(b.createdAt) - +new Date(a.createdAt));
  }, [documents, clients, dossiers, q]);

  const regenerate = (kind: any, clientId: string, dossierId: string) => {
    const client = clients.find(c => c.id === clientId);
    const dossier = dossiers.find(d => d.id === dossierId);
    if (!client || !dossier) { toast.error("Données introuvables"); return; }
    const pdf = buildPdf(kind, client, dossier, settings);
    downloadPdf(pdf, `${kind}_${client.fullName}.pdf`);
  };

  const remove = (id: string) => {
    if (!confirm("Supprimer ce document ?")) return;
    store.saveDocuments(store.getDocuments().filter(d => d.id !== id));
    toast.success("Document supprimé");
  };

  const sendShare = (clientName: string, kind: string) => {
    const msg = encodeURIComponent(`Bonjour ${clientName}, veuillez trouver ci-joint votre ${kind}. Cordialement, ${settings.agencyName}`);
    window.open(`https://wa.me/?text=${msg}`, "_blank");
  };

  return (
    <div>
      <PageHeader title="Documents" description="Tous vos PDF générés" />

      <Card className="p-4 mb-4 shadow-card">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input placeholder="Rechercher par client ou type..." value={q} onChange={e => setQ(e.target.value)} className="pl-9" />
        </div>
      </Card>

      {list.length === 0 ? (
        <Card className="p-16 text-center shadow-card">
          <FileText className="h-12 w-12 mx-auto mb-3 text-muted-foreground/40" />
          <p className="text-muted-foreground mb-4">Aucun document généré pour le moment.</p>
          <Button asChild className="gradient-primary"><Link to="/nouveau-dossier">Créer un dossier</Link></Button>
        </Card>
      ) : (
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
          {list.map(d => (
            <Card key={d.id} className="p-5 shadow-card hover:shadow-lg transition-shadow group">
              <div className="flex items-start justify-between mb-3">
                <div className="h-10 w-10 rounded-xl bg-primary-soft flex items-center justify-center">
                  <FileText className="h-5 w-5 text-primary" />
                </div>
                <span className="text-xs px-2 py-0.5 rounded-full bg-muted capitalize font-medium">{d.kind}</span>
              </div>
              <div className="font-semibold mb-1 truncate">{d.client?.fullName ?? "Client supprimé"}</div>
              <div className="text-xs text-muted-foreground mb-1 capitalize">{d.dossier?.type} · {d.dossier?.destination || "—"}</div>
              <div className="text-xs text-muted-foreground mb-4">{format(new Date(d.createdAt), "dd MMM yyyy 'à' HH:mm", { locale: fr })}</div>
              <div className="flex gap-1">
                <Button size="sm" variant="outline" className="flex-1" onClick={() => regenerate(d.kind, d.clientId, d.dossierId)}>
                  <Download className="h-3.5 w-3.5 mr-1" /> PDF
                </Button>
                {d.dossier && (
                  <Button size="sm" variant="outline" asChild>
                    <Link to={`/nouveau-dossier?dup=${d.dossierId}`}><Copy className="h-3.5 w-3.5" /></Link>
                  </Button>
                )}
                <Button size="sm" variant="outline" onClick={() => sendShare(d.client?.fullName ?? "", d.kind)}>
                  <Send className="h-3.5 w-3.5" />
                </Button>
                <Button size="sm" variant="outline" onClick={() => remove(d.id)}>
                  <Trash2 className="h-3.5 w-3.5 text-destructive" />
                </Button>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
