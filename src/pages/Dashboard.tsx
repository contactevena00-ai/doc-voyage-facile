import PageHeader from "@/components/PageHeader";
import { Card } from "@/components/ui/card";
import { useStore } from "@/hooks/use-store";
import { useAuth } from "@/hooks/use-auth";
import {
  FileText, Users, FolderOpen, TrendingUp, ArrowRight,
  UserPlus, FilePlus2, Settings as SettingsIcon, CheckCircle2, Sparkles, Receipt, ShieldCheck, Plane, FileSignature,
  Lock, Zap, Calendar, Award
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Link } from "react-router-dom";
import { format } from "date-fns";
import { fr } from "date-fns/locale";
import { useEffect, useState } from "react";

export default function Dashboard() {
  const { clients, dossiers, documents, settings } = useStore();
  const { user } = useAuth();

  // Salutation contextuelle selon l'heure
  const hour = new Date().getHours();
  const greeting = hour < 6 ? "Bonne nuit" : hour < 12 ? "Bonjour" : hour < 18 ? "Bon après-midi" : "Bonsoir";
  const firstName = user?.name?.split(" ")[0] ?? "";
  const today = format(new Date(), "EEEE d MMMM yyyy", { locale: fr });
  const todayCap = today.charAt(0).toUpperCase() + today.slice(1);

  // Petite animation d'entrée
  const [mounted, setMounted] = useState(false);
  useEffect(() => { setMounted(true); }, []);

  const stats = [
    { label: "Dossiers créés", value: dossiers.length, icon: FolderOpen, color: "text-primary", bg: "bg-primary-soft" },
    { label: "Clients", value: clients.length, icon: Users, color: "text-success", bg: "bg-success/10" },
    { label: "Documents générés", value: documents.length, icon: FileText, color: "text-warning", bg: "bg-warning/10" },
    { label: "Activité (7j)", value: documents.filter(d => Date.now() - new Date(d.createdAt).getTime() < 7*86400000).length, icon: TrendingUp, color: "text-accent-foreground", bg: "bg-accent" },
  ];

  const recent = [...documents].sort((a,b) => +new Date(b.createdAt) - +new Date(a.createdAt)).slice(0, 6);
  const clientById = (id: string) => clients.find(c => c.id === id)?.fullName ?? "Client supprimé";

  // Onboarding steps
  const stepAgency = !!(settings.agencyName && settings.agencyName !== "Mon Agence de Voyage");
  const stepClient = clients.length > 0;
  const stepDocument = documents.length > 0;
  const onboardingDone = stepAgency && stepClient && stepDocument;

  const quickActions = [
    { to: "/nouveau-dossier", label: "Devis", icon: FileSignature, color: "from-blue-500 to-indigo-600" },
    { to: "/nouveau-dossier", label: "Facture", icon: Receipt, color: "from-emerald-500 to-teal-600" },
    { to: "/nouveau-dossier", label: "Assurance", icon: ShieldCheck, color: "from-amber-500 to-orange-600" },
    { to: "/nouveau-dossier", label: "Réservation", icon: Plane, color: "from-fuchsia-500 to-pink-600" },
  ];

  // Prochaine action recommandée
  const nextAction = !stepAgency
    ? { label: "Configurer votre agence", desc: "Ajoutez votre logo et vos coordonnées pour personnaliser vos PDF", to: "/parametres", icon: SettingsIcon }
    : !stepClient
    ? { label: "Ajouter votre premier client", desc: "Enregistrez les informations pour générer plus vite", to: "/clients", icon: UserPlus }
    : !stepDocument
    ? { label: "Créer votre premier document", desc: "Générez un devis ou une facture en moins d'une minute", to: "/nouveau-dossier", icon: FilePlus2 }
    : { label: "Créer un nouveau dossier", desc: "Tout est prêt ! Lancez votre prochaine génération.", to: "/nouveau-dossier", icon: FilePlus2 };

  return (
    <div className={`transition-all duration-500 ${mounted ? "opacity-100 translate-y-0" : "opacity-0 translate-y-2"}`}>
      {/* Bannière de bienvenue */}
      <Card className="relative overflow-hidden p-6 md:p-8 mb-6 border-0 shadow-glow gradient-primary text-primary-foreground">
        {/* Décoration */}
        <div className="absolute -top-16 -right-16 h-64 w-64 rounded-full bg-white/10 blur-3xl" />
        <div className="absolute -bottom-20 -left-10 h-56 w-56 rounded-full bg-white/5 blur-3xl" />

        <div className="relative grid md:grid-cols-[1fr_auto] gap-6 items-center">
          <div>
            <div className="flex items-center gap-2 text-xs font-medium opacity-90 mb-2">
              <Calendar className="h-3.5 w-3.5" />
              <span>{todayCap}</span>
            </div>
            <h1 className="font-display font-bold text-3xl md:text-4xl mb-2 leading-tight">
              {greeting}, {firstName} 👋
            </h1>
            <p className="text-base md:text-lg opacity-95 mb-5 max-w-xl">
              {onboardingDone
                ? "Tout est en ordre. Votre espace est prêt pour gagner du temps aujourd'hui."
                : "Bienvenue sur Doc Pilot. Suivez les étapes ci-dessous, vous serez opérationnel en 2 minutes."}
            </p>

            {/* Badges de confiance */}
            <div className="flex flex-wrap gap-2">
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/15 backdrop-blur-sm text-xs font-medium">
                <Lock className="h-3 w-3" /> Données protégées
              </span>
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/15 backdrop-blur-sm text-xs font-medium">
                <Zap className="h-3 w-3" /> Génération instantanée
              </span>
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/15 backdrop-blur-sm text-xs font-medium">
                <Award className="h-3 w-3" /> PDF professionnels
              </span>
            </div>
          </div>

          {/* CTA prochaine action */}
          <Link
            to={nextAction.to}
            className="group block bg-white/15 hover:bg-white/25 backdrop-blur-sm border border-white/20 rounded-2xl p-5 transition-all min-w-[260px]"
          >
            <div className="flex items-center gap-3 mb-2">
              <div className="h-10 w-10 rounded-xl bg-white/20 flex items-center justify-center">
                <nextAction.icon className="h-5 w-5" />
              </div>
              <div className="text-xs font-semibold uppercase tracking-wide opacity-80">Prochaine étape</div>
            </div>
            <div className="font-semibold text-base mb-1">{nextAction.label}</div>
            <div className="text-xs opacity-85 mb-3">{nextAction.desc}</div>
            <div className="inline-flex items-center text-sm font-semibold">
              C'est parti <ArrowRight className="ml-1 h-4 w-4 group-hover:translate-x-1 transition-transform" />
            </div>
          </Link>
        </div>
      </Card>

      {/* Onboarding */}
      {!onboardingDone && (
        <Card className="p-6 shadow-card mb-6 gradient-soft border-primary/20">
          <div className="flex items-center gap-2 mb-4">
            <Sparkles className="h-5 w-5 text-primary" />
            <h2 className="font-display font-semibold text-lg">Démarrez en 3 étapes</h2>
          </div>
          <div className="grid md:grid-cols-3 gap-4">
            {[
              { done: stepAgency, label: "Configurez votre agence", desc: "Logo, signature, coordonnées", to: "/parametres", icon: SettingsIcon },
              { done: stepClient, label: "Ajoutez un client", desc: "Créez votre premier dossier client", to: "/clients", icon: UserPlus },
              { done: stepDocument, label: "Générez un document", desc: "Devis, facture, attestation...", to: "/nouveau-dossier", icon: FilePlus2 },
            ].map((step, i) => (
              <Link
                key={i}
                to={step.to}
                className={`group p-4 rounded-xl border-2 bg-card transition-all hover:shadow-lg ${
                  step.done ? "border-success/40" : "border-border hover:border-primary"
                }`}
              >
                <div className="flex items-start justify-between mb-3">
                  <div className={`h-10 w-10 rounded-xl flex items-center justify-center ${step.done ? "bg-success/10" : "bg-primary-soft"}`}>
                    {step.done
                      ? <CheckCircle2 className="h-5 w-5 text-success" />
                      : <step.icon className="h-5 w-5 text-primary" />}
                  </div>
                  <span className="text-xs font-bold text-muted-foreground">{i + 1}/3</span>
                </div>
                <div className="font-semibold mb-1">{step.label}</div>
                <div className="text-xs text-muted-foreground mb-2">{step.desc}</div>
                <div className="text-xs font-medium text-primary opacity-0 group-hover:opacity-100 transition-opacity">
                  {step.done ? "Modifier" : "Commencer"} <ArrowRight className="inline h-3 w-3 ml-0.5" />
                </div>
              </Link>
            ))}
          </div>
        </Card>
      )}

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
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

      {/* Quick actions */}
      <Card className="p-6 shadow-card mb-6">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="font-display font-semibold text-lg">Création rapide</h2>
            <p className="text-sm text-muted-foreground">Choisissez un type de document à générer</p>
          </div>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {quickActions.map(a => (
            <Link
              key={a.label}
              to={a.to}
              className="group relative overflow-hidden rounded-xl p-4 border bg-card hover:shadow-lg transition-all"
            >
              <div className={`absolute inset-0 bg-gradient-to-br ${a.color} opacity-0 group-hover:opacity-10 transition-opacity`} />
              <div className={`h-10 w-10 rounded-xl bg-gradient-to-br ${a.color} flex items-center justify-center mb-3 shadow-md`}>
                <a.icon className="h-5 w-5 text-white" />
              </div>
              <div className="font-semibold text-sm">{a.label}</div>
              <div className="text-xs text-muted-foreground mt-0.5">Créer maintenant</div>
            </Link>
          ))}
        </div>
      </Card>

      {/* Recent activity */}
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
