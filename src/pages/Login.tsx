import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { auth, DEMO_USERS, useAuth } from "@/hooks/use-auth";
import { ArrowRight, Plane, Sparkles, ShieldCheck, Zap } from "lucide-react";
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";

export default function Login() {
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();
  const [name, setName] = useState("");
  const [password, setPassword] = useState("");

  useEffect(() => {
    if (isAuthenticated) navigate("/", { replace: true });
  }, [isAuthenticated, navigate]);

  const welcome = (displayName: string) => {
    toast.success(`Ravi de vous revoir, ${displayName} !`, {
      description: "Votre espace Doc Pilot est prêt. Bonne productivité 🚀",
      duration: 4000,
    });
  };

  const loginDemo = () => {
    auth.login(DEMO_USERS[0]);
    welcome(DEMO_USERS[0].name);
    navigate("/", { replace: true });
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) { toast.error("Veuillez entrer votre nom"); return; }
    auth.login({
      name: trimmed.toUpperCase(),
      role: "Utilisateur",
      email: `${trimmed.toLowerCase().replace(/\s+/g, ".")}@docpilot.app`,
    });
    welcome(trimmed.toUpperCase());
    navigate("/", { replace: true });
  };

  return (
    <div className="min-h-screen w-full flex bg-background">
      {/* Left visual panel */}
      <div className="hidden lg:flex lg:w-1/2 relative overflow-hidden gradient-primary text-primary-foreground p-12 flex-col justify-between">
        <div className="absolute -top-32 -right-32 h-96 w-96 rounded-full bg-white/10 blur-3xl" />
        <div className="absolute -bottom-32 -left-32 h-96 w-96 rounded-full bg-white/10 blur-3xl" />

        <div className="relative flex items-center gap-3">
          <div className="h-11 w-11 rounded-2xl bg-white/15 backdrop-blur flex items-center justify-center">
            <Plane className="h-6 w-6" strokeWidth={2.5} />
          </div>
          <div>
            <div className="font-display font-bold text-xl leading-tight">Doc Pilot</div>
            <div className="text-xs opacity-80">Voyage & Administration</div>
          </div>
        </div>

        <div className="relative">
          <h1 className="font-display font-bold text-4xl leading-tight mb-4">
            Vos documents,<br />en un seul clic.
          </h1>
          <p className="text-lg opacity-90 max-w-md mb-8">
            Générez devis, factures, attestations et confirmations professionnelles en quelques secondes.
          </p>
          <div className="space-y-3 max-w-md">
            {[
              { icon: Zap, text: "Génération PDF instantanée" },
              { icon: ShieldCheck, text: "Données sécurisées sur votre appareil" },
              { icon: Sparkles, text: "Modèles professionnels prêts à l'emploi" },
            ].map(({ icon: Icon, text }) => (
              <div key={text} className="flex items-center gap-3">
                <div className="h-8 w-8 rounded-lg bg-white/15 flex items-center justify-center">
                  <Icon className="h-4 w-4" />
                </div>
                <span className="text-sm">{text}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="relative text-xs opacity-70">
          © {new Date().getFullYear()} Doc Pilot — Tous droits réservés
        </div>
      </div>

      {/* Right login form */}
      <div className="flex-1 flex items-center justify-center p-6 md:p-12">
        <div className="w-full max-w-md">
          <div className="lg:hidden flex items-center gap-3 mb-8">
            <div className="h-10 w-10 rounded-xl gradient-primary shadow-glow flex items-center justify-center">
              <Plane className="h-5 w-5 text-primary-foreground" strokeWidth={2.5} />
            </div>
            <div>
              <div className="font-display font-bold text-lg leading-tight">Doc Pilot</div>
              <div className="text-xs text-muted-foreground">Voyage & Admin</div>
            </div>
          </div>

          <h2 className="font-display font-bold text-3xl mb-2">Bon retour 👋</h2>
          <p className="text-muted-foreground mb-8">Connectez-vous pour accéder à votre espace.</p>

          {/* Demo quick login */}
          <Card className="p-5 shadow-card border-2 border-primary/20 bg-primary-soft/40 mb-6">
            <div className="flex items-center gap-2 text-xs font-semibold text-primary mb-3 uppercase tracking-wider">
              <Sparkles className="h-3.5 w-3.5" /> Connexion démo — un clic
            </div>
            {DEMO_USERS.map(u => (
              <button
                key={u.name}
                onClick={loginDemo}
                className="w-full group flex items-center gap-3 p-3 rounded-xl bg-card hover:bg-card hover:shadow-glow border border-border hover:border-primary transition-all"
              >
                <div className="h-11 w-11 rounded-full gradient-primary flex items-center justify-center text-primary-foreground font-bold">
                  {u.name.split(" ").map(n => n[0]).join("").slice(0, 2)}
                </div>
                <div className="flex-1 text-left">
                  <div className="font-semibold">{u.name}</div>
                  <div className="text-xs text-muted-foreground">{u.role}</div>
                </div>
                <ArrowRight className="h-4 w-4 text-primary opacity-0 group-hover:opacity-100 group-hover:translate-x-1 transition-all" />
              </button>
            ))}
          </Card>

          <div className="relative my-6">
            <div className="absolute inset-0 flex items-center"><div className="w-full border-t" /></div>
            <div className="relative flex justify-center text-xs uppercase">
              <span className="bg-background px-3 text-muted-foreground">ou continuer manuellement</span>
            </div>
          </div>

          <form onSubmit={submit} className="space-y-4">
            <div>
              <Label htmlFor="name">Nom complet</Label>
              <Input
                id="name"
                value={name}
                onChange={e => setName(e.target.value)}
                placeholder="ex. Sokhna Amie"
                autoComplete="name"
              />
            </div>
            <div>
              <Label htmlFor="password">Mot de passe <span className="text-muted-foreground font-normal">(optionnel en mode démo)</span></Label>
              <Input
                id="password"
                type="password"
                value={password}
                onChange={e => setPassword(e.target.value)}
                placeholder="••••••••"
              />
            </div>
            <Button type="submit" className="w-full gradient-primary shadow-glow" size="lg">
              Se connecter <ArrowRight className="ml-2 h-4 w-4" />
            </Button>
          </form>

          <p className="text-xs text-muted-foreground text-center mt-6">
            Mode démo local — vos données restent sur votre appareil.
          </p>
        </div>
      </div>
    </div>
  );
}
