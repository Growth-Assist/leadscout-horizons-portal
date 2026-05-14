
import React, { createContext, useContext, useState, useEffect } from 'react';
import { supabase } from '@/lib/supabaseClient.js';

const AuthContext = createContext(null);

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return context;
};

export const isStaleSessionError = (error) => {
  if (!error) return false;
  const msg = (typeof error === 'string' ? error : error.message || '').toLowerCase();
  return msg.includes('refresh_token_not_found') ||
         msg.includes('invalid refresh token') ||
         msg.includes('invalid_grant') ||
         msg.includes('session_not_found') ||
         error.status === 401;
};

export const clearAuthState = async () => {
  try {
    // Attempt to sign out cleanly, but ignore errors if the session is already dead
    await supabase.auth.signOut().catch(() => {});
  } catch (e) {
    // Ignore signout errors
  }
  // Clear local storage and session storage to ensure no stale tokens remain
  localStorage.clear();
  sessionStorage.clear();
};

export const AuthProvider = ({ children }) => {
  const [currentUser, setCurrentUser] = useState(null);
  const [session, setSession] = useState(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const initAuth = async () => {
      try {
        const { data: { session: currentSession }, error } = await supabase.auth.getSession();
        
        if (error) {
          throw error;
        }
        
        setSession(currentSession);
        setCurrentUser(currentSession?.user || null);
      } catch (error) {
        console.error('Error getting session:', error);
        if (isStaleSessionError(error)) {
          console.log('[AUTH] Stale session detected during init. Clearing state.');
          await clearAuthState();
          // Only redirect if we aren't already on the login page to prevent loops
          if (!window.location.pathname.includes('/login')) {
            window.location.href = '/login?stale=true';
            return;
          }
        }
      } finally {
        setIsLoading(false);
      }
    };
    
    initAuth();

    const { data: { subscription } } = supabase.auth.onAuthStateChange(async (event, currentSession) => {
      console.log(`[AUTH] Auth state changed: ${event}`);
      
      if (event === 'SIGNED_IN' || event === 'TOKEN_REFRESHED' || event === 'USER_UPDATED') {
        setSession(currentSession);
        setCurrentUser(currentSession?.user || null);
      } else if (event === 'SIGNED_OUT') {
        setSession(null);
        setCurrentUser(null);
        await clearAuthState();
      } else if (event === 'USER_DELETED') {
        setSession(null);
        setCurrentUser(null);
        await clearAuthState();
      }
    });

    return () => subscription.unsubscribe();
  }, []);

  const logout = async () => {
    await clearAuthState();
    setSession(null);
    setCurrentUser(null);
  };

  const isAuthenticated = !!currentUser;
  const client_id = currentUser?.app_metadata?.client_id;

  return (
    <AuthContext.Provider value={{ 
      currentUser, 
      session, 
      isLoading,
      isAuthenticated,
      logout,
      client_id
    }}>
      {children}
    </AuthContext.Provider>
  );
};
