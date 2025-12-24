import React, { useEffect } from 'react';
import { useAuthStore } from '@/store/authStore';
import { usePatientsStore } from '@/store/patientsStore';
import { useVisitsStore } from '@/store/visitsStore';
import { useApprovalsStore } from '@/store/approvalsStore';
import { useInvoicesStore } from '@/store/invoicesStore';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Users,
  Calendar,
  DollarSign,
  ClipboardCheck,
  TrendingUp,
  Clock,
  CheckCircle,
  AlertCircle,
} from 'lucide-react';

const DashboardPage: React.FC = () => {
  const { user } = useAuthStore();
  const { patients, fetchPatients } = usePatientsStore();
  const { visits, fetchVisits } = useVisitsStore();
  const { pendingApprovals, fetchPendingApprovals } = useApprovalsStore();
  const { invoices, fetchInvoices } = useInvoicesStore();

  useEffect(() => {
    // Fetch initial data
    fetchPatients();
    fetchVisits();
    fetchPendingApprovals();
    fetchInvoices();
  }, []);

  // Calculate statistics
  const todayVisits = visits.filter(visit => {
    const today = new Date().toDateString();
    const visitDate = new Date(visit.scheduled_date).toDateString();
    return today === visitDate;
  });

  const completedVisitsToday = todayVisits.filter(visit => visit.status === 'completed');
  const pendingVisitsToday = todayVisits.filter(visit => visit.status === 'scheduled' || visit.status === 'in_progress');

  const totalRevenue = invoices
    .filter(invoice => invoice.status === 'paid')
    .reduce((sum, invoice) => sum + invoice.final_amount, 0);

  const pendingPayments = invoices
    .filter(invoice => invoice.status === 'pending' || invoice.status === 'partially_paid')
    .reduce((sum, invoice) => sum + (invoice.final_amount - invoice.paid), 0);

  const stats = [
    {
      title: 'إجمالي المرضى',
      value: patients.length.toString(),
      description: 'مريض مسجل في النظام',
      icon: Users,
      color: 'text-blue-600',
      bgColor: 'bg-blue-100',
    },
    {
      title: 'زيارات اليوم',
      value: todayVisits.length.toString(),
      description: `${completedVisitsToday.length} مكتملة، ${pendingVisitsToday.length} معلقة`,
      icon: Calendar,
      color: 'text-green-600',
      bgColor: 'bg-green-100',
    },
    {
      title: 'الإيرادات الشهرية',
      value: `${totalRevenue.toLocaleString()} ر.س`,
      description: 'إجمالي المدفوعات المحصلة',
      icon: DollarSign,
      color: 'text-emerald-600',
      bgColor: 'bg-emerald-100',
    },
    {
      title: 'الموافقات المعلقة',
      value: pendingApprovals.length.toString(),
      description: 'تحتاج إلى مراجعة',
      icon: ClipboardCheck,
      color: 'text-orange-600',
      bgColor: 'bg-orange-100',
    },
  ];

  const recentVisits = visits
    .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
    .slice(0, 5);

  const getStatusBadge = (status: string) => {
    const statusConfig = {
      scheduled: { label: 'مجدولة', variant: 'secondary' as const },
      in_progress: { label: 'جارية', variant: 'default' as const },
      completed: { label: 'مكتملة', variant: 'success' as const },
      cancelled: { label: 'ملغية', variant: 'destructive' as const },
    };
    
    const config = statusConfig[status as keyof typeof statusConfig] || statusConfig.scheduled;
    return <Badge variant={config.variant}>{config.label}</Badge>;
  };

  return (
    <div className="space-y-6" dir="rtl">
      {/* Welcome Header */}
      <div>
        <h1 className="text-3xl font-bold text-gray-900">
          مرحباً، {user?.name}
        </h1>
        <p className="text-gray-600 mt-2">
          نظرة عامة على أنشطة العيادة اليوم
        </p>
      </div>

      {/* Statistics Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {stats.map((stat, index) => (
          <Card key={index}>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-gray-600">
                {stat.title}
              </CardTitle>
              <div className={`p-2 rounded-full ${stat.bgColor}`}>
                <stat.icon className={`h-4 w-4 ${stat.color}`} />
              </div>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stat.value}</div>
              <p className="text-xs text-gray-600 mt-1">
                {stat.description}
              </p>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recent Visits */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Calendar className="h-5 w-5" />
              الزيارات الأخيرة
            </CardTitle>
            <CardDescription>
              آخر 5 زيارات في النظام
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {recentVisits.length > 0 ? (
                recentVisits.map((visit) => (
                  <div key={visit.id} className="flex items-center justify-between p-3 border rounded-lg">
                    <div className="flex-1">
                      <p className="font-medium">{visit.patient?.full_name}</p>
                      <p className="text-sm text-gray-600">
                        {visit.visit_type} - {new Date(visit.scheduled_date).toLocaleDateString('ar-SA')}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      {getStatusBadge(visit.status)}
                    </div>
                  </div>
                ))
              ) : (
                <p className="text-gray-500 text-center py-4">
                  لا توجد زيارات حديثة
                </p>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Pending Approvals */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <ClipboardCheck className="h-5 w-5" />
              الموافقات المعلقة
            </CardTitle>
            <CardDescription>
              طلبات تحتاج إلى موافقة
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {pendingApprovals.length > 0 ? (
                pendingApprovals.slice(0, 3).map((approval) => (
                  <div key={approval.id} className="flex items-center justify-between p-3 border rounded-lg">
                    <div className="flex-1">
                      <p className="font-medium">{approval.reason}</p>
                      <p className="text-sm text-gray-600">
                        طلب من: {approval.requester?.name}
                      </p>
                      {approval.amount && (
                        <p className="text-sm text-green-600">
                          المبلغ: {approval.amount} ر.س
                        </p>
                      )}
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge variant="outline">
                        {approval.type === 'discount' ? 'خصم' : 
                         approval.type === 'free_session' ? 'جلسة مجانية' : 
                         'إجراء خاص'}
                      </Badge>
                    </div>
                  </div>
                ))
              ) : (
                <p className="text-gray-500 text-center py-4">
                  لا توجد موافقات معلقة
                </p>
              )}
              {pendingApprovals.length > 3 && (
                <Button variant="outline" className="w-full">
                  عرض جميع الموافقات ({pendingApprovals.length})
                </Button>
              )}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Quick Actions */}
      <Card>
        <CardHeader>
          <CardTitle>الإجراءات السريعة</CardTitle>
          <CardDescription>
            الإجراءات الأكثر استخداماً
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <Button variant="outline" className="h-20 flex flex-col gap-2">
              <Users className="h-6 w-6" />
              <span>مريض جديد</span>
            </Button>
            <Button variant="outline" className="h-20 flex flex-col gap-2">
              <Calendar className="h-6 w-6" />
              <span>زيارة جديدة</span>
            </Button>
            <Button variant="outline" className="h-20 flex flex-col gap-2">
              <DollarSign className="h-6 w-6" />
              <span>فاتورة جديدة</span>
            </Button>
            <Button variant="outline" className="h-20 flex flex-col gap-2">
              <TrendingUp className="h-6 w-6" />
              <span>التقارير</span>
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default DashboardPage;