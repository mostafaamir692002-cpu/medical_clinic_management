import { create } from 'zustand';
import { devtools } from 'zustand/middleware';

export interface Invoice {
  id: string;
  visit_id: string;
  patient_id: string;
  total: number;
  discount: number;
  final_amount: number;
  paid: number;
  status: 'draft' | 'pending' | 'paid' | 'partially_paid' | 'overdue' | 'cancelled';
  due_date?: string;
  notes?: string;
  created_at: string;
  updated_at: string;
  
  // Relations
  visit?: {
    id: string;
    visit_type: string;
    scheduled_date: string;
  };
  patient?: {
    id: string;
    full_name: string;
    phone: string;
  };
  payments?: Payment[];
  line_items?: InvoiceLineItem[];
}

export interface InvoiceLineItem {
  id: string;
  invoice_id: string;
  procedure_id: string;
  description: string;
  quantity: number;
  unit_price: number;
  discount: number;
  total: number;
}

export interface Payment {
  id: string;
  invoice_id: string;
  amount: number;
  method: 'cash' | 'card' | 'bank_transfer' | 'insurance';
  reference?: string;
  notes?: string;
  created_at: string;
  
  // Relations
  created_by?: {
    id: string;
    name: string;
  };
}

interface InvoicesState {
  invoices: Invoice[];
  selectedInvoice: Invoice | null;
  loading: boolean;
  
  // Actions
  fetchInvoices: (filters?: { patient_id?: string; status?: string; date_from?: string; date_to?: string }) => Promise<void>;
  createInvoice: (invoice: Omit<Invoice, 'id' | 'created_at' | 'updated_at'>) => Promise<{ success: boolean; error?: string; invoice?: Invoice }>;
  updateInvoice: (id: string, updates: Partial<Invoice>) => Promise<{ success: boolean; error?: string }>;
  addPayment: (invoiceId: string, payment: Omit<Payment, 'id' | 'invoice_id' | 'created_at'>) => Promise<{ success: boolean; error?: string }>;
  generateInvoiceFromVisit: (visitId: string) => Promise<{ success: boolean; error?: string; invoice?: Invoice }>;
  selectInvoice: (invoice: Invoice | null) => void;
  calculateInvoiceTotals: (lineItems: InvoiceLineItem[]) => { subtotal: number; totalDiscount: number; finalAmount: number };
}

export const useInvoicesStore = create<InvoicesState>()(
  devtools(
    (set, get) => ({
      invoices: [],
      selectedInvoice: null,
      loading: false,

      fetchInvoices: async (filters) => {
        try {
          set({ loading: true });
          
          // TODO: Implement Supabase query with filters
          // Mock data for now
          const mockInvoices: Invoice[] = [
            {
              id: '1',
              visit_id: '1',
              patient_id: '1',
              total: 200,
              discount: 0,
              final_amount: 200,
              paid: 200,
              status: 'paid',
              created_at: '2024-12-23T20:00:00Z',
              updated_at: '2024-12-23T20:00:00Z',
              visit: {
                id: '1',
                visit_type: 'consultation',
                scheduled_date: '2024-12-24T10:00:00Z',
              },
              patient: {
                id: '1',
                full_name: 'أحمد محمد علي',
                phone: '+966501234567',
              },
              payments: [
                {
                  id: '1',
                  invoice_id: '1',
                  amount: 200,
                  method: 'cash',
                  created_at: '2024-12-23T20:30:00Z',
                  created_by: {
                    id: 'reception_1',
                    name: 'سارة أحمد',
                  },
                },
              ],
              line_items: [
                {
                  id: '1',
                  invoice_id: '1',
                  procedure_id: '1',
                  description: 'استشارة طبية',
                  quantity: 1,
                  unit_price: 200,
                  discount: 0,
                  total: 200,
                },
              ],
            },
            {
              id: '2',
              visit_id: '2',
              patient_id: '2',
              total: 800,
              discount: 100,
              final_amount: 700,
              paid: 350,
              status: 'partially_paid',
              due_date: '2024-12-30T23:59:59Z',
              created_at: '2024-12-23T14:00:00Z',
              updated_at: '2024-12-23T16:00:00Z',
              visit: {
                id: '2',
                visit_type: 'injection',
                scheduled_date: '2024-12-23T14:00:00Z',
              },
              patient: {
                id: '2',
                full_name: 'فاطمة أحمد السالم',
                phone: '+966502345678',
              },
              payments: [
                {
                  id: '2',
                  invoice_id: '2',
                  amount: 350,
                  method: 'card',
                  created_at: '2024-12-23T16:00:00Z',
                  created_by: {
                    id: 'reception_1',
                    name: 'سارة أحمد',
                  },
                },
              ],
              line_items: [
                {
                  id: '2',
                  invoice_id: '2',
                  procedure_id: '2',
                  description: 'حقن البلازما الغنية بالصفائح الدموية',
                  quantity: 1,
                  unit_price: 800,
                  discount: 100,
                  total: 700,
                },
              ],
            },
          ];

          let filteredInvoices = mockInvoices;
          
          if (filters?.patient_id) {
            filteredInvoices = filteredInvoices.filter(inv => inv.patient_id === filters.patient_id);
          }
          
          if (filters?.status) {
            filteredInvoices = filteredInvoices.filter(inv => inv.status === filters.status);
          }

          set({ invoices: filteredInvoices, loading: false });
        } catch (error) {
          set({ loading: false });
          console.error('Error fetching invoices:', error);
        }
      },

      createInvoice: async (invoiceData) => {
        try {
          set({ loading: true });
          
          // TODO: Implement Supabase insert
          const newInvoice: Invoice = {
            ...invoiceData,
            id: Date.now().toString(),
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString(),
          };

          set((state) => ({
            invoices: [...state.invoices, newInvoice],
            loading: false,
          }));

          return { success: true, invoice: newInvoice };
        } catch (error: any) {
          set({ loading: false });
          return { success: false, error: error.message };
        }
      },

      updateInvoice: async (id, updates) => {
        try {
          set({ loading: true });
          
          // TODO: Implement Supabase update
          set((state) => ({
            invoices: state.invoices.map((invoice) =>
              invoice.id === id
                ? { ...invoice, ...updates, updated_at: new Date().toISOString() }
                : invoice
            ),
            loading: false,
          }));

          return { success: true };
        } catch (error: any) {
          set({ loading: false });
          return { success: false, error: error.message };
        }
      },

      addPayment: async (invoiceId, paymentData) => {
        try {
          set({ loading: true });
          
          // TODO: Implement Supabase insert
          const newPayment: Payment = {
            ...paymentData,
            id: Date.now().toString(),
            invoice_id: invoiceId,
            created_at: new Date().toISOString(),
          };

          set((state) => ({
            invoices: state.invoices.map((invoice) => {
              if (invoice.id === invoiceId) {
                const newPaid = invoice.paid + newPayment.amount;
                const newStatus = newPaid >= invoice.final_amount ? 'paid' : 'partially_paid';
                
                return {
                  ...invoice,
                  paid: newPaid,
                  status: newStatus,
                  payments: [...(invoice.payments || []), newPayment],
                  updated_at: new Date().toISOString(),
                };
              }
              return invoice;
            }),
            loading: false,
          }));

          return { success: true };
        } catch (error: any) {
          set({ loading: false });
          return { success: false, error: error.message };
        }
      },

      generateInvoiceFromVisit: async (visitId) => {
        try {
          set({ loading: true });
          
          // TODO: Implement visit lookup and invoice generation
          // Mock implementation
          const mockInvoice: Invoice = {
            id: Date.now().toString(),
            visit_id: visitId,
            patient_id: '1', // TODO: Get from visit
            total: 800,
            discount: 0,
            final_amount: 800,
            paid: 0,
            status: 'pending',
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString(),
          };

          set((state) => ({
            invoices: [...state.invoices, mockInvoice],
            loading: false,
          }));

          return { success: true, invoice: mockInvoice };
        } catch (error: any) {
          set({ loading: false });
          return { success: false, error: error.message };
        }
      },

      selectInvoice: (invoice) => set({ selectedInvoice: invoice }),

      calculateInvoiceTotals: (lineItems) => {
        const subtotal = lineItems.reduce((sum, item) => sum + (item.unit_price * item.quantity), 0);
        const totalDiscount = lineItems.reduce((sum, item) => sum + item.discount, 0);
        const finalAmount = subtotal - totalDiscount;
        
        return { subtotal, totalDiscount, finalAmount };
      },
    }),
    {
      name: 'invoices-store',
    }
  )
);