import { createClientFromRequest } from 'npm:@base44/sdk@0.8.6';

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    
    // Try to get user info, but don't fail if not authenticated
    let userInfo = "Anonymous User";
    let userEmail = "unknown@email.com";
    let userId = "unknown";
    
    try {
      const user = await base44.auth.me();
      if (user) {
        userInfo = user.full_name || "User";
        userEmail = user.email || "unknown@email.com";
        userId = user.id || "unknown";
      }
    } catch (authError) {
      console.log('User not authenticated, sending as anonymous');
    }

    const { subject, message } = await req.json();

    if (!subject || !message) {
      return Response.json({ error: 'Subject and message are required' }, { status: 400 });
    }

    // Send email using service role
    const emailResult = await base44.asServiceRole.integrations.Core.SendEmail({
      from_name: "ADHD Care Support",
      to: "cameron.m.stephenson@gmail.com",
      subject: `Support Request: ${subject}`,
      body: `
From: ${userInfo} (${userEmail})
User ID: ${userId}

Subject: ${subject}

Message:
${message}

---
Sent: ${new Date().toISOString()}
Reply to: ${userEmail}
      `
    });
    
    console.log('Email sent successfully:', emailResult);

    return Response.json({ 
      success: true,
      message: 'Support request sent successfully'
    });
  } catch (error) {
    console.error('Send support email error:', error);
    return Response.json({ error: error.message }, { status: 500 });
  }
});