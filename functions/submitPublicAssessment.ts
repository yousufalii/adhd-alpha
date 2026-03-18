import { createClientFromRequest } from 'npm:@base44/sdk@0.8.6';

Deno.serve(async (req) => {
  try {
    const { assessmentId, token, respondentName, responses, subscaleScores, totalScore } = await req.json();

    if (!assessmentId || !token) {
      return Response.json({ error: 'Missing required fields' }, { status: 400 });
    }

    // Create client from request
    const base44 = createClientFromRequest(req);
    
    // Validate assessment and token using service role
    const assessments = await base44.asServiceRole.entities.Assessment.filter({ id: assessmentId });
    const assessment = assessments[0];

    if (!assessment) {
      return Response.json({ error: 'Assessment not found' }, { status: 404 });
    }

    if (assessment.access_token !== token) {
      return Response.json({ error: 'Invalid token' }, { status: 403 });
    }

    if (assessment.status === 'completed') {
      return Response.json({ error: 'Assessment already completed' }, { status: 410 });
    }

    // Create response record
    await base44.asServiceRole.entities.AssessmentResponse.create({
      assessment_id: assessmentId,
      patient_id: assessment.patient_id,
      patient_name: assessment.patient_name,
      assessment_type: assessment.assessment_type,
      respondent_name: respondentName,
      respondent_role: assessment.recipient_role,
      responses: responses,
      subscale_scores: subscaleScores,
      total_score: totalScore,
      completion_date: new Date().toISOString()
    });

    // Update assessment status
    await base44.asServiceRole.entities.Assessment.update(assessmentId, {
      status: 'completed'
    });

    return Response.json({ success: true });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
});