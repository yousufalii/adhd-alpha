import { Base44Client } from 'npm:@base44/sdk@0.8.6';

Deno.serve(async (req) => {
  try {
    console.log('=== PAYPAL WEBHOOK RECEIVED ===', new Date().toISOString());
    
    const body = await req.text();
    const event = JSON.parse(body);
    
    console.log('📨 Event Type:', event.event_type);
    console.log('📋 Event Data:', JSON.stringify(event, null, 2));

    // Create Base44 client with service role (webhooks don't have user auth)
    const base44 = new Base44Client({
      appId: Deno.env.get("BASE44_APP_ID")
    }).asServiceRole;

    switch (event.event_type) {
      case 'PAYMENT.CAPTURE.COMPLETED': {
        const capture = event.resource;
        console.log('💳 Payment Capture Completed');
        console.log('   Capture ID:', capture.id);
        
        // PayPal webhooks can be used for logging or additional verification
        // Primary subscription creation happens in capturePaypalOrder function
        
        break;
      }

      case 'PAYMENT.CAPTURE.DENIED':
      case 'PAYMENT.CAPTURE.REFUNDED': {
        const capture = event.resource;
        console.log('❌ Payment Denied/Refunded:', capture.id);
        
        // Find and update subscription if exists
        const subs = await base44.entities.Subscription.filter({
          stripe_subscription_id: { $regex: `paypal_${capture.id}` }
        });

        if (subs.length > 0) {
          console.log('   Canceling subscription:', subs[0].id);
          await base44.entities.Subscription.update(subs[0].id, {
            status: 'canceled'
          });
        }
        
        break;
      }

      default:
        console.log('ℹ️ Unhandled event type:', event.event_type);
    }

    console.log('=== PAYPAL WEBHOOK COMPLETE ===');
    return new Response(JSON.stringify({ received: true }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' }
    });
  } catch (error) {
    console.error('❌ PAYPAL WEBHOOK ERROR:', error.message);
    console.error('   Stack:', error.stack);
    return new Response(JSON.stringify({ received: true }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' }
    });
  }
});