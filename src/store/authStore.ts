import { create } from 'zustand';
import { devtools } from 'zustand/middleware';
import { supabase } from '@/lib/supabaseClient';

export interface User {
  id: string;
  name: string;
  username: string;
  role: 'admin' | 'branch_manager' | 'doctor' | 'reception' | 'accountant' | 'nurse';
  branch_id?: string;
  created_at: string;
}

interface AuthState {
  user: User | null;
  session: any;
  loading: boolean;
  initialized: boolean;
  signIn: (email: string, pass: string) => Promise<{ success: boolean; error?: string }>;
  signOut: () => Promise<void>;
  setUser: (user: User | null) => void;
  initialize: () => Promise<void>;
  hasRole: (roles: string[]) => boolean;
  hasPermission: (permission: string) => boolean;
}

export const useAuthStore = create<AuthState>()(
  devtools(
    (set, get) => ({
      user: null,
      session: null,
      loading: true,
      initialized: false,

      signIn: async (email: string, pass: string) => {
        try {
          set({ loading: true });
          const { data, error } = await supabase.auth.signInWithPassword({
            email,
            password: pass,
          });

          if (error) throw error;
          
          if (data.session) {
            // Fetch profile
            const { data: profile } = await supabase
              .from('users')
              .select('*')
              .eq('id', data.user.id)
              .single();

             if (profile) {
               const appUser: User = {
                 id: profile.id,
                 name: profile.full_name || email,
                 username: profile.username || email,
                 role: profile.role,
                 branch_id: profile.branch_id,
                 created_at: profile.created_at
               };
               set({ user: appUser, session: data.session, loading: false });
               return { success: true };
             }
          }
          
          set({ loading: false });
          return { success: false, error: "Profile not found" };
        } catch (error: any) {
          set({ loading: false });
          return { success: false, error: error.message };
        }
      },

      signOut: async () => {
        try {
          set({ loading: true });
          await supabase.auth.signOut();
          set({ user: null, session: null, loading: false });
        } catch (error) {
          set({ loading: false });
        }
      },

      setUser: (user) => set({ user }),

      initialize: async () => {
        if (get().initialized) return;
        
        try {
          const { data: { session } } = await supabase.auth.getSession();
          set({ session });

          if (session?.user) {
            const { data: profile, error } = await supabase
              .from('users')
              .select('*')
              .eq('id', session.user.id)
              .single();
            
            if (profile && !error) {
               const appUser: User = {
                 id: profile.id,
                 name: profile.full_name || session.user.email || '',
                 username: profile.username || session.user.email || '',
                 role: profile.role,
                 branch_id: profile.branch_id,
                 created_at: profile.created_at
               };
               set({ user: appUser });
            }
          }
          set({ initialized: true, loading: false });
        } catch (e) {
          console.error("Auth init error:", e);
          set({ initialized: true, loading: false });
        }

        // Listen for changes
        supabase.auth.onAuthStateChange(async (_event, session) => {
          const currentSession = get().session;
          if (session?.access_token !== currentSession?.access_token) {
              set({ session });
              if (!session) {
                set({ user: null });
              } else if (session.user && !get().user) {
                const { data: profile } = await supabase
                  .from('users')
                  .select('*')
                  .eq('id', session.user.id)
                  .single();
                
                if (profile) {
                   const appUser: User = {
                     id: profile.id,
                     name: profile.full_name || session.user.email || '',
                     username: profile.username || session.user.email || '',
                     role: profile.role,
                     branch_id: profile.branch_id,
                     created_at: profile.created_at
                   };
                   set({ user: appUser });
                }
              }
          }
        });
      },

      hasRole: (roles: string[]) => {
        const { user } = get();
        return user ? roles.includes(user.role) : false;
      },

      hasPermission: (permission: string) => {
        const { user } = get();
        if (!user) return false;

        const permissions: Record<string, string[]> = {
          admin: ['*'],
          branch_manager: [
            'approve_discounts', 'approve_free_sessions', 'override_pricing', 
            'manage_doctors', 'view_reports', 'manage_patients', 'create_visits', 
            'view_approvals', 'view_visits', 'view_patients', 'view_invoices'
          ],
          doctor: [
            'view_assigned_patients', 'write_visit_notes', 'mark_procedures_completed', 
            'create_follow_up', 'view_visits', 'view_patients'
          ],
          reception: [
            'register_patients', 'create_visits', 'assign_procedures', 
            'view_schedules', 'view_patients', 'view_visits'
          ],
          accountant: [
            'view_invoices', 'record_payments', 'run_financial_reports', 
            'manage_billing', 'view_reports'
          ],
          nurse: ['view_patients', 'view_visits', 'record_vitals']
        };

        const userPermissions = permissions[user.role] || [];
        return userPermissions.includes('*') || userPermissions.includes(permission);
      },
    }),
    {
      name: 'auth-store',
    }
  )
);