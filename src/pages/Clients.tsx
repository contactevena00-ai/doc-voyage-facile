import PageHeader from "@/components/PageHeader";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from "@/components/ui/dialog";
import { useStore } from "@/hooks/use-store";
import { store, uid } from "@/lib/storage";
import { Client } from "@/types";
import { Plus, Search, Pencil, Trash2, User } from "lucide-react";
import { useMemo, useState } from "react";
import { toast } from "sonner";

const empty: Omit<Client, "id" | "createdAt"> = {
  fullName: "", birthDate: "", passportNumber: "", nationality: "", phone: "", email: "",
};

export default function Clients() {
  const { clients, dossiers } = useStore();
  const [search, setSearch] = useState("");
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Client | null>(null);
  const [form, setForm] = useState(empty);

  const filtered = useMemo(() => {
    const q = search.toLowerCase();
    return clients.filter(c =>
      c.fullName.toLowerCase().includes(q) ||
      c.email.toLowerCase().includes(q) ||
      c.passportNumber.toLowerCase().includes(q)
    );
  }, [clients, search]);

  const openNew = () => { setEditing(null); setForm(empty); setOpen(true); };
  const openEdit = (c: Client) => { setEditing(c); setForm(c); setOpen(true); };

  const save = () => {
    if (!form.fullName.trim()) { toast.error("Le nom complet est requis"); return; }
    const list = store.getClients();
    if (editing) {
      store.saveClients(list.map(c => c.id === editing.id ? { ...editing, ...form } : c));
      toast.success("Client mis à jour");
    } else {
      store.saveClients([{ ...form, id: uid(), createdAt: new Date().toISOString() }, ...list]);
      toast.success("Client ajouté");
    }
    setOpen(false);
  };

  const remove = (c: Client) => {
    if (!confirm(`Supprimer ${c.fullName} ?`)) return;
    store.saveClients(store.getClients().filter(x => x.id !== c.id));
    toast.success("Client supprimé");
  };

  return (
    <div>
      <PageHeader
        title="Clients"
        description="Gérez votre base clients"
        actions={
          <Button onClick={openNew} className="gradient-primary shadow-glow">
            <Plus className="mr-2 h-4 w-4" /> Nouveau client
          </Button>
        }
      />

      <Card className="p-4 mb-4 shadow-card">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Rechercher par nom, email ou passeport..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="pl-9"
          />
        </div>
      </Card>

      <Card className="shadow-card overflow-hidden">
        {filtered.length === 0 ? (
          <div className="text-center py-16 text-muted-foreground">
            <User className="h-10 w-10 mx-auto mb-3 opacity-30" />
            <p>Aucun client trouvé.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-muted/50 text-xs uppercase text-muted-foreground">
                <tr>
                  <th className="text-left px-4 py-3 font-semibold">Nom</th>
                  <th className="text-left px-4 py-3 font-semibold">Passeport</th>
                  <th className="text-left px-4 py-3 font-semibold">Nationalité</th>
                  <th className="text-left px-4 py-3 font-semibold">Contact</th>
                  <th className="text-left px-4 py-3 font-semibold">Dossiers</th>
                  <th className="text-right px-4 py-3 font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {filtered.map(c => (
                  <tr key={c.id} className="hover:bg-muted/30">
                    <td className="px-4 py-3 font-medium">{c.fullName}</td>
                    <td className="px-4 py-3 text-muted-foreground">{c.passportNumber || "—"}</td>
                    <td className="px-4 py-3 text-muted-foreground">{c.nationality || "—"}</td>
                    <td className="px-4 py-3 text-muted-foreground">
                      <div>{c.email || "—"}</div>
                      <div className="text-xs">{c.phone}</div>
                    </td>
                    <td className="px-4 py-3">
                      <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-primary-soft text-primary text-xs font-semibold">
                        {dossiers.filter(d => d.clientId === c.id).length}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <Button size="sm" variant="ghost" onClick={() => openEdit(c)}>
                        <Pencil className="h-4 w-4" />
                      </Button>
                      <Button size="sm" variant="ghost" onClick={() => remove(c)}>
                        <Trash2 className="h-4 w-4 text-destructive" />
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>{editing ? "Modifier le client" : "Nouveau client"}</DialogTitle>
          </DialogHeader>
          <div className="grid grid-cols-2 gap-4">
            <div className="col-span-2">
              <Label>Nom complet *</Label>
              <Input value={form.fullName} onChange={e => setForm({ ...form, fullName: e.target.value })} />
            </div>
            <div>
              <Label>Date de naissance</Label>
              <Input type="date" value={form.birthDate} onChange={e => setForm({ ...form, birthDate: e.target.value })} />
            </div>
            <div>
              <Label>N° de passeport</Label>
              <Input value={form.passportNumber} onChange={e => setForm({ ...form, passportNumber: e.target.value })} />
            </div>
            <div>
              <Label>Nationalité</Label>
              <Input value={form.nationality} onChange={e => setForm({ ...form, nationality: e.target.value })} />
            </div>
            <div>
              <Label>Téléphone</Label>
              <Input value={form.phone} onChange={e => setForm({ ...form, phone: e.target.value })} />
            </div>
            <div className="col-span-2">
              <Label>Email</Label>
              <Input type="email" value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>Annuler</Button>
            <Button onClick={save} className="gradient-primary">Enregistrer</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
