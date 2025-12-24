import { create } from 'zustand';
import { devtools } from 'zustand/middleware';

export interface Patient {
  id: string;
  full_name: string;
  phone: string;
  gender: 'male' | 'female';
  birthdate: string;
  address?: string;
  emergency_contact?: string;
  medical_history?: string;
  insurance_info?: string;
  created_at: string;
  updated_at: string;
}

interface PatientsState {
  patients: Patient[];
  selectedPatient: Patient | null;
  loading: boolean;
  searchTerm: string;
  
  // Actions
  fetchPatients: () => Promise<void>;
  createPatient: (patient: Omit<Patient, 'id' | 'created_at' | 'updated_at'>) => Promise<{ success: boolean; error?: string }>;
  updatePatient: (id: string, updates: Partial<Patient>) => Promise<{ success: boolean; error?: string }>;
  deletePatient: (id: string) => Promise<{ success: boolean; error?: string }>;
  selectPatient: (patient: Patient | null) => void;
  setSearchTerm: (term: string) => void;
  getFilteredPatients: () => Patient[];
}

export const usePatientsStore = create<PatientsState>()(
  devtools(
    (set, get) => ({
      patients: [],
      selectedPatient: null,
      loading: false,
      searchTerm: '',

      fetchPatients: async () => {
        try {
          set({ loading: true });
          
          // TODO: Implement Supabase query
          // Mock data for now
          const mockPatients: Patient[] = [
            {
              id: '1',
              full_name: 'أحمد محمد علي',
              phone: '+966501234567',
              gender: 'male',
              birthdate: '1985-03-15',
              address: 'الرياض، حي النخيل',
              emergency_contact: '+966507654321',
              medical_history: 'إصابة في الركبة اليمنى',
              created_at: '2024-01-15T10:00:00Z',
              updated_at: '2024-01-15T10:00:00Z',
            },
            {
              id: '2',
              full_name: 'فاطمة أحمد السالم',
              phone: '+966502345678',
              gender: 'female',
              birthdate: '1990-07-22',
              address: 'جدة، حي الزهراء',
              emergency_contact: '+966508765432',
              medical_history: 'آلام في الظهر',
              created_at: '2024-01-16T14:30:00Z',
              updated_at: '2024-01-16T14:30:00Z',
            },
          ];

          set({ patients: mockPatients, loading: false });
        } catch (error) {
          set({ loading: false });
          console.error('Error fetching patients:', error);
        }
      },

      createPatient: async (patientData) => {
        try {
          set({ loading: true });
          
          // TODO: Implement Supabase insert
          const newPatient: Patient = {
            ...patientData,
            id: Date.now().toString(),
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString(),
          };

          set((state) => ({
            patients: [...state.patients, newPatient],
            loading: false,
          }));

          return { success: true };
        } catch (error: any) {
          set({ loading: false });
          return { success: false, error: error.message };
        }
      },

      updatePatient: async (id, updates) => {
        try {
          set({ loading: true });
          
          // TODO: Implement Supabase update
          set((state) => ({
            patients: state.patients.map((patient) =>
              patient.id === id
                ? { ...patient, ...updates, updated_at: new Date().toISOString() }
                : patient
            ),
            loading: false,
          }));

          return { success: true };
        } catch (error: any) {
          set({ loading: false });
          return { success: false, error: error.message };
        }
      },

      deletePatient: async (id) => {
        try {
          set({ loading: true });
          
          // TODO: Implement Supabase delete
          set((state) => ({
            patients: state.patients.filter((patient) => patient.id !== id),
            loading: false,
          }));

          return { success: true };
        } catch (error: any) {
          set({ loading: false });
          return { success: false, error: error.message };
        }
      },

      selectPatient: (patient) => set({ selectedPatient: patient }),
      
      setSearchTerm: (term) => set({ searchTerm: term }),

      getFilteredPatients: () => {
        const { patients, searchTerm } = get();
        if (!searchTerm) return patients;
        
        return patients.filter((patient) =>
          patient.full_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
          patient.phone.includes(searchTerm)
        );
      },
    }),
    {
      name: 'patients-store',
    }
  )
);