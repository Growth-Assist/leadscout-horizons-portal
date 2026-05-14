
import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Helmet } from 'react-helmet';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { supabase } from '@/lib/supabaseClient.js';
import { handlePostAuthRouting } from '@/utils/authRouting.js';
import { motion } from 'framer-motion';

const LoginPage = () => {
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isCheckingSession, setIsCheckingSession] = useState(true);

  useEffect(() => {
    const checkSessionAndCallback = async () => {
      try {
        // Check for stale session flag
        const queryParams = new URLSearchParams(window.location.search);
        if (queryParams.get('stale') === 'true') {
          setError(''); // Ensure clean slate
          // Remove the stale param from the URL without triggering a reload
          window.history.replaceState({}, document.title, window.location.pathname);
          setIsCheckingSession(false);
          return; // Skip session check if we know it's stale
        }

        // Check for callback params
        const hashParams = new URLSearchParams(window.location.hash.substring(1));
        
        if (hashParams.has('access_token') || queryParams.has('code')) {
          const { data, error: exchangeError } = await supabase.auth.exchangeCodeForSession(window.location.href);
          if (!exchangeError && data?.session) {
            await handlePostAuthRouting(navigate);
            return;
          }
        }

        // Check existing session
        const { data: { session } } = await supabase.auth.getSession();
        if (session) {
          await handlePostAuthRouting(navigate);
          return;
        }
      } catch (err) {
        console.error('Session check error:', err);
      } finally {
        setIsCheckingSession(false);
      }
    };

    checkSessionAndCallback();
  }, [navigate]);

  const handleLogin = async (e) => {
    e.preventDefault();
    setError('');
    setIsSubmitting(true);

    try {
      const { data, error: signInError } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (signInError) throw signInError;

      if (data?.session) {
        await handlePostAuthRouting(navigate);
      }
    } catch (err) {
      setError(err.message || 'Invalid login credentials.');
      setIsSubmitting(false);
    }
  };

  if (isCheckingSession) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="animate-pulse flex space-x-4">
          <div className="h-3 w-3 bg-primary rounded-full"></div>
          <div className="h-3 w-3 bg-primary rounded-full animation-delay-200"></div>
          <div className="h-3 w-3 bg-primary rounded-full animation-delay-400"></div>
        </div>
      </div>
    );
  }

  return (
    <>
      <Helmet>
        <title>Login - LeadScout Portal</title>
        <meta name="description" content="Access your LeadScout Portal account" />
      </Helmet>

      <div className="min-h-screen flex items-center justify-center bg-background p-4">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="w-full max-w-md"
        >
          <div className="text-center mb-8">
            <div className="inline-flex items-center justify-center w-16 h-16 rounded-xl bg-primary mb-4">
              <span className="text-primary-foreground font-bold text-2xl">GA</span>
            </div>
            <h1 className="text-3xl font-bold mb-2" style={{ letterSpacing: '-0.02em' }}>
              LeadScout Portal
            </h1>
            <p className="text-muted-foreground">Growth Assist Client Access</p>
          </div>

          <Card>
            <CardHeader>
              <CardTitle>Sign in to your account</CardTitle>
              <CardDescription>Enter your credentials to continue</CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleLogin} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="email">Email</Label>
                  <Input
                    id="email"
                    type="email"
                    value={email}
                    onChange={e => setEmail(e.target.value)}
                    placeholder="name@company.com"
                    required
                    className="text-foreground"
                    autoComplete="email"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="password">Password</Label>
                  <Input
                    id="password"
                    type="password"
                    value={password}
                    onChange={e => setPassword(e.target.value)}
                    placeholder="Enter your password"
                    required
                    className="text-foreground"
                    autoComplete="current-password"
                  />
                </div>
                {error && (
                  <p className="text-sm text-destructive">{error}</p>
                )}
                <Button type="submit" className="w-full" disabled={isSubmitting}>
                  {isSubmitting ? 'Signing in...' : 'Sign In'}
                </Button>
              </form>
            </CardContent>
          </Card>
        </motion.div>
      </div>
    </>
  );
};

export default LoginPage;
