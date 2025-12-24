import { supabase } from '@/lib/supabaseClient';

export interface DashboardStats {
    totalPatients: number;
    totalVisitsToday: number;
    totalRevenueToday: number;
    pendingApprovals: number;
}

export interface RevenueByDay {
    date: string;
    revenue: number;
}

export interface VisitsByStatus {
    status: string;
    count: number;
}

export const reportsService = {
    async getDashboardStats(): Promise<DashboardStats> {
        const today = new Date().toISOString().split('T')[0];

        // Total Patients
        const { count: totalPatients } = await supabase
            .from('patients')
            .select('*', { count: 'exact', head: true });

        // Today's Visits
        const { count: totalVisitsToday } = await supabase
            .from('visits')
            .select('*', { count: 'exact', head: true })
            .gte('check_in_time', today)
            .lt('check_in_time', `${today}T23:59:59`);

        // Today's Revenue (from paid invoices)
        const { data: todayInvoices } = await supabase
            .from('invoices')
            .select('final_amount')
            .eq('status', 'paid')
            .gte('created_at', today);

        const totalRevenueToday = (todayInvoices || []).reduce((sum, inv) => sum + (inv.final_amount || 0), 0);

        // Pending Approvals
        const { count: pendingApprovals } = await supabase
            .from('approvals')
            .select('*', { count: 'exact', head: true })
            .eq('status', 'pending');

        return {
            totalPatients: totalPatients || 0,
            totalVisitsToday: totalVisitsToday || 0,
            totalRevenueToday,
            pendingApprovals: pendingApprovals || 0,
        };
    },

    async getRevenueByDay(days: number = 7): Promise<RevenueByDay[]> {
        const startDate = new Date();
        startDate.setDate(startDate.getDate() - days);

        const { data: invoices } = await supabase
            .from('invoices')
            .select('final_amount, created_at')
            .eq('status', 'paid')
            .gte('created_at', startDate.toISOString())
            .order('created_at', { ascending: true });

        // Group by day
        const byDay: Record<string, number> = {};
        (invoices || []).forEach((inv) => {
            const day = inv.created_at.split('T')[0];
            byDay[day] = (byDay[day] || 0) + inv.final_amount;
        });

        return Object.entries(byDay).map(([date, revenue]) => ({ date, revenue }));
    },

    async getVisitsByStatus(): Promise<VisitsByStatus[]> {
        const { data } = await supabase
            .from('visits')
            .select('status');

        const counts: Record<string, number> = {};
        (data || []).forEach((v) => {
            counts[v.status] = (counts[v.status] || 0) + 1;
        });

        return Object.entries(counts).map(([status, count]) => ({ status, count }));
    },

    async getTopDoctorsByVisits(limit: number = 5) {
        const { data } = await supabase
            .from('visits')
            .select('doctor_id, users!visits_doctor_id_fkey(full_name)')
            .not('doctor_id', 'is', null);

        const counts: Record<string, { name: string; count: number }> = {};
        (data || []).forEach((v: any) => {
            if (v.doctor_id) {
                if (!counts[v.doctor_id]) {
                    counts[v.doctor_id] = { name: v.users?.full_name || v.doctor_id, count: 0 };
                }
                counts[v.doctor_id].count++;
            }
        });

        return Object.values(counts)
            .sort((a, b) => b.count - a.count)
            .slice(0, limit);
    },
};
