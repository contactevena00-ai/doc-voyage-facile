import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { auth, useAuth } from "@/hooks/use-auth";
import { LogOut, Settings as SettingsIcon, User as UserIcon } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { toast } from "sonner";

export default function UserMenu() {
  const { user } = useAuth();
  const navigate = useNavigate();
  if (!user) return null;
  const initials = user.name.split(" ").map(n => n[0]).join("").slice(0, 2);

  const logout = () => {
    auth.logout();
    toast.success("Vous êtes déconnecté");
    navigate("/login", { replace: true });
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" className="h-9 px-2 gap-2">
          <div className="h-7 w-7 rounded-full gradient-primary text-primary-foreground flex items-center justify-center text-xs font-bold">
            {initials}
          </div>
          <span className="hidden sm:inline text-sm font-medium">{user.name}</span>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-56">
        <DropdownMenuLabel>
          <div className="font-semibold">{user.name}</div>
          <div className="text-xs font-normal text-muted-foreground">{user.role}</div>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem asChild>
          <Link to="/parametres"><UserIcon className="mr-2 h-4 w-4" /> Mon profil</Link>
        </DropdownMenuItem>
        <DropdownMenuItem asChild>
          <Link to="/parametres"><SettingsIcon className="mr-2 h-4 w-4" /> Paramètres</Link>
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem onClick={logout} className="text-destructive focus:text-destructive">
          <LogOut className="mr-2 h-4 w-4" /> Se déconnecter
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
