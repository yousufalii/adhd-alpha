import { createClientFromRequest } from 'npm:@base44/sdk@0.8.6';
import Stripe from 'npm:stripe@17.5.0';

const stripe = new Stripe(Deno.env.get("STRIPE_API_KEY"));

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();

    if (!user) {
      return Response.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Get user's subscription
    const subs = await base44.asServiceRole.entities.Subscription.filter({
      user_email: user.email,
      status: { $in: ['active', 'trialing'] }
    });

    if (subs.length === 0) {
      return Response.json({ error: 'No active subscription found' }, { status: 404 });
    }

    const subscription = subs[0];

    // Check if subscription is within first 14 days
    const subscriptionStart = new Date(subscription.current_period_start);
    const now = new Date();
    const daysSinceStart = Math.floor((now - subscriptionStart) / (1000 * 60 * 60 * 24));
    
    const isWithin14Days = daysSinceStart <= 14;

    // If within 14 days and not manual subscription, cancel immediately and issue refund
    if (isWithin14Days && !subscription.stripe_subscription_id?.startsWith('manual_')) {
      // Cancel subscription immediately
      const canceledSub = await stripe.subscriptions.cancel(subscription.stripe_subscription_id);
      
      // Get all invoices for this subscription and issue refunds
      const invoices = await stripe.invoices.list({
        subscription: subscription.stripe_subscription_id,
        limit: 10
      });

      let refundAmount = 0;
      for (const invoice of invoices.data) {
        if (invoice.paid && invoice.charge) {
          try {
            await stripe.refunds.create({
              charge: invoice.charge,
              reason: 'requested_by_customer'
            });
            refundAmount += invoice.amount_paid;
          } catch (refundError) {
            console.error('Refund error:', refundError);
          }
        }
      }

      // Update subscription status in database
      await base44.asServiceRole.entities.Subscription.update(subscription.id, {
        status: 'canceled',
        cancel_at_period_end: false
      });

      return Response.json({ 
        success: true,
        refunded: true,
        refundAmount: refundAmount / 100,
        message: 'Subscription canceled and refund issued'
      });
    } else {
      // Cancel at period end for subscriptions after 14 days or manual subscriptions
      if (!subscription.stripe_subscription_id?.startsWith('manual_')) {
        await stripe.subscriptions.update(subscription.stripe_subscription_id, {
          cancel_at_period_end: true
        });
      }
      
      // Update database
      await base44.asServiceRole.entities.Subscription.update(subscription.id, {
        cancel_at_period_end: true
      });

      return Response.json({ 
        success: true,
        refunded: false,
        message: 'Subscription will be canceled at the end of the billing period'
      });
    }
  } catch (error) {
    console.error('Cancel subscription error:', error);
    return Response.json({ error: error.message }, { status: 500 });
  }
});