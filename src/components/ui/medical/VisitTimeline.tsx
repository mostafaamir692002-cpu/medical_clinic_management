import React from 'react';

interface TimelineItem {
  id: string;
  ts: string;
  type: 'checkin' | 'assessment' | 'procedure' | 'payment' | 'note' | 'status_change';
  title: string;
  meta?: string;
}

interface VisitTimelineProps {
  items?: TimelineItem[];
}

const VisitTimeline: React.FC<VisitTimelineProps> = ({ items = [] }) => {
  return (
    <div className="bg-white shadow rounded p-4">
      <h4 className="font-medium">تسلسل الأحداث</h4>
      <ul className="mt-3 space-y-3">
        {items.length === 0 && <li className="text-muted-foreground">لا توجد أحداث بعد</li>}
        {items.map((it) => (
          <li key={it.id} className="flex items-start gap-3 text-right">
            <div className="w-8 flex-shrink-0 text-xs text-muted-foreground">{new Date(it.ts).toLocaleTimeString()}</div>
            <div className="flex-1">
              <div className="flex items-center justify-between">
                <div className="font-medium">{it.title}</div>
                <div className="text-xs text-muted-foreground">{it.type}</div>
              </div>
              {it.meta && <div className="text-sm text-muted-foreground mt-1">{it.meta}</div>}
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
};

export default VisitTimeline;
