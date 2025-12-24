import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useVisitsStore } from '@/store/visitsStore';
import { usePatientsStore } from '@/store/patientsStore';

const VisitEditorPage: React.FC = () => {
  const navigate = useNavigate();
  const { createVisit } = useVisitsStore();
  const { patients, fetchPatients } = usePatientsStore();

  const [patientId, setPatientId] = useState<string>('');
  const [doctorId, setDoctorId] = useState<string>('');
  const [visitType, setVisitType] = useState<string>('consultation');
  const [scheduledDate, setScheduledDate] = useState<string>('');
  const [notes, setNotes] = useState<string>('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!patients || patients.length === 0) fetchPatients();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    const res = await createVisit({
      patient_id: patientId,
      doctor_id: doctorId || '1',
      visit_type: visitType as any,
      status: 'scheduled',
      branch_id: '1',
      scheduled_date: scheduledDate || new Date().toISOString(),
      notes,
    } as any);

    setLoading(false);

    if (res.success) {
      navigate('/visits');
    } else {
      alert('فشل إنشاء الزيارة: ' + (res.error || 'خطأ غير معروف'));
    }
  };

  return (
    <div className="max-w-2xl">
      <h2 className="text-2xl font-semibold mb-4">جدولة زيارة جديدة</h2>
      <form onSubmit={handleSubmit} className="space-y-4 bg-white p-4 rounded shadow">
        <div>
          <label className="block text-sm">المريض</label>
          <select value={patientId} onChange={(e) => setPatientId(e.target.value)} className="w-full border p-2 rounded">
            <option value="">اختر المريض</option>
            {patients.map((p) => (
              <option key={p.id} value={p.id}>{p.full_name} — {p.phone}</option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-sm">الطبيب (معرف مؤقت)</label>
          <input value={doctorId} onChange={(e) => setDoctorId(e.target.value)} placeholder="معرف الطبيب" className="w-full border p-2 rounded" />
        </div>

        <div>
          <label className="block text-sm">نوع الزيارة</label>
          <select value={visitType} onChange={(e) => setVisitType(e.target.value)} className="w-full border p-2 rounded">
            <option value="consultation">استشارة</option>
            <option value="injection">حقن</option>
            <option value="session">جلسة</option>
            <option value="follow_up">متابعة</option>
          </select>
        </div>

        <div>
          <label className="block text-sm">التاريخ والوقت</label>
          <input value={scheduledDate} onChange={(e) => setScheduledDate(e.target.value)} type="datetime-local" className="w-full border p-2 rounded" />
        </div>

        <div>
          <label className="block text-sm">ملاحظات</label>
          <textarea value={notes} onChange={(e) => setNotes(e.target.value)} className="w-full border p-2 rounded" />
        </div>

        <div className="flex justify-end">
          <button type="submit" className="btn btn-primary" disabled={loading || !patientId}>{loading ? 'جاري الحفظ...' : 'جدولة'}</button>
        </div>
      </form>
    </div>
  );
};

export default VisitEditorPage;
