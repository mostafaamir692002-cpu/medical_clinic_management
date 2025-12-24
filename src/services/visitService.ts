import { supabase } from '@/lib/supabaseClient';

export interface Visit {
    id: string;
    patient_id: string;
    doctor_id: string | null;
    branch_id: string | null;
    appointment_id: string | null;
    status: 'waiting' | 'in_progress' | 'payment_pending' | 'completed' | 'cancelled';
    check_in_time: string;
    check_out_time: string | null;
    chief_complaint: string | null;
    diagnosis: string | null;
    doctor_notes: string | null;
    vitals: any | null; // jsonb
    created_at: string;

    // Joins
    patients?: { full_name: string; phone: string; gender: string; date_of_birth: string };
    users?: { full_name: string }; // doctor
}

export const visitService = {
    async getActiveVisits() {
        const { data, error } = await supabase
            .from('visits')
            .select('*, patients(full_name, phone, gender, date_of_birth)')
            .in('status', ['waiting', 'in_progress', 'payment_pending'])
            .order('check_in_time', { ascending: true });

        if (error) throw error;
        return data as Visit[];
    },

    async getVisitById(id: string) {
        const { data, error } = await supabase
            .from('visits')
            .select('*, patients(*)')
            .eq('id', id)
            .single();

        if (error) throw error;
        return data as Visit;
    },

    async createVisit(visit: Partial<Visit>) {
        const { data, error } = await supabase
            .from('visits')
            .insert([visit])
            .select()
            .single();

        if (error) throw error;
        return data as Visit;
    },

    async updateVisit(id: string, updates: Partial<Visit>) {
        const { data, error } = await supabase
            .from('visits')
            .update(updates)
            .eq('id', id)
            .select()
            .single();

        if (error) throw error;
        return data as Visit;
    }
};
