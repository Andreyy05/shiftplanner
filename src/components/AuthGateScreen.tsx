import { useState } from 'react';
import { CalendarDays, Lock, Mail, Sparkles } from 'lucide-react';
import { Card } from './ios/Card';
import { Button } from './ios/Button';
import { SegmentedControl } from './ios/SegmentedControl';

interface AuthGateScreenProps {
  onSignIn: (email: string, password: string) => Promise<{ error: string | null }>;
  onSignUp: (email: string, password: string) => Promise<{ error: string | null; needsConfirmation: boolean }>;
  onSignInWithMagicLink: (email: string) => Promise<{ error: string | null }>;
  onContinueOffline: () => void;
}

type AuthMode = 'login' | 'register' | 'magic';

export function AuthGateScreen({
  onSignIn,
  onSignUp,
  onSignInWithMagicLink,
  onContinueOffline
}: AuthGateScreenProps) {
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
          text: 'Přihlašovací odkaz byl odeslán na váš e-mail. Otevřete ho na tomto zařízení.'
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
        text: 'Účet byl vytvořen. Potvrďte prosím odkaz ve své e-mailové schránce.'
      });
    }
  };

  return (
    <div
      className="min-h-[100dvh] bg-ios-bg text-ios-label flex flex-col justify-center px-4 py-8"
      style={{
        paddingTop: 'calc(2rem + env(safe-area-inset-top))',
        paddingBottom: 'calc(2rem + env(safe-area-inset-bottom))'
      }}
    >
      <div className="mx-auto w-full max-w-sm space-y-6">
        <div className="text-center space-y-2">
          <div className="mx-auto w-14 h-14 rounded-2xl bg-ios-blue/15 text-ios-blue flex items-center justify-center">
            <CalendarDays className="w-7 h-7" strokeWidth={1.75} />
          </div>
          <h1 className="text-ios-title-1 text-ios-label">Směny</h1>
          <p className="text-ios-subhead text-ios-secondary">
            Přihlaste se nebo si vytvořte účet. Vaše směny a výplaty zůstanou bezpečně uložené napříč zařízeními.
          </p>
        </div>

        <Card className="p-4 space-y-4">
          <SegmentedControl
            ariaLabel="Přihlášení nebo registrace"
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

          <form onSubmit={handleSubmit} className="space-y-3">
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
              <div className="relative">
                <Lock className="w-4 h-4 text-ios-secondary absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="password"
                  required
                  autoComplete={mode === 'register' ? 'new-password' : 'current-password'}
                  placeholder="Heslo (min. 6 znaků)"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full rounded-ios-row bg-ios-fill pl-10 pr-3.5 py-3 text-ios-body text-ios-label placeholder:text-ios-secondary focus:outline-none"
                />
              </div>
            )}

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
        </Card>

        <div className="text-center">
          <button
            type="button"
            onClick={onContinueOffline}
            className="text-ios-footnote text-ios-secondary hover:text-ios-label underline underline-offset-4 py-2"
          >
            Pokračovat bez účtu (pouze v tomto telefonu)
          </button>
        </div>
      </div>
    </div>
  );
}