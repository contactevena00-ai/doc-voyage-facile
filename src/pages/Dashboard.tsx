import PageHeader from "@/components/PageHeader";
import { Card } from "@/components/ui/card";
import { useStore } from "@/hooks/use-store";
import { FileText, Users, FolderOpen, TrendingUp, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Link } from "react-router-dom";
import { format } from "date-fns";
import { fr } from "date-fns/locale";

export default function Dashboard() {
  const { clients, dossiers, documents } = useStore();

  const stats = [
    { label: "Dossiers créés", value: dossiers.length, icon: FolderOpen, color: "text-primary", bg: "bg-primary-soft" },
    { label: "Clients", value: clients.length, icon: Users, color: "text-success", bg: "bg-success/10" },
    { label: "Documents générés", value: documents.length, icon: FileText, color: "text-warning", bg: "bg-warning/10" },
    { label: "Activité (7j)", value: documents.filter(d => Date.now() - new Date(d.createdAt).getTime() < 7*86400000).length, icon: TrendingUp, color: "text-accent-foreground", bg: "bg-accent" },
  ];

  const recent = [...documents].sort((a,b) => +new Date(b.createdAt) - +new Date(a.createdAt)).slice(0, 6);
  const clientById = (id: string) => clients.find(c => c.id === id)?.fullName ?? "Client supprimé";

  return (
    <div>
      <PageHeader
        title="Tableau de bord"
        description="Aperçu de votre activité"
        actions={
          <Button asChild className="gradient-primary shadow-glow">
            <Link to="/nouveau-dossier">
              Nouveau dossier <ArrowRight className="ml-2 h-4 w-4" />
            </Link>
          </Button>
        }
      />

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        {stats.map((s) => (
          <Card key={s.label} className="p-5 shadow-card border-border/60 hover:shadow-lg transition-shadow">
            <div className="flex items-center justify-between mb-3">
              <div className={`h-10 w-10 rounded-xl ${s.bg} flex items-center justify-center`}>
                <s.icon className={`h-5 w-5 ${s.color}`} />
              </div>
            </div>
            <div className="font-display font-bold text-3xl">{s.value}</div>
            <div className="text-sm text-muted-foreground mt-1">{s.label}</div>
          </Card>
        ))}
      </div>

      <Card className="p-6 shadow-card">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="font-display font-semibold text-lg">Activité récente</h2>
            <p className="text-sm text-muted-foreground">Derniers documents générés</p>
          </div>
          <Button variant="ghost" size="sm" asChild>
            <Link to="/documents">Tout voir <ArrowRight className="ml-1 h-3 w-3" /></Link>
          </Button>
        </div>
        {recent.length === 0 ? (
          <div className="text-center py-12 text-muted-foreground">
            <FileText className="h-10 w-10 mx-auto mb-3 opacity-30" />
            <p>Aucun document pour le moment.</p>
            <Button asChild variant="link" className="mt-2">
              <Link to="/nouveau-dossier">Créer votre premier dossier</Link>
            </Button>
          </div>
        ) : (
          <div className="divide-y">
            {recent.map((d) => (
              <div key={d.id} className="flex items-center justify-between py-3">
                <div className="flex items-center gap-3">
                  <div className="h-9 w-9 rounded-lg bg-primary-soft flex items-center justify-center">
                    <FileText className="h-4 w-4 text-primary" />
                  </div>
                  <div>
                    <div className="font-medium capitalize">{d.kind} · {clientById(d.clientId)}</div>
                    <div className="text-xs text-muted-foreground">{format(new Date(d.createdAt), "dd MMM yyyy 'à' HH:mm", { locale: fr })}</div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}
