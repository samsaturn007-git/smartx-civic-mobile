import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { supabase } from '@/utils/supabase';
import { User, AuthError } from '@supabase/supabase-js';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as WebBrowser from 'expo-web-browser';
import * as Linking from 'expo-linking';
import { Platform } from 'react-native';

WebBrowser.maybeCompleteAuthSession();

interface AuthContextType {
  user: User | null;
  loading: boolean;
  following: any[];
  followers: any[];
  myFollowing: any[];
  signIn: (email: string, password: string) => Promise<{ error: AuthError | null }>;
  signUp: (username: string, email: string, password: string) => Promise<{ error: AuthError | null; message?: string }>;
  signInWithGoogle: () => Promise<{ error: AuthError | null }>;
  signOut: () => Promise<{ error: AuthError | null }>;
  resetPassword: (email: string) => Promise<{ error: AuthError | null; message?: string }>;
  updatePassword: (password: string) => Promise<{ error: AuthError | null }>;
  getFollowing: (userId: string) => Promise<void>;
}

const AuthContext = createContext<AuthContextType>({
  user: null,
  loading: true,
  following: [],
  followers: [],
  myFollowing: [],
  signIn: async () => ({ error: null }),
  signUp: async () => ({ error: null }),
  signInWithGoogle: async () => ({ error: null }),
  signOut: async () => ({ error: null }),
  resetPassword: async () => ({ error: null }),
  updatePassword: async () => ({ error: null }),
  getFollowing: async () => {},
});

const STORAGE_KEY = 'auth_state';

export function AuthProvider({ children }: { children: React.ReactNode }) {
  interface ExtendedUser extends User {
    username?: string;
  }

  const [user, setUser] = useState<ExtendedUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [following, setFollowing] = useState<any[]>([]);
  const [followers, setFollowers] = useState<any[]>([]);
  const [myFollowing, setMyFollowing] = useState<any[]>([]);

  const getFollowing = useCallback(async (userId: string) => {
    try {
      // Get followers
      const { data: followersData } = await supabase
        .from('Follower')
        .select('*')
        .eq('follower_user_id', userId);
      
      // Get following
      const { data: followingData } = await supabase
        .from('Follower')
        .select('*')
        .eq('user_id', userId);

      // Get my following (for follow/unfollow button)
      const { data: myFollowingData } = await supabase
        .from('Follower')
        .select('*')
        .eq('user_id', userId);

      setFollowers(followersData || []);
      setFollowing(followingData || []);
      setMyFollowing(myFollowingData || []);
    } catch (error) {
      console.error('Error fetching following data:', error);
    }
  }, []);

  const createOrUpdateUser = async (sessionUser: User, username: string) => {
    try {
      // Get user data from our database
      const { data: existingUser, error: fetchError } = await supabase
        .from('User')
        .select('*')
        .eq('id', sessionUser.id)
        .single();

      if (!existingUser) {
        // Create new user
        const { error: createError } = await supabase
          .from('User')
          .insert([
            {
              id: sessionUser.id,
              email: sessionUser.email,
              username: username
            }
          ]);

        if (createError) {
          console.error('Error creating user record:', createError);
          return false;
        }
      }

      return true;
    } catch (error) {
      console.error('Unexpected error during user management:', error);
      return false;
    }
  };

  const persistAuthState = async (authState: any) => {
    try {
      await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(authState));
    } catch (error) {
      console.error('Error persisting auth state:', error);
    }
  };

  const loadPersistedAuthState = async () => {
    try {
      const persistedState = await AsyncStorage.getItem(STORAGE_KEY);
      if (persistedState) {
        const authState = JSON.parse(persistedState);
        setUser(authState.user);
        if (authState.user?.id) {
          await getFollowing(authState.user.id);
        }
      }
    } catch (error) {
      console.error('Error loading persisted auth state:', error);
    }
  };

  // Function to check if session is about to expire and refresh if needed
  const checkAndRefreshSession = async () => {
    try {
      const { data: { session } } = await supabase.auth.getSession();
      
      if (!session) return false;
      
      // Calculate time until expiration (in seconds)
      const expiresAt = session.expires_at;
      const currentTime = Math.floor(Date.now() / 1000);
      
      // Check if expiresAt is defined
      if (!expiresAt) {
        console.log('Session expiration time not available, refreshing to be safe');
        // Refresh anyway if we can't determine expiration
        const { data: { session: refreshedSession }, error } =
          await supabase.auth.refreshSession();
          
        if (error) {
          console.error('Error refreshing session:', error.message);
          return false;
        }
        
        // Update user data after refresh
        if (refreshedSession?.user) {
          const { data: dbUser } = await supabase
            .from('User')
            .select('*')
            .eq('id', refreshedSession.user.id)
            .single();

          const userData = {
            ...refreshedSession.user,
            username: dbUser?.username || refreshedSession.user.email?.split('@')[0]
          };

          await persistAuthState({ user: userData });
          setUser(userData);
          return true;
        }
        return false;
      }
      
      const timeUntilExpiration = expiresAt - currentTime;
      
      // If session expires in less than 5 minutes (300 seconds), refresh it
      if (timeUntilExpiration < 300) {
        console.log('Session about to expire, refreshing...');
        const { data: { session: refreshedSession }, error } =
          await supabase.auth.refreshSession();
          
        if (error) {
          console.error('Error refreshing session:', error.message);
          return false;
        }
        
        if (refreshedSession?.user) {
          // Get user data from our database
          const { data: dbUser } = await supabase
            .from('User')
            .select('*')
            .eq('id', refreshedSession.user.id)
            .single();

          const userData = {
            ...refreshedSession.user,
            username: dbUser?.username || refreshedSession.user.email?.split('@')[0]
          };

          // Persist and set user state
          await persistAuthState({ user: userData });
          setUser(userData);
          return true;
        }
      }
      
      return !!session;
    } catch (error) {
      console.error('Error checking session:', error);
      return false;
    }
  };

  useEffect(() => {
    // Initialize auth state from persistent storage
    const initializeAuth = async () => {
      try {
        // Load persisted state first
        await loadPersistedAuthState();

        // Check for existing session
        const { data: { session }, error } = await supabase.auth.getSession();
        
        if (error) {
          console.error('Error getting session:', error.message);
          setLoading(false);
          return;
        }

        if (session) {
          // If we have a session, refresh it to ensure it's valid
          const { data: { session: refreshedSession }, error: refreshError } =
            await supabase.auth.refreshSession();

          if (refreshError) {
            console.error('Error refreshing session:', refreshError.message);
            // Session refresh failed, clear the invalid session
            await supabase.auth.signOut();
            await AsyncStorage.removeItem(STORAGE_KEY);
            setUser(null);
          } else {
            if (refreshedSession?.user) {
              // Get user data from our database
              const { data: dbUser } = await supabase
                .from('User')
                .select('*')
                .eq('id', refreshedSession.user.id)
                .single();

              const userData = {
                ...refreshedSession.user,
                username: dbUser?.username || refreshedSession.user.email?.split('@')[0]
              };

              // Persist and set user state
              await persistAuthState({ user: userData });
              setUser(userData);

              // Fetch following data
              await getFollowing(refreshedSession.user.id);
            } else {
              await AsyncStorage.removeItem(STORAGE_KEY);
              setUser(null);
            }
          }
        } else {
          await AsyncStorage.removeItem(STORAGE_KEY);
          setUser(null);
        }
        
        setLoading(false);
      } catch (error) {
        console.error('Unexpected error during auth initialization:', error);
        setLoading(false);
      }
    };

    initializeAuth();

    // Set up deep link listener for OAuth callback
    const handleDeepLink = async (event: { url: string }) => {
      console.log('Deep link received:', event.url);
      
      // Check if this is an OAuth callback
      if (event.url.includes('#access_token=') || event.url.includes('?access_token=')) {
        try {
          let access_token: string | null = null;
          let refresh_token: string | null = null;
          
          // Try to parse from hash
          if (event.url.includes('#')) {
            const hashPart = event.url.split('#')[1];
            const params = new URLSearchParams(hashPart);
            access_token = params.get('access_token');
            refresh_token = params.get('refresh_token');
          }
          
          // Fallback: try query parameters
          if (!access_token && event.url.includes('?')) {
            const url = new URL(event.url);
            access_token = url.searchParams.get('access_token');
            refresh_token = url.searchParams.get('refresh_token');
          }

          if (access_token && refresh_token) {
            console.log('Setting session from deep link...');
            const { data: sessionData, error: sessionError } = await supabase.auth.setSession({
              access_token,
              refresh_token,
            });

            if (sessionError) {
              console.error('Error setting session from deep link:', sessionError);
              return;
            }

            if (sessionData?.session?.user) {
              const username = sessionData.session.user.user_metadata?.full_name ||
                              sessionData.session.user.user_metadata?.name ||
                              sessionData.session.user.email?.split('@')[0] ||
                              'user';
              
              await createOrUpdateUser(sessionData.session.user, username);

              const userData = {
                ...sessionData.session.user,
                username: username
              };

              await persistAuthState({ user: userData });
              setUser(userData);
              await getFollowing(sessionData.session.user.id);
            }
          }
        } catch (error) {
          console.error('Error handling deep link:', error);
        }
      }
    };

    const subscription = Linking.addEventListener('url', handleDeepLink);

    // Set up periodic session refresh (every 4 minutes)
    const refreshInterval = setInterval(() => {
      if (user) {
        checkAndRefreshSession();
      }
    }, 4 * 60 * 1000); // 4 minutes in milliseconds

    // Listen for auth state changes
    const { data: { subscription: authSubscription } } = supabase.auth.onAuthStateChange(async (event, session) => {
      console.log('Auth state changed:', event);
      
      if (event === 'SIGNED_IN' && session) {
        const username = session.user.user_metadata.username || session.user.email?.split('@')[0];
        const success = await createOrUpdateUser(session.user, username);

        if (!success) {
          await supabase.auth.signOut();
          await AsyncStorage.removeItem(STORAGE_KEY);
          return;
        }

        const userData = {
          ...session.user,
          username: username
        };

        await persistAuthState({ user: userData });
        setUser(userData);

        // Fetch following data
        await getFollowing(session.user.id);
      } else if (event === 'SIGNED_OUT') {
        await AsyncStorage.removeItem(STORAGE_KEY);
        setUser(null);
        setFollowing([]);
        setFollowers([]);
        setMyFollowing([]);
      } else if (event === 'TOKEN_REFRESHED' && session) {
        console.log('Token refreshed automatically');
        // Update the persisted state with the new session
        if (user) {
          const userData = {
            ...session.user,
            username: user.username
          };
          await persistAuthState({ user: userData });
          setUser(userData);
        }
      }
    });

    return () => {
      subscription.remove();
      authSubscription.unsubscribe();
      clearInterval(refreshInterval);
    };
  }, []);

  const signIn = async (email: string, password: string) => {
    console.log('Sign in attempt started for:', email);
    
    try {
      // Simple direct authentication call
      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });
      
      if (error) {
        console.error('Sign in error:', error.message);
        return { error };
      }

      if (!data.session) {
        console.error('No session after sign in');
        return { error: new Error('Authentication failed') as AuthError };
      }

      // Get username from metadata or email
      const username = data.session.user.user_metadata?.username ||
                       data.session.user.email?.split('@')[0] ||
                       'user';
      
      // Create simplified user object
      const userData = {
        ...data.session.user,
        username: username
      };

      // Update state first for immediate UI response
      setUser(userData);
      
      // Then handle persistence and database updates
      try {
        // Store in AsyncStorage
        await persistAuthState({ user: userData });
        
        // Update database record (but don't block sign-in on this)
        createOrUpdateUser(data.session.user, username)
          .catch(err => console.error('Error updating user record:', err));
          
        console.log('Sign in successful');
      } catch (storageError) {
        console.error('Error persisting auth state:', storageError);
        // Continue anyway since user state is already updated
      }

      return { error: null };
    } catch (err) {
      console.error('Unexpected error during sign in:', err);
      return { error: new Error('Authentication failed') as AuthError };
    }
  };

  const signUp = async (username: string, email: string, password: string) => {
    try {
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: {
            username: username
          }
        }
      });

      if (error) {
        console.error('Sign up error:', error.message);
        return { error };
      }

      if (!data.session) {
        console.log('Sign up successful, email confirmation required');
        return { error: null, message: 'Please check your email for confirmation' };
      }

      const success = await createOrUpdateUser(data.session.user, username);

      if (!success) {
        await supabase.auth.signOut();
        await AsyncStorage.removeItem(STORAGE_KEY);
        return {
          error: {
            name: 'Database Error',
            message: 'Failed to create user profile',
            status: 500
          } as AuthError
        };
      }

      const userData = {
        ...data.session.user,
        username: username
      };

      await persistAuthState({ user: userData });
      setUser(userData);

      return { error: null };
    } catch (err) {
      console.error('Unexpected error during sign up:', err);
      return { error: err as AuthError };
    }
  };

  const signInWithGoogle = async () => {
    try {
      console.log('Starting Google OAuth flow...');

      // Use Supabase callback URL - this is what Google will accept
      const redirectUrl = 'https://jlzygxfwayaynrwviush.supabase.co/auth/v1/callback';
      console.log('Redirect URL:', redirectUrl);

      const { data, error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo: Linking.createURL('/'),
          skipBrowserRedirect: true,
        },
      });

      if (error) {
        console.error('Google sign in error:', error.message);
        return { error };
      }

      // For mobile, open the OAuth URL in a browser
      if (data?.url) {
        console.log('Opening OAuth URL in browser...');
        const result = await WebBrowser.openAuthSessionAsync(
          data.url,
          Linking.createURL('/')
        );

        console.log('Browser result:', result);

        if (result.type === 'success' && result.url) {
          console.log('Success URL:', result.url);
          
          // Extract tokens from the URL - they're in the hash fragment
          let access_token: string | null = null;
          let refresh_token: string | null = null;
          
          // Try to parse from hash
          if (result.url.includes('#')) {
            const hashPart = result.url.split('#')[1];
            const params = new URLSearchParams(hashPart);
            access_token = params.get('access_token');
            refresh_token = params.get('refresh_token');
          }
          
          // Fallback: try to parse from query parameters
          if (!access_token) {
            const url = new URL(result.url);
            access_token = url.searchParams.get('access_token');
            refresh_token = url.searchParams.get('refresh_token');
          }

          console.log('Tokens found:', { 
            hasAccessToken: !!access_token, 
            hasRefreshToken: !!refresh_token 
          });

          if (access_token && refresh_token) {
            console.log('Setting session with tokens...');
            const { data: sessionData, error: sessionError } = await supabase.auth.setSession({
              access_token,
              refresh_token,
            });

            if (sessionError) {
              console.error('Error setting session:', sessionError);
              return { error: sessionError };
            }

            // Create or update user in database
            if (sessionData?.session?.user) {
              const username = sessionData.session.user.user_metadata?.full_name ||
                              sessionData.session.user.user_metadata?.name ||
                              sessionData.session.user.email?.split('@')[0] ||
                              'user';
              
              console.log('Creating/updating user:', username);
              await createOrUpdateUser(sessionData.session.user, username);

              const userData = {
                ...sessionData.session.user,
                username: username
              };

              await persistAuthState({ user: userData });
              setUser(userData);
              await getFollowing(sessionData.session.user.id);
            }

            return { error: null };
          } else {
            console.error('No tokens found in callback URL');
            return { 
              error: { 
                message: 'Failed to extract tokens from callback URL. Please try again.',
                name: 'OAuthError',
                status: 400
              } as AuthError 
            };
          }
        } else if (result.type === 'cancel') {
          console.log('User cancelled OAuth flow');
          return { 
            error: { 
              message: 'Google sign in was cancelled',
              name: 'OAuthCancelled',
              status: 400
            } as AuthError 
          };
        } else {
          console.error('OAuth flow failed with type:', result.type);
          return { 
            error: { 
              message: 'Failed to complete Google sign in',
              name: 'OAuthError',
              status: 400
            } as AuthError 
          };
        }
      }

      return { error: null };
    } catch (err) {
      console.error('Unexpected error during Google sign in:', err);
      return { error: err as AuthError };
    }
  };

  const signOut = async () => {
    await AsyncStorage.removeItem(STORAGE_KEY);
    const { error } = await supabase.auth.signOut();
    return { error };
  };

  const resetPassword = async (email: string) => {
    try {
      // Use the app's URL scheme for deep linking
      const redirectUrl = Linking.createURL('update-password');
      
      const { error } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: redirectUrl,
      });

      if (error) {
        console.error('Password reset error:', error.message);
        return { error };
      }

      return {
        error: null,
        message: 'Password reset instructions have been sent to your email'
      };
    } catch (err) {
      console.error('Unexpected error during password reset:', err);
      return { error: err as AuthError };
    }
  };

  const updatePassword = async (password: string) => {
    try {
      const { error } = await supabase.auth.updateUser({
        password: password
      });

      if (error) {
        console.error('Password update error:', error.message);
        return { error };
      }

      return { error: null };
    } catch (err) {
      console.error('Unexpected error during password update:', err);
      return { error: err as AuthError };
    }
  };

  // Fetch following data when user changes
  useEffect(() => {
    if (user?.id) {
      getFollowing(user.id);
    }
  }, [user?.id, getFollowing]);

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        following,
        followers,
        myFollowing,
        signIn,
        signUp,
        signInWithGoogle,
        signOut,
        resetPassword,
        updatePassword,
        getFollowing
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};