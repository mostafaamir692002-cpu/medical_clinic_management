import { supabase } from '@/lib/supabaseClient';

export interface Invoice {
    id: string;
    visit_id: string | null;
    patient_id: string;
    branch_id: string | null;
    total_amount: number;
    discount_amount: number;
    tax_amount: number;
    final_amount: number;
    status: 'draft' | 'issued' | 'paid' | 'partially_paid' | 'void';
    created_at: string;
    updated_at: string;

    // Joins
    patients?: { full_name: string; phone: string };
    visits?: { id: string; check_in_time: string };
}

export interface Payment {
    id: string;
    invoice_id: string;
    amount: number;
    method: 'cash' | 'card' | 'insurance' | 'transfer';
    reference_no: string | null;
    recorded_by: string | null;
    created_at: string;
}

export const invoiceService = {
    async getAll(status?: string) {
        let q = supabase
            .from('invoices')
            .select('*, patients(full_name, phone)')
            .order('created_at', { ascending: false })
            .limit(100);

        if (status) {
            q = q.eq('status', status);
        }

        const { data, error } = await q;
        if (error) throw error;
        return data as Invoice[];
    },

    async getById(id: string) {
        const { data, error } = await supabase
            .from('invoices')
            .select('*, patients(*), visits(*)')
            .eq('id', id)
            .single();

        if (error) throw error;
        return data as Invoice;
    },

    async createFromVisit(visitId: string, patientId: string, branchId: string | null, items: { name: string; price: number; quantity: number }[]) {
        const total = items.reduce((sum, i) => sum + i.price * i.quantity, 0);
        const taxRate = 0.15; // 15% VAT
        const tax = Math.round(total * taxRate * 100) / 100;

        const { data, error } = await supabase
            .from('invoices')
            .insert([{
                visit_id: visitId,
                patient_id: patientId,
                branch_id: branchId,
                total_amount: total,
                discount_amount: 0,
                tax_amount: tax,
                final_amount: total + tax,
                status: 'issued',
            }])
            .select()
            .single();

        if (error) throw error;
        return data as Invoice;
    },

    async recordPayment(invoiceId: string, payment: Partial<Payment>) {
        const { data: paymentData, error: paymentError } = await supabase
            .from('payments')
            .insert([{ ...payment, invoice_id: invoiceId }])
            .select()
            .single();

        if (paymentError) throw paymentError;

        // Check if fully paid
        const { data: invoice } = await supabase
            .from('invoices')
            .select('final_amount')
            .eq('id', invoiceId)
            .single();

        const { data: allPayments } = await supabase
            .from('payments')
            .select('amount')
            .eq('invoice_id', invoiceId);

        const paidTotal = (allPayments || []).reduce((sum, p) => sum + p.amount, 0);

        if (invoice && paidTotal >= invoice.final_amount) {
            await supabase.from('invoices').update({ status: 'paid' }).eq('id', invoiceId);
        } else if (paidTotal > 0) {
            await supabase.from('invoices').update({ status: 'partially_paid' }).eq('id', invoiceId);
        }

        return paymentData as Payment;
    },

    async getPaymentsForInvoice(invoiceId: string) {
        const { data, error } = await supabase
            .from('payments')
            .select('*')
            .eq('invoice_id', invoiceId)
            .order('created_at', { ascending: false });

        if (error) throw error;
        return data as Payment[];
    }
};
