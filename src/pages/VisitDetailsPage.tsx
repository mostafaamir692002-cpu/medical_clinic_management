import React, { useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useVisitsStore } from '@/store/visitsStore';

const VisitDetailsPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const { visits, fetchVisits, selectedVisit, selectVisit, updateVisitStatus } = useVisitsStore();

  useEffect(() => {
    // Ensure visits are loaded
    if (!visits || visits.length === 0) {
      fetchVisits();
    }
  }, []);

  const visit = selectedVisit?.id === id ? selectedVisit : visits.find((v) => v.id === id) || null;

  useEffect(() => {
    if (visit) selectVisit(visit);
  }, [visit]);

  if (!visit) {
    return <div>تحميل بيانات الزيارة...</div>;
  }

  const handleStart = async () => {
    await updateVisitStatus(visit.id, 'in_progress');
  };

  const handleComplete = async () => {
    // Basic validation could go here before completing
    await updateVisitStatus(visit.id, 'completed');
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-semibold">تفاصيل الزيارة</h2>
        <div>
          <Link to={`/visits/${visit.id}/edit`} className="btn btn-outline ml-2">تعديل</Link>
          {visit.status === 'scheduled' && (
            <button onClick={handleStart} className="btn btn-primary">بدء الزيارة</button>
          )}
          {visit.status === 'in_progress' && (
            <button onClick={handleComplete} className="btn btn-success">إنهاء الزيارة</button>
          )}
        </div>
      </div>

      <div className="bg-white shadow rounded p-4">
        <h3 className="text-lg font-medium">معلومات عامة</h3>
        <div className="grid grid-cols-2 gap-4 mt-3">
          <div>
            <p className="text-sm text-muted-foreground">المريض</p>
            <p>{visit.patient?.full_name}</p>
          </div>
          <div>
            <p className="text-sm text-muted-foreground">الطبيب</p>
            <p>{visit.doctor?.name}</p>
          </div>
          <div>
            <p className="text-sm text-muted-foreground">النوع</p>
            <p>{visit.visit_type}</p>
          </div>
          <div>
            <p className="text-sm text-muted-foreground">التاريخ</p>
            <p>{new Date(visit.scheduled_date).toLocaleString()}</p>
          </div>
        </div>
      </div>

      <div className="bg-white shadow rounded p-4">
        <h3 className="text-lg font-medium">الإجراءات</h3>
        <div className="mt-3">
          {visit.procedures && visit.procedures.length > 0 ? (
            <ul className="space-y-2">
              {visit.procedures.map((p) => (
                <li key={p.id} className="p-3 border rounded flex justify-between items-center">
                  <div>
                    <p className="font-medium">{p.procedure_type}</p>
                    <p className="text-sm text-muted-foreground">السعر: {p.price}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    {p.requires_approval && <span className="text-yellow-600">موافقات مطلوبة</span>}
                    <Link to="#" className="text-blue-600 hover:underline">تفاصيل</Link>
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-muted-foreground">لا توجد إجراءات مرتبطة بهذه الزيارة</p>
          )}
        </div>
      </div>
    </div>
  );
};

export default VisitDetailsPage;
