import { createClientFromRequest } from 'npm:@base44/sdk@0.8.6';

Deno.serve(async (req) => {
  try {
    // Handle both JSON body and query params
    let pid, token;
    
    if (req.method === 'POST') {
      const body = await req.json();
      pid = body.pid;
      token = body.token;
    } else {
      const url = new URL(req.url);
      pid = url.searchParams.get('pid');
      token = url.searchParams.get('token');
    }

    if (!pid || !token) {
      return Response.json({ error: 'Missing pid or token' }, { status: 400 });
    }

    // Create client from request
    const base44 = createClientFromRequest(req);
    
    // Use service role to bypass RLS and fetch assessment by id
    const assessments = await base44.asServiceRole.entities.Assessment.filter({ id: pid });
    const assessment = assessments[0];

    if (!assessment) {
      return Response.json({ error: 'Assessment not found' }, { status: 404 });
    }

    // Validate token
    if (assessment.access_token !== token) {
      return Response.json({ error: 'Invalid token' }, { status: 403 });
    }

    // Check if already completed
    if (assessment.status === 'completed') {
      return Response.json({ error: 'Assessment already completed' }, { status: 410 });
    }

    return Response.json({ assessment });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
});