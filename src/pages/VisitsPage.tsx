import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { visitService, Visit } from '@/services/visitService';
import { Link, useNavigate } from 'react-router-dom';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Loader2, Clock, User, ArrowRight } from 'lucide-react';

const VisitsPage: React.FC = () => {
  const navigate = useNavigate();
  const { data: visits = [], isLoading } = useQuery({
    queryKey: ['active-visits'],
    queryFn: visitService.getActiveVisits,
    refetchInterval: 30000, // Refresh every 30s
  });

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'waiting': return 'bg-yellow-100 text-yellow-800';
      case 'in_progress': return 'bg-blue-100 text-blue-800';
      case 'payment_pending': return 'bg-purple-100 text-purple-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const getStatusLabel = (status: string) => {
    switch (status) {
      case 'waiting': return 'في الانتظار';
      case 'in_progress': return 'في العيادة';
      case 'payment_pending': return 'بانتظار الدفع';
      default: return status;
    }
  };

  return (
    <div className="space-y-6" dir="rtl">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">الزيارات النشطة</h1>
          <p className="text-gray-600 mt-2">متابعة حالة المرضى في العيادة حالياً</p>
        </div>
        <Link to="/visits/new">
          <Button>تسجيل زيارة جديدة</Button>
        </Link>
      </div>

      {isLoading ? (
        <div className="flex justify-center py-12">
          <Loader2 className="h-12 w-12 animate-spin text-blue-500" />
        </div>
      ) : visits.length === 0 ? (
        <div className="text-center py-12 bg-gray-50 rounded-lg border border-dashed border-gray-300">
          <p className="text-gray-500 text-lg">لا توجد زيارات نشطة حالياً</p>
          <Link to="/visits/new" className="mt-4 inline-block">
            <Button variant="outline">بدء زيارة جديدة</Button>
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {visits.map((visit) => (
            <Card key={visit.id} className="hover:shadow-md transition-shadow cursor-pointer" onClick={() => navigate(`/visits/${visit.id}`)}>
              <CardHeader className="pb-2">
                <div className="flex justify-between items-start">
                  <CardTitle className="text-lg">{visit.patients?.full_name}</CardTitle>
                  <Badge variant="outline" className={getStatusColor(visit.status)}>
                    {getStatusLabel(visit.status)}
                  </Badge>
                </div>
                <CardDescription className="flex items-center gap-1">
                  <Clock className="h-3 w-3" />
                  {new Date(visit.check_in_time).toLocaleTimeString('ar-SA', { hour: '2-digit', minute: '2-digit' })}
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-2 text-sm text-gray-600">
                  <div className="flex items-center justify-between">
                    <span>النوع:</span>
                    <span className="font-medium">كشف عام</span>
                  </div>
                  {/* We could add generic wait time calc here */}
                </div>
                <div className="mt-4 pt-4 border-t flex justify-end">
                  <Button variant="ghost" size="sm" className="gap-2 text-blue-600">
                    فتح الملف <ArrowRight className="h-4 w-4" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
};

export default VisitsPage;
