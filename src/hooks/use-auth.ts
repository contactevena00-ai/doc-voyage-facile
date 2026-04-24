import { useEffect, useState } from "react";

export interface DemoUser {
  name: string;
  role: string;
  email: string;
}

const KEY = "docpilot.auth";
const EVENT = "docpilot:auth";

export const DEMO_USERS: DemoUser[] = [
  { name: "SOKHNA AMIE", role: "Responsable d'agence", email: "sokhna.amie@docpilot.app" },
];

function read(): DemoUser | null {
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? (JSON.parse(raw) as DemoUser) : null;
  } catch {
    return null;
  }
}

export const auth = {
  current: () => read(),
  login: (user: DemoUser) => {
    localStorage.setItem(KEY, JSON.stringify(user));
    window.dispatchEvent(new Event(EVENT));
  },
  logout: () => {
    localStorage.removeItem(KEY);
    window.dispatchEvent(new Event(EVENT));
  },
};

export function useAuth() {
  const [user, setUser] = useState<DemoUser | null>(read());
  useEffect(() => {
    const refresh = () => setUser(read());
    window.addEventListener(EVENT, refresh);
    window.addEventListener("storage", refresh);
    return () => {
      window.removeEventListener(EVENT, refresh);
      window.removeEventListener("storage", refresh);
    };
  }, []);
  return { user, isAuthenticated: !!user };
}
