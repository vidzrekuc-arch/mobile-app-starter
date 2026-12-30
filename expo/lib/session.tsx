import { createContext, type ReactNode, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { AppState } from "react-native";

import { getMe, type GetMeOutput } from "./api.gen";
import { errorText } from "./shop";
import { signOut as authSignOut, useSession } from "./supabase-auth";

interface SessionValue {
  signedIn: boolean;
  /** Still finding out who is signed in. */
  loading: boolean;
  me: GetMeOutput | null;
  error: string | null;
  isAdmin: boolean;
  refresh: () => Promise<void>;
  signOut: () => Promise<void>;
}

const Ctx = createContext<SessionValue | null>(null);

export function SessionProvider({ children }: { children: ReactNode }) {
  const { session, loading: authLoading } = useSession();
  const [me, setMe] = useState<GetMeOutput | null>(null);
  const [meLoading, setMeLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const userId = session?.user.id ?? null;

  const refresh = useCallback(async () => {
    try {
      setMe(await getMe());
      setError(null);
    } catch (e) {
      setError(errorText(e, "Your account could not be loaded. Check your connection."));
    }
  }, []);

  useEffect(() => {
    if (!userId) {
      setMe(null);
      setError(null);
      return;
    }
    setMeLoading(true);
    void refresh().finally(() => setMeLoading(false));
  }, [userId, refresh]);

  // A staff member's presence check runs out; coming back to the app finds out.
  useEffect(() => {
    if (!userId) return;
    const sub = AppState.addEventListener("change", (state) => {
      if (state === "active") void refresh();
    });
    return () => sub.remove();
  }, [userId, refresh]);

  const value = useMemo<SessionValue>(
    () => ({
      signedIn: userId !== null,
      loading: authLoading || (userId !== null && me === null && (meLoading || error === null)),
      me,
      error,
      isAdmin: me?.role === "admin",
      refresh,
      signOut: async () => {
        await authSignOut();
        setMe(null);
      },
    }),
    [userId, authLoading, me, meLoading, error, refresh],
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useShopSession(): SessionValue {
  const value = useContext(Ctx);
  if (!value) throw new Error("useShopSession needs SessionProvider");
  return value;
}
