import { createClientFromRequest } from 'npm:@base44/sdk@0.8.6';

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    
    // Verify parent is authenticated
    const parent = await base44.auth.me();
    if (!parent) {
      return Response.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { username, password } = await req.json();

    if (!username || !password) {
      return Response.json({ error: 'Username and password are required' }, { status: 400 });
    }

    // Create a temporary email using username for the child account
    const tempEmail = `${username.toLowerCase().replace(/\s/g, '')}@child.local`;

    // Use service role to create the user
    try {
      await base44.users.inviteUser(tempEmail, "user");
      
      return Response.json({ 
        success: true,
        username,
        tempEmail,
        message: 'Child user account created successfully'
      });
    } catch (error) {
      return Response.json({ 
        error: error.message || 'Failed to create child user account' 
      }, { status: 500 });
    }

  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
});