import React from 'react';

interface KpiCardProps {
  title: string;
  value: number | string;
  trend?: number; // percent
  small?: boolean;
}

const KpiCard: React.FC<KpiCardProps> = ({ title, value, trend, small = false }) => {
  return (
    <div className={`bg-white shadow rounded p-4 ${small ? 'text-sm' : ''}`}>
      <div className="flex items-baseline justify-between">
        <div>
          <div className="text-muted-foreground">{title}</div>
          <div className="text-2xl font-semibold">{value}</div>
        </div>
        {typeof trend === 'number' && (
          <div className={`text-sm font-medium ${trend >= 0 ? 'text-green-600' : 'text-red-600'}`}>{trend >= 0 ? `+${trend}%` : `${trend}%`}</div>
        )}
      </div>
    </div>
  );
};

export default KpiCard;
