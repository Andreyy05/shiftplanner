import { useState } from 'react';
import type { User } from '@supabase/supabase-js';
import { Cloud, CloudOff, LogOut, Mail, RefreshCw, Sparkles } from 'lucide-react';
import type { SyncStatus } from '../hooks/useCloudSync';
import { Sheet } from './ios/Sheet';
import { Button } from './ios/Button';
import { SegmentedControl } from './ios/SegmentedControl';
import { GroupedList } from './ios/GroupedList';
import { ListRow } from './ios/ListRow';

interface CloudAuthSheetProps {
  isOpen: boolean;
  onClose: () => void;
  configured: boolean;
  user: User | null;
  syncStatus: SyncStatus;
  lastSyncedAt: string | null;
  syncError: string | null;
  onSignIn: (email: string, password: string) => Promise<{ error: string | null }>;
  onSignUp: (email: string, password: string) => Promise<{ error: string | null; needsConfirmation: boolean }>;
  onSignInWithMagicLink: (email: string) => Promise<{ error: string | null }>;
  onSignOut: () => Promise<void>;
  onSyncNow: () => Promise<void>;
}

type AuthMode = 'login' | 'register' | 'magic';

export function CloudAuthSheet({
  isOpen,
  onClose,
  configured,
  user,
  syncStatus,
  lastSyncedAt,
  syncError,
  onSignIn,
  onSignUp,
  onSignInWithMagicLink,
  onSignOut,
  onSyncNow
}: CloudAuthSheetProps) {
  const [mode, setMode] = useState<AuthMode>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'error' | 'info'; text: string } | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedEmail = email.trim();
    if (!trimmedEmail) return;

    setLoading(true);
    setFeedback(null);

    if (mode === 'magic') {
      const res = await onSignInWithMagicLink(trimmedEmail);
      setLoading(false);
      if (res.error) {
        setFeedback({ type: 'error', text: res.error });
      } else {
        setFeedback({
          type: 'info',
          text: 'Přihlašovací odkaz byl odeslán na e-mail. Otevřete ho na tomto telefonu.'
        });
      }
      return;
    }

    if (password.length < 6) {
      setLoading(false);
      setFeedback({ type: 'error', text: 'Heslo musí mít alespoň 6 znaků.' });
      return;
    }

    if (mode === 'login') {
      const res = await onSignIn(trimmedEmail, password);
      setLoading(false);
      if (res.error) {
        setFeedback({ type: 'error', text: res.error });
      } else {
        setPassword('');
        onClose();
      }
      return;
    }

    const res = await onSignUp(trimmedEmail, password);
    setLoading(false);
    if (res.error) {
      setFeedback({ type: 'error', text: res.error });
    } else if (res.needsConfirmation) {
      setFeedback({
        type: 'info',
        text: 'Účet vytvořen. Potvrďte prosím odkaz ve své e-mailové schránce.'
      });
    } else {
      setPassword('');
      onClose();
    }
  };

  return (
    <Sheet
      isOpen={isOpen}
      onClose={onClose}
      title={user ? 'Cloud účet' : 'Přihlášení do cloudu'}
      initialDetent="medium"
      leftAction={
        <button
          type="button"
          onClick={onClose}
          className="min-w-[44px] min-h-[44px] text-ios-body text-ios-blue text-left"
        >
          Zavřít
        </button>
      }
    >
      <div className="space-y-5">
        {!configured ? (
          <GroupedList footer="Pro aktivaci přihlášení nastavte VITE_SUPABASE_URL a VITE_SUPABASE_ANON_KEY.">
            <ListRow
              label="Lokální offline režim"
              subtitle="Cloud sync zatím není nakonfigurován"
              leftIcon={<CloudOff className="w-5 h-5 text-ios-secondary" strokeWidth={1.75} />}
            />
          </GroupedList>
        ) : user ? (
          <>
            <GroupedList footer="Směny se automaticky zálohují do Supabase při každé změně.">
              <ListRow
                label={user.email ?? 'Přihlášený účet'}
                subtitle={
                  syncStatus === 'syncing'
                    ? 'Synchronizuji…'
                    : syncStatus === 'error'
                      ? syncError ?? 'Chyba synchronizace'
                      : lastSyncedAt
                        ? `Synchronizováno ${new Date(lastSyncedAt).toLocaleTimeString('cs-CZ', {
                            hour: '2-digit',
                            minute: '2-digit'
                          })}`
                        : 'Připojeno'
                }
                leftIcon={<Cloud className="w-5 h-5 text-ios-green" strokeWidth={1.75} />}
              />
              <ListRow
                label="Synchronizovat teď"
                leftIcon={<RefreshCw className="w-5 h-5 text-ios-blue" strokeWidth={1.75} />}
                chevron
                onClick={() => void onSyncNow()}
              />
            </GroupedList>

            <Button
              variant="tinted"
              size="lg"
              className="w-full text-ios-red"
              onClick={async () => {
                await onSignOut();
                onClose();
              }}
            >
              <LogOut className="w-4 h-4" strokeWidth={1.75} />
              Odhlásit se
            </Button>
          </>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <p className="text-ios-subhead text-ios-secondary">
              Přihlaste se pro automatickou zálohu a synchronizaci směn mezi telefonem a počítačem.
            </p>

            <SegmentedControl
              ariaLabel="Způsob přihlášení"
              value={mode}
              onChange={(next) => {
                setMode(next);
                setFeedback(null);
              }}
              options={[
                { id: 'login', label: 'Přihlásit' },
                { id: 'register', label: 'Registrace' },
                { id: 'magic', label: 'Odkazem' }
              ]}
            />

            <div className="space-y-3">
              <div className="relative">
                <Mail className="w-4 h-4 text-ios-secondary absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="email"
                  required
                  autoComplete="email"
                  placeholder="vas@email.cz"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full rounded-ios-row bg-ios-fill pl-10 pr-3.5 py-3 text-ios-body text-ios-label placeholder:text-ios-secondary focus:outline-none"
                />
              </div>

              {mode !== 'magic' && (
                <input
                  type="password"
                  required
                  autoComplete={mode === 'register' ? 'new-password' : 'current-password'}
                  placeholder="Heslo (min. 6 znaků)"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full rounded-ios-row bg-ios-fill px-3.5 py-3 text-ios-body text-ios-label placeholder:text-ios-secondary focus:outline-none"
                />
              )}
            </div>

            {feedback && (
              <div
                className={`rounded-ios-row px-3.5 py-2.5 text-ios-footnote ${
                  feedback.type === 'error'
                    ? 'bg-ios-red/12 text-ios-red'
                    : 'bg-ios-blue/12 text-ios-blue'
                }`}
              >
                {feedback.text}
              </div>
            )}

            <Button type="submit" variant="primary" size="lg" className="w-full" disabled={loading}>
              {mode === 'magic' && <Sparkles className="w-4 h-4" strokeWidth={1.75} />}
              {loading
                ? 'Pracuji…'
                : mode === 'login'
                  ? 'Přihlásit se'
                  : mode === 'register'
                    ? 'Vytvořit účet'
                    : 'Odeslat přihlašovací odkaz'}
            </Button>
          </form>
        )}
      </div>
    </Sheet>
  );
}