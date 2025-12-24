// Use the npm specifier so Deno can resolve the supabase client in this environment
import { createClient } from "npm:@supabase/supabase-js";

const SUPABASE_URL = Deno.env.get('SUPABASE_URL');
const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');

const supabase = createClient(SUPABASE_URL ?? '', SUPABASE_SERVICE_ROLE_KEY ?? '');

export default async (req: Request) => {
  try {
    const body = await req.json().catch(() => null);
    if (!body) return new Response(JSON.stringify({ error: 'missing payload' }), { status: 400 });

    // Payload: { user_id, type, payload }
    const { user_id, type, payload } = body;

    // Insert notification record
    await supabase.from('notifications').insert([{ user_id, type, payload }]);

    // Attempt to send email via SendGrid if configured
    const SENDGRID_API_KEY = Deno.env.get('SENDGRID_API_KEY');
    const SENDGRID_FROM = Deno.env.get('SENDGRID_FROM_EMAIL');

    if (SENDGRID_API_KEY && SENDGRID_FROM) {
      // Fetch user's email
      const { data: userRow } = await supabase.from('users').select('email, name').eq('id', user_id).single();
      const toEmail = userRow?.email;
      const toName = userRow?.name || '';

      if (toEmail) {
        const msg = {
          personalizations: [{ to: [{ email: toEmail, name: toName }], subject: `Notification: ${type}` }],
          from: { email: SENDGRID_FROM },
          content: [{ type: 'text/plain', value: `هناك إشعار جديد: ${type}. التفاصيل: ${JSON.stringify(payload)}` }],
        };

        // Retry logic
        let attempts = 0;
        let sent = false;
        while (attempts < 3 && !sent) {
          try {
            attempts++;
            const resp = await fetch('https://api.sendgrid.com/v3/mail/send', {
              method: 'POST',
              headers: {
                'Authorization': `Bearer ${SENDGRID_API_KEY}`,
                'Content-Type': 'application/json',
              },
              body: JSON.stringify(msg),
            });
            if (resp.ok) {
              sent = true;
            } else {
              console.warn('SendGrid responded with status', resp.status);
              await new Promise((r) => setTimeout(r, attempts * 500));
            }
          } catch (err) {
            console.error('Error sending email via SendGrid', err);
            await new Promise((r) => setTimeout(r, attempts * 500));
          }
        }
      }
    }

    return new Response(JSON.stringify({ success: true }), { status: 200 });
  } catch (err: any) {
    console.error('notifications/send error', err);
    return new Response(JSON.stringify({ error: err.message }), { status: 500 });
  }
};
