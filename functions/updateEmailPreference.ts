import { createClientFromRequest } from 'npm:@base44/sdk@0.8.6';

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    const { email, action } = await req.json();

    if (!email || !action) {
      return Response.json({ 
        success: false, 
        error: 'Email and action are required' 
      }, { status: 400 });
    }

    if (action !== 'unsubscribe' && action !== 'resubscribe') {
      return Response.json({ 
        success: false, 
        error: 'Invalid action' 
      }, { status: 400 });
    }

    // Use service role to allow unauthenticated access
    const preferences = await base44.asServiceRole.entities.EmailPreference.filter({ email });

    if (action === 'unsubscribe') {
      if (preferences.length > 0) {
        // Update existing preference
        await base44.asServiceRole.entities.EmailPreference.update(preferences[0].id, {
          is_subscribed: false,
          unsubscribed_date: new Date().toISOString()
        });
      } else {
        // Create new preference
        await base44.asServiceRole.entities.EmailPreference.create({
          email,
          is_subscribed: false,
          unsubscribed_date: new Date().toISOString()
        });
      }
    } else if (action === 'resubscribe') {
      if (preferences.length > 0) {
        // Update existing preference
        await base44.asServiceRole.entities.EmailPreference.update(preferences[0].id, {
          is_subscribed: true,
          resubscribed_date: new Date().toISOString()
        });
      } else {
        // Create new preference (already subscribed by default)
        await base44.asServiceRole.entities.EmailPreference.create({
          email,
          is_subscribed: true,
          resubscribed_date: new Date().toISOString()
        });
      }
    }

    return Response.json({ success: true });
  } catch (error) {
    console.error('Error updating email preference:', error);
    return Response.json({ 
      success: false, 
      error: error.message 
    }, { status: 500 });
  }
});