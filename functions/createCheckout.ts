import { createClientFromRequest } from 'npm:@base44/sdk@0.8.4';
import Stripe from 'npm:stripe@17.5.0';

const stripe = new Stripe(Deno.env.get("STRIPE_API_KEY"));

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();

    if (!user) {
      return Response.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { priceId, planName, origin } = await req.json();

    if (!priceId || !planName) {
      return Response.json({ error: 'Missing priceId or planName' }, { status: 400 });
    }

    const appOrigin = origin || req.headers.get('origin') || 'http://localhost:3000';

    // Check for existing active subscriptions and cancel them first
    console.log('🔍 Checking for existing subscriptions for user:', user.email);
    const existingSubs = await base44.asServiceRole.entities.Subscription.filter({
      user_email: user.email,
      status: { $in: ['active', 'trialing'] }
    });

    if (existingSubs.length > 0) {
      console.log(`⚠️ Found ${existingSubs.length} active subscription(s). Canceling in Stripe...`);
      for (const sub of existingSubs) {
        if (sub.stripe_subscription_id && !sub.stripe_subscription_id.includes('manual')) {
          try {
            await stripe.subscriptions.cancel(sub.stripe_subscription_id);
            console.log(`✅ Canceled Stripe subscription: ${sub.stripe_subscription_id}`);
            
            // Update our database to reflect cancellation
            await base44.asServiceRole.entities.Subscription.update(sub.id, {
              status: 'canceled',
              cancel_at_period_end: false
            });
            console.log(`✅ Updated database record: ${sub.id}`);
          } catch (cancelError) {
            console.error(`❌ Error canceling subscription ${sub.stripe_subscription_id}:`, cancelError.message);
          }
        }
      }
    }

    // Create or retrieve Stripe customer
    let customer;
    const existingCustomers = await stripe.customers.list({
      email: user.email,
      limit: 1
    });

    if (existingCustomers.data.length > 0) {
      customer = existingCustomers.data[0];
    } else {
      customer = await stripe.customers.create({
        email: user.email,
        name: user.full_name,
        metadata: {
          user_id: user.id,
          user_email: user.email
        }
      });
    }

    // Fetch price details to determine if it's recurring or one-time
    const price = await stripe.prices.retrieve(priceId);
    const mode = price.type === 'recurring' ? 'subscription' : 'payment';

    // Determine user role based on plan
    let userRole = 'user';
    if (planName === 'parent_plus_one' || planName === 'family' || planName === 'family_yearly') {
      userRole = 'parent';
    } else if (planName === 'clinician') {
      userRole = 'admin';
    }

    // Create checkout session
    const sessionConfig = {
      customer: customer.id,
      mode: mode,
      payment_method_types: ['card'],
      line_items: [
        {
          price: priceId,
          quantity: 1
        }
      ],
      success_url: `${appOrigin}/PaymentSuccess?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${appOrigin}/PaymentCancel`,
      metadata: {
        user_email: user.email,
        plan_name: planName,
        user_role: userRole
      }
    };

    const session = await stripe.checkout.sessions.create(sessionConfig);

    return Response.json({ url: session.url });
  } catch (error) {
    console.error('Checkout error:', error);
    return Response.json({ error: error.message }, { status: 500 });
  }
});