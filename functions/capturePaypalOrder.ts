import { createClientFromRequest } from 'npm:@base44/sdk@0.8.6';

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();

    if (!user) {
      return Response.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { orderId } = await req.json();

    if (!orderId) {
      return Response.json({ error: 'Missing orderId' }, { status: 400 });
    }

    // Get PayPal access token
    const clientId = Deno.env.get("Paypal_API_Key");
    const clientSecret = Deno.env.get("Paypal");
    
    const authResponse = await fetch('https://api-m.paypal.com/v1/oauth2/token', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
        'Authorization': `Basic ${btoa(`${clientId}:${clientSecret}`)}`
      },
      body: 'grant_type=client_credentials'
    });

    const authData = await authResponse.json();
    const accessToken = authData.access_token;

    // Capture the PayPal order
    const captureResponse = await fetch(`https://api-m.paypal.com/v2/checkout/orders/${orderId}/capture`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${accessToken}`
      }
    });

    const captureData = await captureResponse.json();

    if (!captureResponse.ok || captureData.status !== 'COMPLETED') {
      console.error('PayPal capture error:', captureData);
      return Response.json({ 
        success: false, 
        error: 'Payment not completed' 
      }, { status: 400 });
    }

    // Extract custom data
    const customData = JSON.parse(captureData.purchase_units[0].custom_id || '{}');
    const planName = customData.plan_name || 'unknown';
    const userRole = customData.user_role || 'user';

    // Check if subscription already exists
    const existingSubs = await base44.asServiceRole.entities.Subscription.filter({
      user_email: user.email
    });

    if (existingSubs && existingSubs.length > 0) {
      console.log('Subscription already exists');
      return Response.json({ 
        success: true, 
        subscription: existingSubs[0],
        message: 'Subscription already recorded'
      });
    }

    // Create subscription record (1 year for PayPal one-time payment)
    const now = new Date();
    const oneYearLater = new Date(now.getTime() + 365 * 24 * 60 * 60 * 1000);
    
    const subscriptionData = {
      user_email: user.email,
      stripe_customer_id: captureData.payer.payer_id,
      stripe_subscription_id: `paypal_${orderId}`,
      plan_name: planName,
      status: 'active',
      current_period_start: now.toISOString(),
      current_period_end: oneYearLater.toISOString(),
      cancel_at_period_end: false
    };

    const newSubscription = await base44.asServiceRole.entities.Subscription.create(subscriptionData);
    console.log('✅ Subscription created:', newSubscription.id);

    // Update user role
    await base44.asServiceRole.entities.User.update(user.id, { 
      data: { user_role: userRole } 
    });
    console.log('✅ User role updated to:', userRole);

    return Response.json({ 
      success: true, 
      subscription: newSubscription 
    });

  } catch (error) {
    console.error('❌ Error capturing PayPal order:', error.message);
    console.error('Stack:', error.stack);
    return Response.json({ 
      error: error.message 
    }, { status: 500 });
  }
});