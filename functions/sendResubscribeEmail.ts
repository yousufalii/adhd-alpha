import { createClientFromRequest } from 'npm:@base44/sdk@0.8.6';

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    const { email } = await req.json();

    if (!email) {
      return Response.json({ error: 'Email is required' }, { status: 400 });
    }

    // Get the app URL for the resubscribe link
    const resubscribeUrl = `https://adhdcare.online/EmailPreferences?email=${encodeURIComponent(email)}&action=resubscribe`;

    // Send resubscribe email
    await base44.asServiceRole.integrations.Core.SendEmail({
      from_name: "ADHD Care",
      to: email,
      subject: "Resubscribe to ADHD Care Updates",
      body: `
Hello,

Click the link below to manage your email preferences and resubscribe to updates from ADHD Care:

${resubscribeUrl}

If you did not request this, you can safely ignore this email.

Best regards,
ADHD Care Team
      `
    });

    return Response.json({ 
      success: true,
      message: 'Resubscribe email sent successfully'
    });
  } catch (error) {
    console.error('Send resubscribe email error:', error);
    return Response.json({ error: error.message }, { status: 500 });
  }
});