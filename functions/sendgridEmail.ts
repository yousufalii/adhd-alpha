import { createClientFromRequest } from 'npm:@base44/sdk@0.8.6';
import sgMail from 'npm:@sendgrid/mail@8.1.4';

sgMail.setApiKey(Deno.env.get("SENDGRID_API_KEY"));

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();

    if (!user) {
      return Response.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { to, subject, html, from_name } = await req.json();

    if (!to || !subject || !html) {
      return Response.json({ error: 'Missing required fields: to, subject, html' }, { status: 400 });
    }

    const msg = {
      to: to,
      from: {
        email: 'rmcap@rm-cap.com',
        name: from_name || 'ADHD Care'
      },
      subject: subject,
      html: html
    };

    await sgMail.send(msg);

    return Response.json({ 
      success: true,
      message: `Email sent successfully to ${to}` 
    });
  } catch (error) {
    console.error('SendGrid error:', error);
    return Response.json({ error: error.message }, { status: 500 });
  }
});