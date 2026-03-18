import { createClientFromRequest } from 'npm:@base44/sdk@0.8.6';

Deno.serve(async (req) => {
    try {
        const base44 = createClientFromRequest(req);
        const user = await base44.auth.me();

        if (!user) {
            return Response.json({ error: 'Unauthorized' }, { status: 401 });
        }

        const { to, subject, body, replyTo, patientName } = await req.json();

        if (!to || !subject || !body || !replyTo) {
            return Response.json({ error: 'Missing required fields: to, subject, body, replyTo' }, { status: 400 });
        }

        // Check if this is a teacher invitation email (contains "ABOUT ADHD CARE")
        const isTeacherInvite = body.includes('ABOUT ADHD CARE');
        
        // Convert plain text body to HTML with proper mailto link
        const htmlBody = `
<!DOCTYPE html>
<html>
<head>
    <meta charset="UTF-8">
    <style>
        body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
        .container { max-width: 600px; margin: 0 auto; padding: 20px; }
        .highlight { background-color: #fff3cd; padding: 15px; border-left: 4px solid #ffc107; margin: 20px 0; }
        .email-link { font-size: 18px; color: #0066cc; font-weight: bold; }
        .button { display: inline-block; padding: 12px 24px; background-color: #0066cc; color: white !important; text-decoration: none; border-radius: 5px; margin: 10px 0; }
        .footer { margin-top: 30px; padding-top: 20px; border-top: 1px solid #ddd; font-size: 12px; color: #666; }
        .about-section { background-color: #f8f9fa; padding: 20px; border-radius: 8px; margin: 20px 0; border-left: 4px solid #7c3aed; }
        .sender-info { background-color: #e8e3f7; padding: 15px; border-radius: 5px; margin: 15px 0; }
    </style>
</head>
<body>
    <div class="container">
        ${body.split('\n').map(line => {
            if (line.includes('📧 TO RETURN YOUR COMPLETED ASSESSMENT:')) {
                return '';
            }
            if (line.includes('mailto:')) {
                return '';
            }
            if (line.includes('ABOUT ADHD CARE')) {
                return '<h2 style="color: #7c3aed; margin-top: 30px;">About ADHD CARE</h2>';
            }
            if (line.trim() === '') {
                return '<br>';
            }
            if (line.startsWith('🎓')) {
                return `<h3 style="color: #059669;">${line}</h3>`;
            }
            if (line.startsWith('•')) {
                return `<li style="margin-left: 20px;">${line.substring(1).trim()}</li>`;
            }
            return `<p>${line}</p>`;
        }).join('')}
        
        ${!isTeacherInvite ? `
        <div class="highlight">
            <h3 style="margin-top: 0; color: #d9534f;">📧 TO RETURN YOUR COMPLETED ASSESSMENT:</h3>
            <p><strong>Email the completed form to:</strong></p>
            <p class="email-link">${replyTo}</p>
            <p><a href="mailto:${replyTo}?subject=Completed Assessment for ${patientName || 'Patient'}" class="button">Click Here to Email Completed Form</a></p>
        </div>
        ` : `
        <div class="sender-info">
            <p><strong>📬 This invitation was sent by:</strong></p>
            <p style="font-size: 16px; color: #7c3aed; font-weight: bold;">${replyTo}</p>
            <p style="font-size: 14px; color: #666;">If you have questions, please reply directly to this email address.</p>
        </div>
        `}
    </div>
</body>
</html>`;

        await base44.integrations.Core.SendEmail({
            from_name: `${user.full_name || user.email} via ADHD Care`,
            to: to,
            subject: subject,
            body: htmlBody
        });

        return Response.json({ 
            success: true,
            message: 'Email sent successfully with HTML formatting'
        });
    } catch (error) {
        console.error('Error sending assessment email:', error);
        return Response.json({ 
            error: error.message,
            details: 'Failed to send email. Please check recipient address and try again.'
        }, { status: 500 });
    }
});