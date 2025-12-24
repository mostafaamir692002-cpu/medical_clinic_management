import React from 'react';

interface ProcedureCardProps {
  id: string;
  procedure_type: string;
  price: number;
  discount?: number;
  status?: 'pending' | 'in_progress' | 'completed' | 'cancelled';
  requires_approval?: boolean;
  onRequestApproval?: () => void;
}

const ProcedureCard: React.FC<ProcedureCardProps> = ({ id, procedure_type, price, discount = 0, status = 'pending', requires_approval = false, onRequestApproval }) => {
  return (
    <div className="p-3 border rounded flex items-center justify-between bg-white">
      <div className="text-right">
        <div className="font-medium">{procedure_type}</div>
        <div className="text-sm text-muted-foreground">السعر: {price} — خصم: {discount}</div>
      </div>

      <div className="flex items-center gap-3">
        {requires_approval && <span className="text-yellow-600">موافقة مطلوبة</span>}
        <div className={`text-sm px-2 py-1 rounded ${status === 'completed' ? 'bg-green-100 text-green-700' : status === 'in_progress' ? 'bg-blue-100 text-blue-700' : 'bg-gray-100 text-gray-700'}`}>{status}</div>
        {requires_approval && (
          <button onClick={onRequestApproval} className="btn btn-outline btn-sm">طلب موافقة</button>
        )}
      </div>
    </div>
  );
};

export default ProcedureCard;
