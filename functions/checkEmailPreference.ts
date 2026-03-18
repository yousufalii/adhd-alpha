import { createClientFromRequest } from 'npm:@base44/sdk@0.8.6';

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    const { email } = await req.json();

    if (!email) {
      return Response.json({ error: 'Email is required' }, { status: 400 });
    }

    // Check if user has email preferences
    const preferences = await base44.asServiceRole.entities.EmailPreference.filter({ email });

    if (preferences.length > 0) {
      const pref = preferences[0];
      return Response.json({ 
        is_subscribed: pref.is_subscribed !== false // Default to true if not explicitly false
      });
    }

    // If no preference exists, default to subscribed
    return Response.json({ is_subscribed: true });
  } catch (error) {
    console.error('Error checking email preference:', error);
    return Response.json({ error: error.message }, { status: 500 });
  }
});