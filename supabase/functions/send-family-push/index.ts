// Supabase Edge Function: send-family-push
// Deploy with: supabase functions deploy send-family-push --no-verify-jwt
// Required secrets (set via Supabase Dashboard -> Edge Functions -> Secrets):
//   VAPID_PUBLIC_KEY
//   VAPID_PRIVATE_KEY
//   VAPID_SUBJECT  (e.g. mailto:support@yourdomain.com)
//   SUPABASE_URL
//   SUPABASE_SERVICE_ROLE_KEY

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import webpush from 'npm:web-push@3.6.7';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

interface PushRequestBody {
  family_code?: string;
  sender_member_id?: string;
  sender_name?: string;
  sender_name_ar?: string;
  event_type?: 'ok' | 'help';
  maps_url?: string | null;
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const vapidPublicKey = Deno.env.get('VAPID_PUBLIC_KEY');
    const vapidPrivateKey = Deno.env.get('VAPID_PRIVATE_KEY');
    const vapidSubject = Deno.env.get('VAPID_SUBJECT') || 'mailto:alerts@anakwayes.app';
    const supabaseUrl = Deno.env.get('SUPABASE_URL');
    const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');

    if (!vapidPublicKey || !vapidPrivateKey || !supabaseUrl || !serviceRoleKey) {
      return new Response(
        JSON.stringify({ error: 'Missing required server secrets for Web Push.' }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    webpush.setVapidDetails(vapidSubject, vapidPublicKey, vapidPrivateKey);

    const body = (await req.json()) as PushRequestBody;
    const familyCode = (body.family_code || '').trim().toUpperCase();
    const senderMemberId = (body.sender_member_id || '').trim();
    const eventType = body.event_type === 'help' ? 'help' : 'ok';
    const displayName = body.sender_name_ar || body.sender_name || 'أحد أفراد العائلة';

    if (!familyCode) {
      return new Response(
        JSON.stringify({ error: 'family_code is required.' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const supabase = createClient(supabaseUrl, serviceRoleKey);

    let query = supabase
      .from('push_subscriptions')
      .select('endpoint, subscription, member_id')
      .eq('family_code', familyCode);

    if (senderMemberId) {
      query = query.neq('member_id', senderMemberId);
    }

    const { data: rows, error: fetchError } = await query;
    if (fetchError) {
      return new Response(
        JSON.stringify({ error: fetchError.message }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const isHelp = eventType === 'help';
    const payload = JSON.stringify({
      title: isHelp ? 'تنبيه طوارئ عاجل! | Urgent Help' : 'أنا كويس | I\'m OK',
      body: isHelp
        ? `${displayName} يطلب المساعدة العاجلة الآن!`
        : `${displayName} أكد أنه بخير ومطمئن.`,
      tag: isHelp ? 'ana-kwayes-urgent-help' : 'ana-kwayes-ok-checkin',
      urgent: isHelp,
      url: './',
      mapsUrl: body.maps_url || null,
    });

    const staleEndpoints: string[] = [];
    let sentCount = 0;
    let failedCount = 0;
    const allRows = rows || [];

    await Promise.all(
      allRows.map(async (row) => {
        try {
          const subscription =
            typeof row.subscription === 'string'
              ? JSON.parse(row.subscription)
              : row.subscription;

          await webpush.sendNotification(subscription, payload, {
            TTL: isHelp ? 86400 : 3600,
            urgency: 'high',
            headers: {
              Urgency: 'high',
            },
          });
          sentCount += 1;
        } catch (err) {
          failedCount += 1;
          const statusCode = (err as { statusCode?: number })?.statusCode;
          if (statusCode === 404 || statusCode === 410) {
            staleEndpoints.push(row.endpoint);
          }
        }
      })
    );

    if (staleEndpoints.length > 0) {
      await supabase
        .from('push_subscriptions')
        .delete()
        .in('endpoint', staleEndpoints);
    }

    return new Response(
      JSON.stringify({
        ok: true,
        total: allRows.length,
        sent: sentCount,
        failed: failedCount,
        cleaned: staleEndpoints.length,
      }),
      { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (err) {
    return new Response(
      JSON.stringify({ error: err instanceof Error ? err.message : 'Unexpected push error' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
