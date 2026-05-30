import { Session, User } from "@supabase/supabase-js";
import React from "react";

import { supabase } from "./supabase";

type AppUser = {
  id: string;
  email: string | null;
  displayName: string | null;
  avatarUrl: string | null;
};

type AuthContextValue = {
  session: Session | null;
  user: User | null;
  loading: boolean;
};

const AuthContext = React.createContext<AuthContextValue | undefined>(undefined);

const mapUser = (user: User | null): AppUser | null => {
  if (!user) return null;
  const avatarRaw = user.user_metadata?.avatar_url as string | undefined;
  return {
    id: user.id,
    email: user.email ?? null,
    displayName:
      (user.user_metadata?.display_name as string | undefined) ??
      (user.user_metadata?.full_name as string | undefined) ??
      null,
    avatarUrl:
      avatarRaw && typeof avatarRaw === "string" && avatarRaw.length > 0
        ? avatarRaw
        : null,
  };
};

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [session, setSession] = React.useState<Session | null>(null);
  const [user, setUser] = React.useState<User | null>(null);
  const [loading, setLoading] = React.useState(true);

  React.useEffect(() => {
    let mounted = true;

    supabase.auth
      .getSession()
      .then(({ data }) => {
        if (!mounted) return;
        setSession(data.session);
        setUser(data.session?.user ?? null);
      })
      .finally(() => {
        if (mounted) {
          setLoading(false);
        }
      });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      if (!mounted) return;
      setSession(nextSession);
      setUser(nextSession?.user ?? null);
      setLoading(false);
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, []);

  return (
    <AuthContext.Provider value={{ session, user, loading }}>
      {children}
    </AuthContext.Provider>
  );
}

function useAuthContext() {
  const ctx = React.useContext(AuthContext);
  if (!ctx) {
    throw new Error("Auth hooks must be used within AuthProvider");
  }
  return ctx;
}

export function useAuthenticationStatus() {
  const { session, loading } = useAuthContext();
  return {
    isAuthenticated: !!session,
    isLoading: loading,
  };
}

export function useUserData() {
  const { user } = useAuthContext();
  return mapUser(user);
}

export function useUserId() {
  const user = useUserData();
  return user?.id ?? null;
}

export function useSignOut() {
  const [isLoading, setIsLoading] = React.useState(false);
  const [isSuccess, setIsSuccess] = React.useState(false);
  const [isError, setIsError] = React.useState(false);
  const [error, setError] = React.useState<Error | null>(null);

  const signOut = React.useCallback(async () => {
    setIsLoading(true);
    setIsSuccess(false);
    setIsError(false);
    setError(null);

    const { error: signOutError } = await supabase.auth.signOut();

    if (signOutError) {
      setIsError(true);
      setError(signOutError);
      setIsLoading(false);
      throw signOutError;
    }

    setIsSuccess(true);
    setIsLoading(false);
  }, []);

  return { signOut, isLoading, isSuccess, isError, error };
}

export function useSignInEmailPassword() {
  const [isLoading, setIsLoading] = React.useState(false);
  const [isSuccess, setIsSuccess] = React.useState(false);
  const [isError, setIsError] = React.useState(false);
  const [error, setError] = React.useState<Error | null>(null);

  const signInEmailPassword = React.useCallback(
    async (email: string, password: string) => {
      setIsLoading(true);
      setIsSuccess(false);
      setIsError(false);
      setError(null);

      const { error: signInError } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (signInError) {
        setIsError(true);
        setError(signInError);
        setIsLoading(false);
        throw signInError;
      }

      setIsSuccess(true);
      setIsLoading(false);
    },
    [],
  );

  return { signInEmailPassword, isLoading, isSuccess, isError, error };
}

export function useSignUpEmailPassword() {
  const [isLoading, setIsLoading] = React.useState(false);
  const [isSuccess, setIsSuccess] = React.useState(false);
  const [isError, setIsError] = React.useState(false);
  const [error, setError] = React.useState<Error | null>(null);

  const signUpEmailPassword = React.useCallback(
    async (
      email: string,
      password: string,
      options?: { displayName?: string; metadata?: Record<string, unknown> },
    ) => {
      setIsLoading(true);
      setIsSuccess(false);
      setIsError(false);
      setError(null);

      const metadata = {
        ...(options?.metadata ?? {}),
        ...(options?.displayName ? { display_name: options.displayName } : {}),
      };

      const { data, error: signUpError } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: metadata,
        },
      });

      if (signUpError) {
        setIsError(true);
        setError(signUpError);
        setIsLoading(false);
        return { user: null, session: null, error: signUpError };
      }

      setIsSuccess(true);
      setIsLoading(false);
      return { user: data.user, session: data.session, error: null };
    },
    [],
  );

  return { signUpEmailPassword, isLoading, isSuccess, isError, error };
}
