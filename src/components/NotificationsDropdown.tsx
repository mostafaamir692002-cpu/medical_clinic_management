import React, { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabaseClient';
import { Button } from '@/components/ui/button';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { List, ListItem } from '@/components/ui/list';

const NotificationsDropdown: React.FC = () => {
  const [notifications, setNotifications] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);

  const fetchNotifications = async () => {
    try {
      setLoading(true);
      const user = (await supabase.auth.getUser()).data.user;
      if (!user) return;
      const { data } = await supabase.from('notifications').select('*').eq('user_id', user.id).order('created_at', { ascending: false }).limit(10);
      setNotifications(data || []);
    } catch (err) {
      console.error('Error fetching notifications:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchNotifications();

    // Realtime subscription for notifications for the current user
    let sub: any;
    (async () => {
      const user = (await supabase.auth.getUser()).data.user;
      if (!user) return;
      sub = supabase.channel('public:notifications')
        .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'notifications', filter: `user_id=eq.${user.id}` }, (payload) => {
          setNotifications((prev) => [payload.new, ...prev].slice(0, 10));
        })
        .subscribe();
    })();

    return () => {
      if (sub) sub.unsubscribe();
    };
  }, []);

  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button variant="ghost" size="sm" className="relative">
          إشعارات
          {notifications.some(n => !n.is_read) && (
            <span className="absolute -top-1 -right-1 h-4 w-4 rounded-full bg-red-500 text-white text-xs flex items-center justify-center">{notifications.filter(n => !n.is_read).length}</span>
          )}
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-80">
        <div className="space-y-2">
          {loading && <p className="text-sm text-gray-500">تحميل...</p>}
          {!loading && notifications.length === 0 && <p className="text-sm text-gray-500">لا إشعارات</p>}
          {!loading && notifications.map((n) => (
            <div key={n.id} className="p-2 border-b last:border-b-0">
              <p className="text-sm font-medium">{n.type}</p>
              <p className="text-xs text-gray-500">{new Date(n.created_at).toLocaleString('ar-SA')}</p>
            </div>
          ))}
        </div>
      </PopoverContent>
    </Popover>
  );
};

export default NotificationsDropdown;