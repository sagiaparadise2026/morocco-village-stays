import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import type { User } from "@supabase/supabase-js";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";

type Profile = { full_name: string; phone: string | null; language: string };
type AuthState = { user: User | null; loading: boolean; roles: string[]; isAdmin: boolean; profile: Profile | null };

const AuthContext = createContext<AuthState>({ user: null, loading: true, roles: [], isAdmin: false, profile: null });

export function AuthProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    void supabase.auth.getSession().then(({ data }) => {
      setUser(data.session?.user ?? null);
      setLoading(false);
    });
    const { data: sub } = supabase.auth.onAuthStateChange((event, session) => {
      if (event !== "SIGNED_IN" && event !== "SIGNED_OUT" && event !== "USER_UPDATED") return;
      setUser(session?.user ?? null);
      void router.invalidate();
      if (event !== "SIGNED_OUT") void queryClient.invalidateQueries();
    });
    return () => sub.subscription.unsubscribe();
  }, [router, queryClient]);

  const uid = user?.id;
  const { data } = useQuery({
    queryKey: ["me", uid],
    enabled: !!uid,
    queryFn: async () => {
      const [roles, profile] = await Promise.all([
        supabase.from("user_roles").select("role").eq("user_id", uid!),
        supabase.from("profiles").select("full_name, phone, language").eq("id", uid!).maybeSingle(),
      ]);
      return { roles: (roles.data ?? []).map((r) => r.role as string), profile: profile.data };
    },
  });

  const value = useMemo<AuthState>(() => {
    const roles = uid ? (data?.roles ?? []) : [];
    return { user, loading, roles, isAdmin: roles.includes("admin"), profile: uid ? (data?.profile ?? null) : null };
  }, [user, loading, data, uid]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  return useContext(AuthContext);
}
