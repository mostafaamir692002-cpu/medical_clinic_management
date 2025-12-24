import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { approvalsService, Approval } from '@/services/approvalsService';
import { useAuthStore } from '@/store/authStore';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { toast } from '@/hooks/use-toast';
import { Loader2, CheckCircle, XCircle, Clock, Eye } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import { Textarea } from '@/components/ui/textarea';

const ApprovalsPage: React.FC = () => {
  const queryClient = useQueryClient();
  const { user, hasRole } = useAuthStore();
  const [activeTab, setActiveTab] = useState('pending');
  const [selectedApproval, setSelectedApproval] = useState<Approval | null>(null);
  const [notes, setNotes] = useState('');
  const [dialogMode, setDialogMode] = useState<'view' | 'approve' | 'reject'>('view');

  // Queries
  const { data: pendingApprovals = [], isLoading: loadingPending } = useQuery({
    queryKey: ['approvals', 'pending'],
    queryFn: () => approvalsService.getPending(),
    enabled: activeTab === 'pending',
  });

  const { data: allApprovals = [], isLoading: loadingAll } = useQuery({
    queryKey: ['approvals', 'all'],
    queryFn: () => approvalsService.getAll(),
    enabled: activeTab === 'history',
  });

  // Mutations
  const applyMutation = useMutation({
    mutationFn: ({ id, action }: { id: string; action: 'approve' | 'reject' }) =>
      approvalsService.applyApproval(id, user?.id || '', action, notes),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['approvals'] });
      toast({
        title: variables.action === 'approve' ? 'تمت الموافقة' : 'تم الرفض',
        description: variables.action === 'approve' ? 'تم اعتماد الطلب بنجاح' : 'تم رفض الطلب',
      });
      setSelectedApproval(null);
      setNotes('');
    },
    onError: (err: any) => {
      toast({ title: 'خطأ', description: err.message, variant: 'destructive' });
    },
  });

  const handleAction = (action: 'approve' | 'reject') => {
    if (selectedApproval) {
      applyMutation.mutate({ id: selectedApproval.id, action });
    }
  };

  const openDialog = (approval: Approval, mode: 'view' | 'approve' | 'reject') => {
    setSelectedApproval(approval);
    setDialogMode(mode);
    setNotes('');
  };

  const getTypeLabel = (type: string) => {
    switch (type) {
      case 'discount': return 'خصم';
      case 'free_session': return 'جلسة مجانية';
      case 'void_invoice': return 'إلغاء فاتورة';
      default: return type;
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'pending': return <Badge variant="outline" className="bg-yellow-50 text-yellow-700 border-yellow-200"><Clock className="h-3 w-3 mr-1" /> معلق</Badge>;
      case 'approved': return <Badge variant="outline" className="bg-green-50 text-green-700 border-green-200"><CheckCircle className="h-3 w-3 mr-1" /> موافق عليه</Badge>;
      case 'rejected': return <Badge variant="outline" className="bg-red-50 text-red-700 border-red-200"><XCircle className="h-3 w-3 mr-1" /> مرفوض</Badge>;
      default: return <Badge>{status}</Badge>;
    }
  };

  if (!hasRole(['branch_manager', 'admin'])) {
    return (
      <div className="text-center py-12">
        <p className="text-gray-500 text-lg">ليس لديك صلاحية الوصول لهذه الصفحة</p>
      </div>
    );
  }

  const displayApprovals = activeTab === 'pending' ? pendingApprovals : allApprovals;
  const isLoading = activeTab === 'pending' ? loadingPending : loadingAll;

  return (
    <div className="space-y-6" dir="rtl">
      <div>
        <h1 className="text-3xl font-bold text-gray-900">إدارة الموافقات</h1>
        <p className="text-gray-600 mt-2">مراجعة واعتماد طلبات الخصومات والجلسات المجانية</p>
      </div>

      <Card>
        <CardHeader>
          <Tabs value={activeTab} onValueChange={setActiveTab}>
            <TabsList>
              <TabsTrigger value="pending" className="gap-2">
                <Clock className="h-4 w-4" />
                المعلقة ({pendingApprovals.length})
              </TabsTrigger>
              <TabsTrigger value="history" className="gap-2">
                السجل الكامل
              </TabsTrigger>
            </TabsList>
          </Tabs>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="flex justify-center py-12">
              <Loader2 className="h-8 w-8 animate-spin text-blue-500" />
            </div>
          ) : displayApprovals.length === 0 ? (
            <div className="text-center py-12 text-gray-500">
              {activeTab === 'pending' ? 'لا توجد طلبات معلقة' : 'لا يوجد سجل موافقات'}
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>النوع</TableHead>
                  <TableHead>المبلغ / النسبة</TableHead>
                  <TableHead>الطالب</TableHead>
                  <TableHead>التاريخ</TableHead>
                  <TableHead>الحالة</TableHead>
                  <TableHead>الإجراءات</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {displayApprovals.map((app) => (
                  <TableRow key={app.id}>
                    <TableCell className="font-medium">{getTypeLabel(app.type)}</TableCell>
                    <TableCell>
                      {app.amount ? `${app.amount} ر.س` : ''}
                      {app.discount_pct ? ` (${app.discount_pct}%)` : ''}
                      {!app.amount && !app.discount_pct && '-'}
                    </TableCell>
                    <TableCell>{app.requester?.full_name || '-'}</TableCell>
                    <TableCell>{new Date(app.created_at).toLocaleString('ar-SA')}</TableCell>
                    <TableCell>{getStatusBadge(app.status)}</TableCell>
                    <TableCell>
                      <div className="flex gap-2">
                        <Button variant="ghost" size="sm" onClick={() => openDialog(app, 'view')}>
                          <Eye className="h-4 w-4" />
                        </Button>
                        {app.status === 'pending' && (
                          <>
                            <Button
                              variant="ghost"
                              size="sm"
                              className="text-green-600 hover:text-green-700 hover:bg-green-50"
                              onClick={() => openDialog(app, 'approve')}
                            >
                              <CheckCircle className="h-4 w-4 ml-1" />
                              موافقة
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              className="text-red-600 hover:text-red-700 hover:bg-red-50"
                              onClick={() => openDialog(app, 'reject')}
                            >
                              <XCircle className="h-4 w-4 ml-1" />
                              رفض
                            </Button>
                          </>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      {/* Action Dialog */}
      <Dialog open={!!selectedApproval} onOpenChange={(open) => !open && setSelectedApproval(null)}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>
              {dialogMode === 'view' && 'تفاصيل الطلب'}
              {dialogMode === 'approve' && 'تأكيد الموافقة'}
              {dialogMode === 'reject' && 'تأكيد الرفض'}
            </DialogTitle>
            <DialogDescription>
              {getTypeLabel(selectedApproval?.type || '')} - {selectedApproval?.entity_type}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-4">
            <div className="grid grid-cols-2 gap-4 text-sm">
              <div>
                <span className="text-muted-foreground">المبلغ:</span>
                <p className="font-medium">{selectedApproval?.amount ? `${selectedApproval.amount} ر.س` : '-'}</p>
              </div>
              <div>
                <span className="text-muted-foreground">النسبة:</span>
                <p className="font-medium">{selectedApproval?.discount_pct ? `${selectedApproval.discount_pct}%` : '-'}</p>
              </div>
            </div>

            {selectedApproval?.reason && (
              <div>
                <span className="text-muted-foreground text-sm">السبب:</span>
                <p className="bg-muted p-2 rounded mt-1">{selectedApproval.reason}</p>
              </div>
            )}

            {(dialogMode === 'approve' || dialogMode === 'reject') && (
              <div>
                <span className="text-sm text-muted-foreground">ملاحظات (اختياري):</span>
                <Textarea
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="أضف ملاحظاتك هنا..."
                  className="mt-1"
                />
              </div>
            )}
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setSelectedApproval(null)}>إغلاق</Button>
            {dialogMode === 'approve' && (
              <Button
                className="bg-green-600 hover:bg-green-700"
                onClick={() => handleAction('approve')}
                disabled={applyMutation.isPending}
              >
                {applyMutation.isPending && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
                تأكيد الموافقة
              </Button>
            )}
            {dialogMode === 'reject' && (
              <Button
                variant="destructive"
                onClick={() => handleAction('reject')}
                disabled={applyMutation.isPending}
              >
                {applyMutation.isPending && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
                تأكيد الرفض
              </Button>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default ApprovalsPage;
