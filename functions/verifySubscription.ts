import { createClientFromRequest } from 'npm:@base44/sdk@0.8.6';
import Stripe from 'npm:stripe@17.5.0';

const stripe = new Stripe(Deno.env.get("STRIPE_API_KEY"));

Deno.serve(async (req) => {
  try {
    console.log('=== VERIFY SUBSCRIPTION ===');
    
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();
    
    if (!user) {
      return Response.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { sessionId } = await req.json();
    console.log('Session ID:', sessionId);

    // Retrieve the checkout session from Stripe
    const session = await stripe.checkout.sessions.retrieve(sessionId);
    console.log('Session retrieved:', session.id, 'Status:', session.payment_status);

    if (session.payment_status !== 'paid') {
      return Response.json({ 
        success: false, 
        error: 'Payment not completed' 
      }, { status: 400 });
    }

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

    // Create subscription record
    let subscriptionData;

    if (session.mode === 'subscription' && session.subscription) {
      const subscription = await stripe.subscriptions.retrieve(session.subscription);
      console.log('Creating subscription record for recurring subscription');
      
      subscriptionData = {
        user_email: user.email,
        stripe_customer_id: session.customer,
        stripe_subscription_id: subscription.id,
        plan_name: session.metadata?.plan_name || 'unknown',
        status: subscription.status,
        current_period_start: new Date(subscription.current_period_start * 1000).toISOString(),
        current_period_end: new Date(subscription.current_period_end * 1000).toISOString(),
        cancel_at_period_end: subscription.cancel_at_period_end
      };
    } else if (session.mode === 'payment') {
      console.log('Creating subscription record for one-time payment');
      const now = new Date();
      const oneYearLater = new Date(now.getTime() + 365 * 24 * 60 * 60 * 1000);
      
      subscriptionData = {
        user_email: user.email,
        stripe_customer_id: session.customer,
        stripe_subscription_id: session.id,
        plan_name: session.metadata?.plan_name || 'unknown',
        status: 'active',
        current_period_start: now.toISOString(),
        current_period_end: oneYearLater.toISOString(),
        cancel_at_period_end: false
      };
    } else {
      return Response.json({ 
        success: false, 
        error: 'Invalid session mode' 
      }, { status: 400 });
    }

    const newSubscription = await base44.asServiceRole.entities.Subscription.create(subscriptionData);
    console.log('✅ Subscription created:', newSubscription.id);

    // Update user role
    let userRole = session.metadata?.user_role;
    if (!userRole) {
      const planName = session.metadata?.plan_name;
      if (planName === 'parent_plus_one' || planName === 'family' || planName === 'family_yearly') {
        userRole = 'parent';
      } else if (planName === 'clinician') {
        userRole = 'admin';
      } else {
        userRole = 'user';
      }
    }

    await base44.asServiceRole.entities.User.update(user.id, { 
      data: { user_role: userRole } 
    });
    console.log('✅ User role updated to:', userRole);

    return Response.json({ 
      success: true, 
      subscription: newSubscription 
    });

  } catch (error) {
    console.error('❌ Error verifying subscription:', error.message);
    console.error('Stack:', error.stack);
    return Response.json({ 
      error: error.message 
    }, { status: 500 });
  }
});