import { createClientFromRequest } from 'npm:@base44/sdk@0.8.6';

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    const { assessment_response_id } = await req.json();

    // Get the assessment response
    const response = await base44.asServiceRole.entities.AssessmentResponse.filter({ 
      id: assessment_response_id 
    });

    if (!response || response.length === 0) {
      return Response.json({ error: 'Assessment response not found' }, { status: 404 });
    }

    const assessmentResponse = response[0];

    // Get the original assessment to find who created it (likely the clinician)
    const assessments = await base44.asServiceRole.entities.Assessment.filter({
      id: assessmentResponse.assessment_id
    });

    if (!assessments || assessments.length === 0) {
      return Response.json({ error: 'Original assessment not found' }, { status: 404 });
    }

    const assessment = assessments[0];
    
    // Get the clinician's email (the person who created the assessment request)
    const clinicianEmail = assessment.created_by;

    if (!clinicianEmail) {
      return Response.json({ error: 'No clinician email found' }, { status: 400 });
    }

    // Prepare email content
    const subject = `Assessment Completed: ${assessmentResponse.patient_name}`;
    
    const body = `
A new assessment has been completed for ${assessmentResponse.patient_name}.

Assessment Details:
- Patient: ${assessmentResponse.patient_name}
- Assessment Type: ${assessmentResponse.assessment_type?.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase())}
- Completed By: ${assessmentResponse.respondent_name} (${assessmentResponse.respondent_role})
- Completion Date: ${new Date(assessmentResponse.completion_date).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })}

Summary Scores:
${assessmentResponse.subscale_scores ? Object.entries(assessmentResponse.subscale_scores)
  .map(([key, value]) => `- ${key.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase())}: ${value}`)
  .join('\n') : '- No scores available'}

${assessmentResponse.total_score ? `Total Score: ${assessmentResponse.total_score}` : ''}

${assessmentResponse.notes ? `Notes: ${assessmentResponse.notes}` : ''}

View the full assessment details in your ADHD Care dashboard.

Best regards,
ADHD Care Team
    `.trim();

    // Send email using SendGrid
    await base44.asServiceRole.functions.invoke('sendgridEmail', {
      to: clinicianEmail,
      subject,
      body,
      from_name: 'ADHD Care'
    });

    return Response.json({ 
      success: true, 
      message: `Notification sent to ${clinicianEmail}` 
    });

  } catch (error) {
    console.error('Error notifying clinician:', error);
    return Response.json({ 
      error: error.message || 'Failed to send notification' 
    }, { status: 500 });
  }
});