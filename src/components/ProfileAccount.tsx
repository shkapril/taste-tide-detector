import { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { lovable } from '@/integrations/lovable';
import type { Json } from '@/integrations/supabase/types';
import { useAccount } from './AccountProvider';
import { Button } from '@/components/ui/button';
import { useT } from '@/lib/i18n';
import { captureProfile, restoreProfile, pendingProfileKey, type ProfileSnapshot } from '@/lib/accountProfile';

export default function ProfileAccount({ onRestore }: { onRestore: () => void }) {
  const t = useT();
  const { user, loading } = useAccount();
  const client = useQueryClient();
  const [signingIn, setSigningIn] = useState(false);
  const [notice, setNotice] = useState('');
  const [confirm, setConfirm] = useState<'save' | 'load' | null>(null);
  const profile = useQuery({
    queryKey: ['account-profile', user?.id],
    enabled: !!user,
    queryFn: async () => {
      const { data, error } = await supabase.from('profiles').select('*').eq('id', user!.id).maybeSingle();
      if (error) throw error;
      return data;
    },
  });
  const save = useMutation({
    mutationFn: async (snapshot: ProfileSnapshot) => {
      if (!user) throw new Error('Not signed in');
      const { error } = await supabase.from('profiles').upsert({
        id: user.id, display_name: user.user_metadata.full_name ?? null,
        avatar_url: user.user_metadata.avatar_url ?? null,
        taste_data: snapshot as Json, updated_at: new Date().toISOString(),
      });
      if (error) throw error;
    },
    onSuccess: () => {
      setNotice('Profile saved to your account');
      setConfirm(null);
      void client.invalidateQueries({ queryKey: ['account-profile', user?.id] });
    },
    onError: () => setNotice('Could not save. Please try again.'),
  });
  const signOut = useMutation({
    mutationFn: async () => { const { error } = await supabase.auth.signOut(); if (error) throw error; },
    onSuccess: () => { setNotice(''); setConfirm(null); },
    onError: () => setNotice('Could not sign out. Please try again.'),
  });
  // New accounts save the pre-login result once; existing accounts require an explicit overwrite choice.
  useEffect(() => {
    if (!user || !profile.isSuccess) return;
    const pending = sessionStorage.getItem(pendingProfileKey);
    if (!pending) return;
    sessionStorage.removeItem(pendingProfileKey);
    if (profile.data?.taste_data) {
      setNotice('An account profile already exists. Choose which profile to keep.');
    } else {
      try { save.mutate(JSON.parse(pending)); } catch { setNotice('Could not save. Please try again.'); }
    }
  }, [user, profile.isSuccess, profile.data]); // eslint-disable-line react-hooks/exhaustive-deps

  const login = async () => {
    setSigningIn(true);
    setNotice('');
    sessionStorage.setItem(pendingProfileKey, JSON.stringify(captureProfile(localStorage)));
    try {
      const result = await lovable.auth.signInWithOAuth('google', { redirect_uri: window.location.origin });
      if (result.error) throw result.error;
    } catch {
      sessionStorage.removeItem(pendingProfileKey);
      setNotice('Could not sign in. Please try again.');
    } finally { setSigningIn(false); }
  };
  const apply = () => {
    if (confirm === 'save') save.mutate(captureProfile(localStorage));
    else if (profile.data?.taste_data) {
      restoreProfile(profile.data.taste_data as ProfileSnapshot, localStorage);
      setNotice('Account profile loaded on this device');
      setConfirm(null);
      onRestore();
    }
  };
  return (
    <section className="rounded-2xl border border-border p-5 space-y-3" aria-label={t('Save your profile')}>
      <h2 className="font-display text-xl font-semibold">{t('Save your profile')}</h2>
      {!user ? <>
        <p className="text-sm text-muted-foreground">{t('No sign-in needed for the quiz. Sign in only to save your profile across devices.')}</p>
        <Button onClick={login} disabled={loading || signingIn} className="h-11 rounded-full gap-[10px] px-3 bg-[#FFFFFF] text-[#1F1F1F] border border-[#747775] hover:bg-[#F2F2F2] text-[14px] leading-5 font-medium [&_svg]:size-[18px]">
          <svg aria-hidden="true" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path fill="#4285F4" d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"/><path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"/><path fill="#FBBC05" d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z"/><path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"/></svg>
          {t('Continue with Google')}
        </Button>
      </> : <>
        <p className="text-sm break-words">{user.user_metadata.full_name || user.email}</p>
        <p className="text-xs text-muted-foreground">{t('Save after changes. On another device, load your account profile. Your quiz results, dietary preferences and saved places are included.')}</p>
        {profile.isPending && <p role="status">{t('Loading account profile…')}</p>}
        {profile.isError && <Button variant="ghost" onClick={() => profile.refetch()}>{t('Retry loading profile')}</Button>}
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" disabled={!profile.isSuccess || save.isPending} onClick={() => profile.data?.taste_data ? setConfirm('save') : save.mutate(captureProfile(localStorage))}>{t('Save to my account')}</Button>
          <Button variant="outline" disabled={!profile.data?.taste_data || save.isPending} onClick={() => setConfirm('load')}>{t('Load my account profile')}</Button>
          <Button variant="ghost" disabled={signOut.isPending || save.isPending} onClick={() => signOut.mutate()}>{t('Sign out')}</Button>
        </div>
        {confirm && <div className="space-y-2">
          <p className="text-sm">{t(confirm === 'save' ? 'Replace the saved account profile with this device’s profile?' : 'Replace this device’s profile with the saved account profile?')}</p>
          <Button disabled={save.isPending} onClick={apply}>{t('Confirm')}</Button>
          <Button variant="ghost" onClick={() => setConfirm(null)}>{t('Cancel')}</Button>
        </div>}
      </>}
      {notice && <p role="status" className="text-sm text-muted-foreground">{t(notice)}</p>}
    </section>
  );
}