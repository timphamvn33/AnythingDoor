import { useState, type FormEvent } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import PageWrapper from '@/components/layout/PageWrapper';
import Logo from '@/components/shared/Logo';
import { verifyEmail } from '@/services/auth.service';

export default function VerifyEmail() {
  const [params] = useSearchParams();
  const token = params.get('token');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [verified, setVerified] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (!token) return;
    setSubmitting(true);
    setError('');
    try {
      await verifyEmail(token, password);
      setPassword('');
      setVerified(true);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Unable to verify your email.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <PageWrapper>
      <main className="min-h-screen flex flex-col items-center justify-center px-4 space-y-6">
        <Logo />
        <Card className="w-full max-w-md border-white/10 bg-zinc-900/85 text-white">
          <CardHeader>
            <CardTitle className="text-2xl font-bold text-center">Verify Email</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {verified ? (
              <p className="text-center">
                Your account is ready.{' '}
                <Link className="underline" to="/sign-in">
                  Sign in
                </Link>
                .
              </p>
            ) : (
              <>
                {token && (
                  <form onSubmit={submit} className="space-y-4">
                    <p className="text-sm">
                      If you initiated this signup, enter the password you chose to create your
                      account.
                    </p>
                    <Label htmlFor="signup-password">Signup password</Label>
                    <Input
                      id="signup-password"
                      type="password"
                      value={password}
                      onChange={event => setPassword(event.target.value)}
                      required
                      autoComplete="new-password"
                    />
                    <Button
                      disabled={submitting}
                      type="submit"
                      className="w-full bg-white text-black hover:bg-gray-200"
                    >
                      {submitting ? 'Verifying...' : 'Verify and create account'}
                    </Button>
                  </form>
                )}
                {!token && <p className="text-red-400">This verification link is invalid.</p>}
                {error && (
                  <p role="alert" className="text-red-400">
                    {error}
                  </p>
                )}
                <p className="text-sm text-gray-400">
                  Link expired?{' '}
                  <Link to="/sign-up" className="underline">
                    Sign up again to request a new link
                  </Link>
                  .
                </p>
              </>
            )}
          </CardContent>
        </Card>
      </main>
    </PageWrapper>
  );
}
