import { createClientFromRequest } from 'npm:@base44/sdk@0.8.6';

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();

    if (!user) {
      return Response.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { planName, planPrice, origin } = await req.json();

    if (!planName || !planPrice) {
      return Response.json({ error: 'Missing planName or planPrice' }, { status: 400 });
    }

    const appOrigin = origin || req.headers.get('origin') || 'http://localhost:3000';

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

    // Determine user role based on plan
    let userRole = 'user';
    if (planName === 'parent_plus_one' || planName === 'family' || planName === 'family_yearly') {
      userRole = 'parent';
    } else if (planName === 'clinician') {
      userRole = 'admin';
    }

    // Create PayPal order
    const orderPayload = {
      intent: 'CAPTURE',
      purchase_units: [{
        reference_id: `${planName}_${user.id}`,
        description: `ADHD Care - ${planName.replace(/_/g, ' ').toUpperCase()}`,
        amount: {
          currency_code: 'USD',
          value: planPrice
        },
        custom_id: JSON.stringify({
          user_email: user.email,
          plan_name: planName,
          user_role: userRole,
          user_id: user.id
        })
      }],
      application_context: {
        brand_name: 'ADHD Care',
        landing_page: 'NO_PREFERENCE',
        user_action: 'PAY_NOW',
        return_url: `${appOrigin}/PaymentSuccess`,
        cancel_url: `${appOrigin}/PaymentCancel`
      }
    };

    const orderResponse = await fetch('https://api-m.paypal.com/v2/checkout/orders', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${accessToken}`
      },
      body: JSON.stringify(orderPayload)
    });

    const orderData = await orderResponse.json();

    if (!orderResponse.ok) {
      console.error('PayPal order creation error:', orderData);
      return Response.json({ error: orderData.message || 'Failed to create PayPal order' }, { status: 500 });
    }

    // Find the approval URL
    const approvalUrl = orderData.links?.find(link => link.rel === 'approve')?.href;

    if (!approvalUrl) {
      return Response.json({ error: 'No approval URL found' }, { status: 500 });
    }

    return Response.json({ 
      url: approvalUrl,
      orderId: orderData.id 
    });

  } catch (error) {
    console.error('PayPal checkout error:', error);
    return Response.json({ error: error.message }, { status: 500 });
  }
});