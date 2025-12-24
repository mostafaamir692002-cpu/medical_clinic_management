import { supabase } from '@/lib/supabaseClient';

export interface Patient {
    id: string;
    full_name: string;
    phone: string | null;
    national_id: string | null;
    date_of_birth: string | null;
    gender: 'male' | 'female' | null;
    address: string | null;
    medical_history: string | null;
    allergies: string | null;
    branch_id: string | null;
    created_at: string;
}

export const patientService = {
    async getAll(query?: string) {
        let q = supabase
            .from('patients')
            .select('*')
            .order('created_at', { ascending: false });

        if (query) {
            q = q.or(`full_name.ilike.%${query}%,phone.ilike.%${query}%,national_id.ilike.%${query}%`);
        }

        const { data, error } = await q;
        if (error) throw error;
        return data as Patient[];
    },

    async getById(id: string) {
        const { data, error } = await supabase
            .from('patients')
            .select('*')
            .eq('id', id)
            .single();

        if (error) throw error;
        return data as Patient;
    },

    async create(patient: Partial<Patient>) {
        const { data, error } = await supabase
            .from('patients')
            .insert([patient])
            .select()
            .single();

        if (error) throw error;
        return data as Patient;
    },

    async update(id: string, updates: Partial<Patient>) {
        const { data, error } = await supabase
            .from('patients')
            .update(updates)
            .eq('id', id)
            .select()
            .single();

        if (error) throw error;
        return data as Patient;
    }
};
