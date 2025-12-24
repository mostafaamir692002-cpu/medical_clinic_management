import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { invoiceService, Invoice, Payment } from '@/services/invoiceService';
import { useAuthStore } from '@/store/authStore';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { toast } from '@/hooks/use-toast';
import { Loader2, Receipt, CreditCard, DollarSign, Eye } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';

const InvoicesPage: React.FC = () => {
  const queryClient = useQueryClient();
  const { user, hasPermission } = useAuthStore();
  const [statusFilter, setStatusFilter] = useState<string>('');
  const [selectedInvoice, setSelectedInvoice] = useState<Invoice | null>(null);
  const [paymentDialogOpen, setPaymentDialogOpen] = useState(false);
  const [paymentForm, setPaymentForm] = useState({ amount: '', method: 'cash' as Payment['method'], reference_no: '' });

  // Query
  const { data: invoices = [], isLoading } = useQuery({
    queryKey: ['invoices', statusFilter],
    queryFn: () => invoiceService.getAll(statusFilter || undefined),
  });

  // Record Payment Mutation
  const paymentMutation = useMutation({
    mutationFn: (data: { invoiceId: string; payment: Partial<Payment> }) =>
      invoiceService.recordPayment(data.invoiceId, data.payment),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['invoices'] });
      toast({ title: 'تم التسجيل', description: 'تم تسجيل الدفعة بنجاح' });
      setPaymentDialogOpen(false);
      setSelectedInvoice(null);
      setPaymentForm({ amount: '', method: 'cash', reference_no: '' });
    },
    onError: (err: any) => {
      toast({ title: 'خطأ', description: err.message, variant: 'destructive' });
    },
  });

  const handleRecordPayment = () => {
    if (!selectedInvoice || !paymentForm.amount) return;
    paymentMutation.mutate({
      invoiceId: selectedInvoice.id,
      payment: {
        amount: parseFloat(paymentForm.amount),
        method: paymentForm.method,
        reference_no: paymentForm.reference_no || null,
        recorded_by: user?.id || null,
      },
    });
  };

  const openPaymentDialog = (invoice: Invoice) => {
    setSelectedInvoice(invoice);
    setPaymentForm({ amount: String(invoice.final_amount), method: 'cash', reference_no: '' });
    setPaymentDialogOpen(true);
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'draft': return <Badge variant="outline" className="bg-gray-50">مسودة</Badge>;
      case 'issued': return <Badge variant="outline" className="bg-blue-50 text-blue-700">صادرة</Badge>;
      case 'paid': return <Badge variant="outline" className="bg-green-50 text-green-700">مدفوعة</Badge>;
      case 'partially_paid': return <Badge variant="outline" className="bg-yellow-50 text-yellow-700">مدفوعة جزئياً</Badge>;
      case 'void': return <Badge variant="outline" className="bg-red-50 text-red-700">ملغاة</Badge>;
      default: return <Badge>{status}</Badge>;
    }
  };

  if (!hasPermission('view_invoices')) {
    return (
      <div className="text-center py-12">
        <p className="text-gray-500 text-lg">ليس لديك صلاحية الوصول لهذه الصفحة</p>
      </div>
    );
  }

  return (
    <div className="space-y-6" dir="rtl">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">الفواتير</h1>
          <p className="text-gray-600 mt-2">إدارة الفواتير والمدفوعات</p>
        </div>
        {/* Future: Add "Create Invoice" button if needed */}
      </div>

      <Card>
        <CardHeader>
          <div className="flex justify-between items-center">
            <CardTitle>قائمة الفواتير</CardTitle>
            <Tabs value={statusFilter} onValueChange={setStatusFilter}>
              <TabsList>
                <TabsTrigger value="">الكل</TabsTrigger>
                <TabsTrigger value="issued">صادرة</TabsTrigger>
                <TabsTrigger value="paid">مدفوعة</TabsTrigger>
                <TabsTrigger value="partially_paid">جزئية</TabsTrigger>
              </TabsList>
            </Tabs>
          </div>
          <CardDescription>إجمالي: {invoices.length} فاتورة</CardDescription>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="flex justify-center py-12">
              <Loader2 className="h-8 w-8 animate-spin text-blue-500" />
            </div>
          ) : invoices.length === 0 ? (
            <div className="text-center py-12 text-gray-500">
              لا توجد فواتير
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>رقم الفاتورة</TableHead>
                  <TableHead>المريض</TableHead>
                  <TableHead>الإجمالي</TableHead>
                  <TableHead>الضريبة</TableHead>
                  <TableHead>المبلغ النهائي</TableHead>
                  <TableHead>الحالة</TableHead>
                  <TableHead>التاريخ</TableHead>
                  <TableHead>الإجراءات</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {invoices.map((inv) => (
                  <TableRow key={inv.id}>
                    <TableCell className="font-mono text-sm">{inv.id.slice(0, 8)}...</TableCell>
                    <TableCell className="font-medium">{inv.patients?.full_name || '-'}</TableCell>
                    <TableCell>{inv.total_amount.toFixed(2)} ر.س</TableCell>
                    <TableCell>{inv.tax_amount.toFixed(2)} ر.س</TableCell>
                    <TableCell className="font-semibold">{inv.final_amount.toFixed(2)} ر.س</TableCell>
                    <TableCell>{getStatusBadge(inv.status)}</TableCell>
                    <TableCell>{new Date(inv.created_at).toLocaleDateString('ar-SA')}</TableCell>
                    <TableCell>
                      <div className="flex gap-2">
                        <Button variant="ghost" size="sm">
                          <Eye className="h-4 w-4" />
                        </Button>
                        {(inv.status === 'issued' || inv.status === 'partially_paid') && hasPermission('record_payments') && (
                          <Button
                            variant="ghost"
                            size="sm"
                            className="text-green-600 hover:text-green-700 hover:bg-green-50"
                            onClick={() => openPaymentDialog(inv)}
                          >
                            <CreditCard className="h-4 w-4 ml-1" />
                            تسجيل دفعة
                          </Button>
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

      {/* Payment Dialog */}
      <Dialog open={paymentDialogOpen} onOpenChange={setPaymentDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>تسجيل دفعة</DialogTitle>
            <DialogDescription>
              الفاتورة: {selectedInvoice?.id.slice(0, 8)}... - المبلغ المستحق: {selectedInvoice?.final_amount.toFixed(2)} ر.س
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label>المبلغ المدفوع</Label>
              <Input
                type="number"
                value={paymentForm.amount}
                onChange={(e) => setPaymentForm({ ...paymentForm, amount: e.target.value })}
                placeholder="0.00"
                dir="ltr"
              />
            </div>

            <div className="space-y-2">
              <Label>طريقة الدفع</Label>
              <Select value={paymentForm.method} onValueChange={(v: Payment['method']) => setPaymentForm({ ...paymentForm, method: v })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="cash">نقدي</SelectItem>
                  <SelectItem value="card">بطاقة</SelectItem>
                  <SelectItem value="transfer">تحويل بنكي</SelectItem>
                  <SelectItem value="insurance">تأمين</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label>رقم المرجع (اختياري)</Label>
              <Input
                value={paymentForm.reference_no}
                onChange={(e) => setPaymentForm({ ...paymentForm, reference_no: e.target.value })}
                placeholder="رقم العملية أو الإيصال"
              />
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setPaymentDialogOpen(false)}>إلغاء</Button>
            <Button onClick={handleRecordPayment} disabled={paymentMutation.isPending || !paymentForm.amount}>
              {paymentMutation.isPending && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
              تسجيل الدفعة
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default InvoicesPage;
