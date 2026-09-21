// @ts-nocheck
import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';

// Mock function representing webhook from Supabase whenever a row is inserted in `notifications`
serve(async (req) => {
  try {
    const payload = await req.json();
    const { record } = payload;
    
    // Fetch user device tokens (simulated, would normally use supabase-js here)
    const pushTokens = ['ExponentPushToken[mock-token-123]'];
    
    // Send via Expo Push API
    const expoPayload = pushTokens.map(token => ({
      to: token,
      sound: 'default',
      title: record.title,
      body: record.body,
      data: record.data,
      priority: record.level >= 3 ? 'high' : 'default',
    }));

    await fetch('https://exp.host/--/api/v2/push/send', {
      method: 'POST',
      headers: {
        'Accept': 'application/json',
        'Accept-encoding': 'gzip, deflate',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(expoPayload),
    });

    // If Level 4, simulate sending SMS/WhatsApp via Twilio
    if (record.level === 4) {
      console.log(`[L4 CRITICAL] Sending Twilio WhatsApp/SMS for event: ${record.event_type}`);
      // Mock Twilio call here
    }

    return new Response(JSON.stringify({ success: true }), { headers: { 'Content-Type': 'application/json' } });
  } catch (error) {
    return new Response(JSON.stringify({ error: (error as Error).message }), { status: 500 });
  }
});
