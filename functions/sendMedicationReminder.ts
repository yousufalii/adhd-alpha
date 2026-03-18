import { createClientFromRequest } from 'npm:@base44/sdk@0.8.4';

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    
    // Verify authentication
    const user = await base44.auth.me();
    if (!user) {
      return Response.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { patientId, medicationName, scheduledTime, parentEmail } = await req.json();

    if (!patientId || !medicationName || !scheduledTime) {
      return Response.json({ error: 'Missing required fields' }, { status: 400 });
    }

    // Get patient details
    const patients = await base44.asServiceRole.entities.Patient.filter({ id: patientId });
    const patient = patients[0];
    
    if (!patient) {
      return Response.json({ error: 'Patient not found' }, { status: 404 });
    }

    // Send email to parent if email provided
    if (parentEmail) {
      await base44.asServiceRole.integrations.Core.SendEmail({
        from_name: "ADHD Care - Medication Reminder",
        to: parentEmail,
        subject: `Medication Reminder for ${patient.name}`,
        body: `
          <h2>Medication Reminder</h2>
          <p>This is a reminder that <strong>${patient.name}</strong> needs to take their medication:</p>
          <p><strong>Medication:</strong> ${medicationName}</p>
          <p><strong>Scheduled Time:</strong> ${scheduledTime}</p>
          <p>Please ensure ${patient.name} checks their dashboard to confirm when taken.</p>
          <br>
          <p>Thank you,<br>ADHD Care Team</p>
        `
      });
    }

    // Send email to child if they have an email
    if (patient.user_id) {
      const users = await base44.asServiceRole.entities.User.filter({ id: patient.user_id });
      const childUser = users[0];
      
      if (childUser?.email) {
        await base44.asServiceRole.integrations.Core.SendEmail({
          from_name: "ADHD Care - Your Medication Reminder",
          to: childUser.email,
          subject: `Time for your medication!`,
          body: `
            <h2>Hi ${patient.name}! 👋</h2>
            <p>It's time to take your medication:</p>
            <p><strong>${medicationName}</strong> at ${scheduledTime}</p>
            <p>Don't forget to check it off in your dashboard to earn points! 🌟</p>
            <br>
            <p>Stay healthy!<br>ADHD Care Team</p>
          `
        });
      }
    }

    return Response.json({ 
      success: true, 
      message: 'Medication reminders sent successfully' 
    });
  } catch (error) {
    console.error('Error sending medication reminder:', error);
    return Response.json({ error: error.message }, { status: 500 });
  }
});