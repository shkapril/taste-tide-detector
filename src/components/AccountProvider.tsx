import { createContext, useContext, useEffect } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import type { User } from '@supabase/supabase-js';
import { supabase } from '@/integrations/supabase/client';
import { pendingProfileKey } from '@/lib/accountProfile';

const AccountContext = createContext<{ user: User | null; loading: boolean }>({ user: null, loading: true });
export const useAccount = () => useContext(AccountContext);

export function AccountProvider({ children }: { children: React.ReactNode }) {
  const client = useQueryClient();
  const navigate = useNavigate();
  const { data: user = null, isPending } = useQuery({
    queryKey: ['account-user'],
    queryFn: async () => (await supabase.auth.getUser()).data.user,
    retry: false,
  });
  useEffect(() => {
    const { data } = supabase.auth.onAuthStateChange(() => {
      void client.invalidateQueries({ queryKey: ['account-user'] });
      client.removeQueries({ queryKey: ['account-profile'] });
    });
    return () => data.subscription.unsubscribe();
  }, [client]);
  useEffect(() => {
    if (user && sessionStorage.getItem(pendingProfileKey)) navigate('/profile', { replace: true });
  }, [user, navigate]);
  return <AccountContext.Provider value={{ user, loading: isPending }}>{children}</AccountContext.Provider>;
}