import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { reportsService } from '@/services/reportsService';
import { useAuthStore } from '@/store/authStore';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Loader2, Users, Calendar, DollarSign, ClipboardCheck, TrendingUp, Activity } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, Legend } from 'recharts';

const ReportsPage: React.FC = () => {
    const { hasPermission } = useAuthStore();

    // Queries
    const { data: stats, isLoading: loadingStats } = useQuery({
        queryKey: ['dashboard-stats'],
        queryFn: reportsService.getDashboardStats,
    });

    const { data: revenueData = [], isLoading: loadingRevenue } = useQuery({
        queryKey: ['revenue-by-day'],
        queryFn: () => reportsService.getRevenueByDay(7),
    });

    const { data: visitsByStatus = [], isLoading: loadingVisits } = useQuery({
        queryKey: ['visits-by-status'],
        queryFn: reportsService.getVisitsByStatus,
    });

    const { data: topDoctors = [], isLoading: loadingDoctors } = useQuery({
        queryKey: ['top-doctors'],
        queryFn: () => reportsService.getTopDoctorsByVisits(5),
    });

    if (!hasPermission('view_reports')) {
        return (
            <div className="text-center py-12">
                <p className="text-gray-500 text-lg">ليس لديك صلاحية الوصول لهذه الصفحة</p>
            </div>
        );
    }

    const COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042', '#8884d8'];

    const getStatusLabel = (status: string) => {
        switch (status) {
            case 'waiting': return 'في الانتظار';
            case 'in_progress': return 'في العيادة';
            case 'payment_pending': return 'بانتظار الدفع';
            case 'completed': return 'مكتمل';
            case 'cancelled': return 'ملغي';
            default: return status;
        }
    };

    return (
        <div className="space-y-6" dir="rtl">
            <div>
                <h1 className="text-3xl font-bold text-gray-900">التقارير والإحصائيات</h1>
                <p className="text-gray-600 mt-2">نظرة عامة على أداء العيادة</p>
            </div>

            {/* Summary Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                <Card>
                    <CardHeader className="flex flex-row items-center justify-between pb-2">
                        <CardTitle className="text-sm font-medium text-muted-foreground">إجمالي المرضى</CardTitle>
                        <Users className="h-5 w-5 text-blue-500" />
                    </CardHeader>
                    <CardContent>
                        {loadingStats ? (
                            <Loader2 className="h-6 w-6 animate-spin" />
                        ) : (
                            <div className="text-3xl font-bold">{stats?.totalPatients || 0}</div>
                        )}
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader className="flex flex-row items-center justify-between pb-2">
                        <CardTitle className="text-sm font-medium text-muted-foreground">زيارات اليوم</CardTitle>
                        <Calendar className="h-5 w-5 text-green-500" />
                    </CardHeader>
                    <CardContent>
                        {loadingStats ? (
                            <Loader2 className="h-6 w-6 animate-spin" />
                        ) : (
                            <div className="text-3xl font-bold">{stats?.totalVisitsToday || 0}</div>
                        )}
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader className="flex flex-row items-center justify-between pb-2">
                        <CardTitle className="text-sm font-medium text-muted-foreground">إيرادات اليوم</CardTitle>
                        <DollarSign className="h-5 w-5 text-emerald-500" />
                    </CardHeader>
                    <CardContent>
                        {loadingStats ? (
                            <Loader2 className="h-6 w-6 animate-spin" />
                        ) : (
                            <div className="text-3xl font-bold">{(stats?.totalRevenueToday || 0).toFixed(2)} <span className="text-sm">ر.س</span></div>
                        )}
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader className="flex flex-row items-center justify-between pb-2">
                        <CardTitle className="text-sm font-medium text-muted-foreground">موافقات معلقة</CardTitle>
                        <ClipboardCheck className="h-5 w-5 text-orange-500" />
                    </CardHeader>
                    <CardContent>
                        {loadingStats ? (
                            <Loader2 className="h-6 w-6 animate-spin" />
                        ) : (
                            <div className="text-3xl font-bold">{stats?.pendingApprovals || 0}</div>
                        )}
                    </CardContent>
                </Card>
            </div>

            {/* Charts Row */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Revenue Chart */}
                <Card>
                    <CardHeader>
                        <CardTitle className="flex items-center gap-2">
                            <TrendingUp className="h-5 w-5" />
                            الإيرادات (آخر 7 أيام)
                        </CardTitle>
                    </CardHeader>
                    <CardContent>
                        {loadingRevenue ? (
                            <div className="flex justify-center py-12">
                                <Loader2 className="h-8 w-8 animate-spin text-blue-500" />
                            </div>
                        ) : revenueData.length === 0 ? (
                            <div className="text-center py-12 text-gray-500">لا توجد بيانات</div>
                        ) : (
                            <ResponsiveContainer width="100%" height={300}>
                                <BarChart data={revenueData}>
                                    <CartesianGrid strokeDasharray="3 3" />
                                    <XAxis dataKey="date" tick={{ fontSize: 12 }} />
                                    <YAxis tick={{ fontSize: 12 }} />
                                    <Tooltip formatter={(value: number) => [`${value.toFixed(2)} ر.س`, 'الإيرادات']} />
                                    <Bar dataKey="revenue" fill="#3b82f6" radius={[4, 4, 0, 0]} />
                                </BarChart>
                            </ResponsiveContainer>
                        )}
                    </CardContent>
                </Card>

                {/* Visits by Status Pie Chart */}
                <Card>
                    <CardHeader>
                        <CardTitle className="flex items-center gap-2">
                            <Activity className="h-5 w-5" />
                            الزيارات حسب الحالة
                        </CardTitle>
                    </CardHeader>
                    <CardContent>
                        {loadingVisits ? (
                            <div className="flex justify-center py-12">
                                <Loader2 className="h-8 w-8 animate-spin text-blue-500" />
                            </div>
                        ) : visitsByStatus.length === 0 ? (
                            <div className="text-center py-12 text-gray-500">لا توجد بيانات</div>
                        ) : (
                            <ResponsiveContainer width="100%" height={300}>
                                <PieChart>
                                    <Pie
                                        data={visitsByStatus.map(v => ({ ...v, name: getStatusLabel(v.status) }))}
                                        dataKey="count"
                                        nameKey="name"
                                        cx="50%"
                                        cy="50%"
                                        outerRadius={100}
                                        label={({ name, count }) => `${name}: ${count}`}
                                    >
                                        {visitsByStatus.map((_, index) => (
                                            <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                                        ))}
                                    </Pie>
                                    <Tooltip />
                                    <Legend />
                                </PieChart>
                            </ResponsiveContainer>
                        )}
                    </CardContent>
                </Card>
            </div>

            {/* Top Doctors */}
            <Card>
                <CardHeader>
                    <CardTitle>أكثر الأطباء نشاطاً</CardTitle>
                    <CardDescription>حسب عدد الزيارات</CardDescription>
                </CardHeader>
                <CardContent>
                    {loadingDoctors ? (
                        <div className="flex justify-center py-8">
                            <Loader2 className="h-8 w-8 animate-spin text-blue-500" />
                        </div>
                    ) : topDoctors.length === 0 ? (
                        <div className="text-center py-8 text-gray-500">لا توجد بيانات</div>
                    ) : (
                        <div className="space-y-4">
                            {topDoctors.map((doc, i) => (
                                <div key={i} className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
                                    <div className="flex items-center gap-3">
                                        <div className="w-8 h-8 bg-blue-100 text-blue-600 rounded-full flex items-center justify-center font-bold">
                                            {i + 1}
                                        </div>
                                        <span className="font-medium">{doc.name}</span>
                                    </div>
                                    <div className="text-lg font-semibold text-blue-600">{doc.count} زيارة</div>
                                </div>
                            ))}
                        </div>
                    )}
                </CardContent>
            </Card>
        </div>
    );
};

export default ReportsPage;
