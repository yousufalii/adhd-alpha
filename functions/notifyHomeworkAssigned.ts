import { createClientFromRequest } from 'npm:@base44/sdk@0.8.6';

Deno.serve(async (req) => {
    try {
        const base44 = createClientFromRequest(req);
        const { event, data } = await req.json();

        // Only process create events
        if (event.type !== 'create') {
            return Response.json({ success: true, message: 'Not a create event' });
        }

        const homework = data;

        // Fetch the patient to get parent email
        const patient = await base44.asServiceRole.entities.Patient.get(homework.patient_id);
        
        if (!patient) {
            return Response.json({ success: false, error: 'Patient not found' });
        }

        // Only notify if parent email exists
        if (patient.parent_email) {
            // Create notification for parent
            await base44.asServiceRole.entities.Notification.create({
                parent_email: patient.parent_email,
                patient_id: patient.id,
                patient_name: patient.name,
                type: 'general',
                title: 'New Homework Assignment',
                message: `${patient.name} has been assigned: ${homework.title} (${homework.subject}). Due: ${homework.due_date || 'Not specified'}`,
                is_read: false
            });

            // Send email notification
            await base44.asServiceRole.integrations.Core.SendEmail({
                to: patient.parent_email,
                subject: `New Homework Assignment for ${patient.name}`,
                body: `
                    <h2>New Homework Assignment</h2>
                    <p>${patient.name} has been assigned a new homework task:</p>
                    <ul>
                        <li><strong>Assignment:</strong> ${homework.title}</li>
                        <li><strong>Subject:</strong> ${homework.subject}</li>
                        <li><strong>Due Date:</strong> ${homework.due_date || 'Not specified'}</li>
                        ${homework.description ? `<li><strong>Description:</strong> ${homework.description}</li>` : ''}
                        ${homework.estimated_minutes ? `<li><strong>Estimated Time:</strong> ${homework.estimated_minutes} minutes</li>` : ''}
                    </ul>
                    <p>This assignment is now visible in your child's dashboard.</p>
                `
            });
        }

        return Response.json({ success: true });
    } catch (error) {
        console.error('Error notifying homework:', error);
        return Response.json({ error: error.message }, { status: 500 });
    }
});