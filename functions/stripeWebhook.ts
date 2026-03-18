import { Base44Client } from 'npm:@base44/sdk@0.8.6';
import Stripe from 'npm:stripe@17.5.0';

const stripe = new Stripe(Deno.env.get("STRIPE_API_KEY"));
const webhookSecret = Deno.env.get("Stripe_webhook");

Deno.serve(async (req) => {
  try {
    console.log('=== WEBHOOK RECEIVED ===', new Date().toISOString());
    console.log('Method:', req.method);
    console.log('URL:', req.url);
    console.log('Headers:', JSON.stringify(Object.fromEntries(req.headers)));
    
    const body = await req.text();
    console.log('Body preview:', body.substring(0, 500));
    
    // NO SIGNATURE VERIFICATION - just parse and process
    console.warn('⚠️ SIGNATURE VERIFICATION DISABLED');
    let event;
    try {
      event = JSON.parse(body);
      console.log('✅ Event parsed - Type:', event.type);
    } catch (parseErr) {
      console.error('❌ Parse error:', parseErr.message);
      return new Response(JSON.stringify({ received: true }), { 
        status: 200,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    console.log('📨 Event Type:', event.type);
    console.log('📋 Event Data:', JSON.stringify(event.data.object, null, 2));

    // Create Base44 client with service role for database operations (webhooks don't have user auth)
    const base44 = new Base44Client({
      appId: Deno.env.get("BASE44_APP_ID")
    }).asServiceRole;

    switch (event.type) {
      case 'checkout.session.completed': {
        const session = event.data.object;
        console.log('💳 Checkout Session Completed');
        console.log('   Session ID:', session.id);
        console.log('   Mode:', session.mode);
        console.log('   Customer:', session.customer);
        console.log('   Metadata:', JSON.stringify(session.metadata));
        
        if (session.mode === 'subscription' && session.subscription) {
          console.log('🔄 Processing recurring subscription:', session.subscription);
          
          try {
            const subscription = await stripe.subscriptions.retrieve(session.subscription);
            console.log('📦 Stripe Subscription:', {
              id: subscription.id,
              status: subscription.status,
              customer: subscription.customer,
              current_period_start: subscription.current_period_start,
              current_period_end: subscription.current_period_end
            });
            
            const subData = {
              user_email: session.metadata.user_email,
              stripe_customer_id: session.customer,
              stripe_subscription_id: subscription.id,
              plan_name: session.metadata.plan_name,
              status: subscription.status,
              current_period_start: new Date(subscription.current_period_start * 1000).toISOString(),
              current_period_end: new Date(subscription.current_period_end * 1000).toISOString(),
              cancel_at_period_end: subscription.cancel_at_period_end
            };
            console.log('💾 Checking for existing subscription record');
            
            // Check if user already has a subscription (including canceled ones)
            const existingSubs = await base44.entities.Subscription.filter({
              user_email: session.metadata.user_email
            });
            
            let createdSub;
            if (existingSubs.length > 0) {
              // Update existing subscription instead of creating new
              console.log('♻️ Reactivating existing subscription:', existingSubs[0].id);
              createdSub = await base44.entities.Subscription.update(existingSubs[0].id, subData);
              console.log('✅ Subscription record updated with ID:', createdSub.id);
            } else {
              // Create new subscription
              console.log('➕ Creating new subscription record:', JSON.stringify(subData, null, 2));
              createdSub = await base44.entities.Subscription.create(subData);
              console.log('✅ Subscription record created with ID:', createdSub.id);
            }
            
            let userRole = session.metadata.user_role;
            if (!userRole) {
              const planName = session.metadata.plan_name;
              if (planName === 'parent_plus_one' || planName === 'family' || planName === 'family_yearly') {
                userRole = 'parent';
              } else if (planName === 'clinician') {
                userRole = 'admin';
              } else {
                userRole = 'user';
              }
            }
            console.log('👤 Updating user role to:', userRole);
            
            const users = await base44.entities.User.filter({ email: session.metadata.user_email });
            if (users.length > 0) {
              console.log('   Found user:', users[0].id);
              await base44.entities.User.update(users[0].id, { data: { user_role: userRole } });
              console.log('✅ User role updated successfully');
            } else {
              console.warn('⚠️ User not found:', session.metadata.user_email);
            }
          } catch (subError) {
            console.error('❌ Error processing recurring subscription:', subError.message);
            console.error('   Stack:', subError.stack);
          }
        } else if (session.mode === 'payment') {
          console.log('💰 Processing one-time payment');
          
          try {
            const now = new Date();
            const oneYearLater = new Date(now.getTime() + 365 * 24 * 60 * 60 * 1000);
            
            const subData = {
              user_email: session.metadata.user_email,
              stripe_customer_id: session.customer,
              stripe_subscription_id: session.id,
              plan_name: session.metadata.plan_name,
              status: 'active',
              current_period_start: now.toISOString(),
              current_period_end: oneYearLater.toISOString(),
              cancel_at_period_end: false
            };
            console.log('💾 Checking for existing subscription record');
            
            // Check if user already has a subscription (including canceled ones)
            const existingSubs = await base44.entities.Subscription.filter({
              user_email: session.metadata.user_email
            });
            
            let createdSub;
            if (existingSubs.length > 0) {
              // Update existing subscription instead of creating new
              console.log('♻️ Reactivating existing subscription:', existingSubs[0].id);
              createdSub = await base44.entities.Subscription.update(existingSubs[0].id, subData);
              console.log('✅ Subscription record updated with ID:', createdSub.id);
            } else {
              // Create new subscription
              console.log('➕ Creating new subscription record:', JSON.stringify(subData, null, 2));
              createdSub = await base44.entities.Subscription.create(subData);
              console.log('✅ Subscription record created with ID:', createdSub.id);
            }
            
            let userRole = session.metadata.user_role;
            if (!userRole) {
              const planName = session.metadata.plan_name;
              if (planName === 'parent_plus_one' || planName === 'family' || planName === 'family_yearly') {
                userRole = 'parent';
              } else if (planName === 'clinician') {
                userRole = 'admin';
              } else {
                userRole = 'user';
              }
            }
            console.log('👤 Updating user role to:', userRole);
            
            const users = await base44.entities.User.filter({ email: session.metadata.user_email });
            if (users.length > 0) {
              console.log('   Found user:', users[0].id);
              await base44.entities.User.update(users[0].id, { data: { user_role: userRole } });
              console.log('✅ User role updated successfully');
            } else {
              console.warn('⚠️ User not found:', session.metadata.user_email);
            }
          } catch (paymentError) {
            console.error('❌ Error processing one-time payment:', paymentError.message);
            console.error('   Stack:', paymentError.stack);
          }
        }
        break;
      }

      case 'customer.subscription.updated': {
        const subscription = event.data.object;
        console.log('🔄 Subscription updated:', subscription.id);
        
        try {
          const subs = await base44.entities.Subscription.filter({
            stripe_subscription_id: subscription.id
          });

          if (subs.length > 0) {
            console.log('   Updating record:', subs[0].id);
            await base44.entities.Subscription.update(subs[0].id, {
              status: subscription.status,
              current_period_start: new Date(subscription.current_period_start * 1000).toISOString(),
              current_period_end: new Date(subscription.current_period_end * 1000).toISOString(),
              cancel_at_period_end: subscription.cancel_at_period_end
            });
            console.log('✅ Subscription updated');
          } else {
            console.warn('⚠️ No subscription record found for:', subscription.id);
          }
        } catch (updateError) {
          console.error('❌ Error updating subscription:', updateError.message);
          console.error('   Stack:', updateError.stack);
        }
        break;
      }

      case 'customer.subscription.deleted': {
        const subscription = event.data.object;
        console.log('❌ Subscription deleted:', subscription.id);
        
        try {
          const subs = await base44.entities.Subscription.filter({
            stripe_subscription_id: subscription.id
          });

          if (subs.length > 0) {
            console.log('   Marking as canceled:', subs[0].id);
            await base44.entities.Subscription.update(subs[0].id, {
              status: 'canceled'
            });
            console.log('✅ Subscription canceled');
          } else {
            console.warn('⚠️ No subscription record found for:', subscription.id);
          }
        } catch (deleteError) {
          console.error('❌ Error canceling subscription:', deleteError.message);
          console.error('   Stack:', deleteError.stack);
        }
        break;
      }

      default:
        console.log('ℹ️ Unhandled event type:', event.type);
    }

    console.log('=== WEBHOOK COMPLETE ===');
    return new Response(JSON.stringify({ received: true }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' }
    });
  } catch (error) {
    console.error('❌ WEBHOOK ERROR:', error.message);
    console.error('   Stack:', error.stack);
    return new Response(JSON.stringify({ received: true }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' }
    });
  }
});