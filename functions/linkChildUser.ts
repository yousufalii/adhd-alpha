import { createClientFromRequest } from 'npm:@base44/sdk@0.8.6';

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    
    // Authenticate user
    const user = await base44.auth.me();
    if (!user) {
      return Response.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Get data from request
    const { patientId, childEmail } = await req.json();
    
    if (!patientId || !childEmail) {
      return Response.json({ error: 'patientId and childEmail are required' }, { status: 400 });
    }

    // Find user by email using service role
    const users = await base44.asServiceRole.entities.User.list();
    const foundUser = users.find(u => u.email.toLowerCase() === childEmail.toLowerCase().trim());
    
    if (!foundUser) {
      return Response.json({ 
        error: `No user found with email ${childEmail}. Make sure they've created their account first.` 
      }, { status: 404 });
    }

    // Update patient with user_id
    const patient = await base44.entities.Patient.get(patientId);
    await base44.entities.Patient.update(patientId, {
      ...patient,
      user_id: foundUser.id
    });

    return Response.json({ 
      success: true, 
      userId: foundUser.id,
      email: foundUser.email 
    });
  } catch (error) {
    console.error('Error:', error);
    return Response.json({ error: error.message }, { status: 500 });
  }
});