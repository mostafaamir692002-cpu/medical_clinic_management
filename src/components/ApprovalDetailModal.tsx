import React, { useEffect, useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { useApprovalsStore } from '@/store/approvalsStore';
import { useAuthStore } from '@/store/authStore';
import { toast } from '@/hooks/use-toast';

const ApprovalDetailModal: React.FC<{ approval: any | null; open: boolean; onOpenChange: (open: boolean) => void }> = ({ approval, open, onOpenChange }) => {
  const { fetchApprovals, approveRequest, rejectRequest } = useApprovalsStore();
  const { user } = useAuthStore();
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    // Whenever modal opens, ensure latest approval loaded
    if (open && approval?.id) {
      fetchApprovals({});
    }
  }, [open, approval?.id]);

  const handleApprove = async () => {
    if (!approval || !user) return;
    setLoading(true);
    const res = await approveRequest(approval.id, '', user.id);
    setLoading(false);
    if (res.success) {
      toast({ title: 'تمت الموافقة', description: 'تمت الموافقة بنجاح' });
      onOpenChange(false);
    } else {
      toast({ title: 'خطأ', description: res.error || 'حدث خطأ', variant: 'destructive' });
    }
  };

  const handleReject = async () => {
    if (!approval || !user) return;
    const notes = prompt('أدخل ملاحظات الرفض (اختياري):') || '';
    setLoading(true);
    const res = await rejectRequest(approval.id, notes, user.id);
    setLoading(false);
    if (res.success) {
      toast({ title: 'تم الرفض', description: 'تم رفض الطلب' });
      onOpenChange(false);
    } else {
      toast({ title: 'خطأ', description: res.error || 'حدث خطأ', variant: 'destructive' });
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>تفاصيل الطلب</DialogTitle>
          <DialogDescription>
            تفاصيل طلب الموافقة ومعاينة التغييرات
          </DialogDescription>
        </DialogHeader>

        {approval ? (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label>النوع</Label>
                <p>{approval.type}</p>
              </div>
              <div>
                <Label>الكيان</Label>
                <p>{approval.entity_type} - {approval.entity_id}</p>
              </div>
            </div>

            <div>
              <Label>الطالب</Label>
              <p>{approval.requester?.name || approval.requested_by}</p>
            </div>

            <div>
              <Label>السبب</Label>
              <p className="bg-gray-50 p-3 rounded">{approval.reason}</p>
            </div>

            <div className="flex justify-end gap-2">
              {approval.status === 'pending' && (
                <>
                  <Button onClick={handleReject} variant="ghost" disabled={loading}>رفض</Button>
                  <Button onClick={handleApprove} disabled={loading}>موافقة</Button>
                </>
              )}
              <Button onClick={() => onOpenChange(false)} variant="outline">إغلاق</Button>
            </div>
          </div>
        ) : (
          <div>تحميل...</div>
        )}
      </DialogContent>
    </Dialog>
  );
};

export default ApprovalDetailModal;
