import React from 'react';

interface VitalsRecord {
  ts: string;
  bp?: string;
  hr?: number;
  temp?: number;
  spo2?: number;
}

interface VitalsWidgetProps {
  vitals?: VitalsRecord[];
  compact?: boolean;
}

const VitalsWidget: React.FC<VitalsWidgetProps> = ({ vitals = [], compact = false }) => {
  const latest = vitals[0];

  return (
    <div className={`bg-white shadow rounded p-4 ${compact ? 'text-sm' : ''}`}>
      <h4 className="font-medium">العلامات الحيوية</h4>

      {latest ? (
        <div className="mt-3 grid grid-cols-2 gap-2 text-right">
          <div>
            <p className="text-muted-foreground text-sm">ضغط الدم</p>
            <p className="font-semibold">{latest.bp || 'غير متوفر'}</p>
          </div>
          <div>
            <p className="text-muted-foreground text-sm">النبض (HR)</p>
            <p className="font-semibold">{latest.hr ?? '-'}</p>
          </div>
          <div>
            <p className="text-muted-foreground text-sm">الحرارة (°C)</p>
            <p className="font-semibold">{latest.temp ?? '-'}</p>
          </div>
          <div>
            <p className="text-muted-foreground text-sm">تشبع الأكسجين (SpO₂)</p>
            <p className="font-semibold">{latest.spo2 ?? '-'}</p>
          </div>
        </div>
      ) : (
        <p className="text-muted-foreground mt-3">لا توجد قياسات حالياً</p>
      )}

      <div className="mt-3 text-xs text-muted-foreground">آخر قياس: {latest ? new Date(latest.ts).toLocaleString() : '—'}</div>
    </div>
  );
};

export default VitalsWidget;
