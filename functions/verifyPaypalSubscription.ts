import { createClientFromRequest } from 'npm:@base44/sdk@0.8.6';

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();

    if (!user) {
      return Response.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { subscriptionId, planName } = await req.json();

    if (!subscriptionId) {
      return Response.json({ error: 'Missing subscriptionId' }, { status: 400 });
    }

    console.log('Verifying PayPal subscription:', subscriptionId);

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

    // Get subscription details from PayPal
    const subResponse = await fetch(`https://api-m.paypal.com/v1/billing/subscriptions/${subscriptionId}`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${accessToken}`
      }
    });

    const subData = await subResponse.json();

    if (!subResponse.ok || subData.status !== 'ACTIVE') {
      console.error('PayPal subscription not active:', subData);
      return Response.json({ 
        success: false, 
        error: 'Subscription not active' 
      }, { status: 400 });
    }

    // Check if subscription already exists
    const existingSubs = await base44.asServiceRole.entities.Subscription.filter({
      user_email: user.email,
      stripe_subscription_id: `paypal_${subscriptionId}`
    });

    if (existingSubs && existingSubs.length > 0) {
      console.log('Subscription already exists');
      return Response.json({ 
        success: true, 
        subscription: existingSubs[0],
        message: 'Subscription already recorded'
      });
    }

    // Determine user role based on plan
    let userRole = 'user';
    if (planName === 'parent_plus_one' || planName === 'family' || planName === 'family_yearly') {
      userRole = 'parent';
    } else if (planName === 'clinician') {
      userRole = 'admin';
    }

    // Create subscription record
    const billingInfo = subData.billing_info;
    const nextBillingTime = billingInfo?.next_billing_time;
    const lastPayment = billingInfo?.last_payment;
    
    const now = new Date();
    const periodEnd = nextBillingTime ? new Date(nextBillingTime) : new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);
    
    const subscriptionData = {
      user_email: user.email,
      stripe_customer_id: subData.subscriber?.payer_id || 'paypal_customer',
      stripe_subscription_id: `paypal_${subscriptionId}`,
      plan_name: planName || 'parent_plus_one',
      status: 'active',
      current_period_start: lastPayment?.time ? new Date(lastPayment.time).toISOString() : now.toISOString(),
      current_period_end: periodEnd.toISOString(),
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
    console.error('❌ Error verifying PayPal subscription:', error.message);
    console.error('Stack:', error.stack);
    return Response.json({ 
      error: error.message 
    }, { status: 500 });
  }
});