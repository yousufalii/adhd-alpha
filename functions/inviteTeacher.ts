import { createClientFromRequest } from 'npm:@base44/sdk@0.8.6';

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();

    if (!user) {
      return Response.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { teacherEmail, childName } = await req.json();

    if (!teacherEmail || !childName) {
      return Response.json({ error: 'Teacher email and child name are required' }, { status: 400 });
    }

    // Find the patient by name (created by the parent) and update with teacher email
    const patients = await base44.asServiceRole.entities.Patient.filter({ 
      name: childName,
      created_by: user.email 
    });
    
    console.log('🔍 Found patients:', patients.length);
    
    if (patients.length > 0) {
      const normalizedTeacherEmail = teacherEmail.toLowerCase().trim();
      console.log('✅ Updating patient with teacher email:', normalizedTeacherEmail);
      await base44.asServiceRole.entities.Patient.update(patients[0].id, {
        teacher_email: normalizedTeacherEmail,
        parent_email: user.email,
        parent_name: user.full_name || user.email
      });
    } else {
      console.log('❌ No patient found with name:', childName);
      return Response.json({ 
        error: `No patient found with name "${childName}"` 
      }, { status: 404 });
    }

    // Send personalized email directly to teacher with signup link that pre-selects teacher role
    const signupUrl = "https://adhdcare.online/RoleSelection?role=teacher";
    
    await base44.asServiceRole.functions.invoke('sendgridEmail', {
      from_name: `${user.full_name || user.email} via ADHD Care`,
      to: teacherEmail,
      subject: `${user.full_name || user.email} invited you to help track ${childName}'s progress`,
      html: `
    <html>
    <body style="font-family: Arial, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; padding: 20px;">

    <p>Hello,</p>

<p>${user.full_name || user.email} (${user.email}) has invited you to join ADHD Care to help track ${childName}'s school performance.</p>

<div style="background-color: #e8f5e9; padding: 15px; border-radius: 5px; margin: 20px 0;">
<h3 style="color: #2e7d32; margin-top: 0;">🎓 FREE TEACHER ACCESS - NO COST TO YOU</h3>
<p>${user.full_name || user.email} is using ADHD Care to support ${childName} and would like you to have free access to the teacher dashboard where you can:</p>
<ul>
<li>Log classroom observations quickly</li>
<li>Complete ADHD assessments</li>
<li>Track ${childName}'s academic progress</li>
<li>Share insights with the family</li>
</ul>
</div>

<div style="background-color: #f3e5f5; padding: 20px; border-radius: 8px; margin: 25px 0; border-left: 4px solid #7c3aed;">
<h2 style="color: #7c3aed; margin-top: 0;">About ADHD CARE</h2>
<p>ADHD Care is a comprehensive platform designed to bridge communication between teachers, parents, and clinicians. As a teacher, you play a crucial role in understanding how students with ADHD perform in the classroom. Our platform makes it easy to log observations, complete standardized assessments, and share valuable insights that help families and healthcare providers make informed decisions about treatment and support strategies. Your input helps create a complete picture of the student's ADHD management across all environments.</p>
</div>

<div style="background-color: #fff3cd; padding: 20px; border-radius: 8px; margin: 25px 0; text-align: center;">
<h3 style="color: #856404; margin-top: 0;">✨ CREATE YOUR FREE ACCOUNT</h3>
<p style="margin: 20px 0;"><a href="${signupUrl}" style="display: inline-block; background-color: #7c3aed; color: white; padding: 15px 30px; text-decoration: none; border-radius: 8px; font-weight: bold; font-size: 16px;">Sign Up Now</a></p>
<p style="font-size: 14px; color: #666; margin-top: 15px;"><strong>Important:</strong> When signing up, use this email address: <span style="color: #7c3aed; font-weight: bold;">${teacherEmail}</span></p>
<p style="font-size: 14px; color: #666;">Then select "Teacher" when asked to choose your role.</p>
<p style="font-size: 14px; color: #666;">${childName} will automatically appear in your "My Students" list!</p>
</div>

<div style="background-color: #e3f2fd; padding: 15px; border-radius: 5px; margin: 20px 0;">
<p><strong>📬 This invitation was sent by:</strong></p>
<p style="font-size: 16px; color: #1976d2; font-weight: bold;">${user.email}</p>
<p style="font-size: 14px; color: #666;">If you have questions, please reply directly to ${user.email}</p>
</div>

<p>Best regards,<br>
${user.full_name || user.email}<br>
${user.email}</p>

<hr style="margin: 30px 0; border: none; border-top: 1px solid #ddd;">
<p style="font-size: 12px; color: #666;">This is a personal invitation from ${user.full_name || user.email}. There is no cost to you for using the teacher features of ADHD Care.</p>

</body>
</html>
        `
    });

    return Response.json({ 
      success: true,
      message: `Invitation sent to ${teacherEmail} for ${childName}` 
    });
  } catch (error) {
    console.error('Teacher invitation error:', error);
    return Response.json({ error: error.message }, { status: 500 });
  }
});