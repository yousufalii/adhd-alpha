import { createClient } from 'npm:@base44/sdk@0.8.4';

const VANDERBILT_PARENT_QUESTIONS = [
  { id: 'q1', text: 'Fails to give close attention to details or makes careless mistakes', subscale: 'inattention' },
  { id: 'q2', text: 'Has difficulty sustaining attention', subscale: 'inattention' },
  { id: 'q3', text: 'Does not seem to listen when spoken to directly', subscale: 'inattention' },
  { id: 'q4', text: 'Does not follow through on instructions', subscale: 'inattention' },
  { id: 'q5', text: 'Has difficulty organizing tasks', subscale: 'inattention' },
  { id: 'q6', text: 'Avoids tasks requiring sustained mental effort', subscale: 'inattention' },
  { id: 'q7', text: 'Loses things necessary for tasks', subscale: 'inattention' },
  { id: 'q8', text: 'Is easily distracted', subscale: 'inattention' },
  { id: 'q9', text: 'Is forgetful in daily activities', subscale: 'inattention' },
  { id: 'q10', text: 'Fidgets with hands or feet', subscale: 'hyperactivity' },
  { id: 'q11', text: 'Leaves seat when remaining seated is expected', subscale: 'hyperactivity' },
  { id: 'q12', text: 'Runs about or climbs excessively', subscale: 'hyperactivity' },
  { id: 'q13', text: 'Has difficulty playing quietly', subscale: 'hyperactivity' },
  { id: 'q14', text: 'Is "on the go" or acts as if "driven by a motor"', subscale: 'hyperactivity' },
  { id: 'q15', text: 'Talks excessively', subscale: 'hyperactivity' },
  { id: 'q16', text: 'Blurts out answers before questions completed', subscale: 'hyperactivity' },
  { id: 'q17', text: 'Has difficulty waiting turn', subscale: 'hyperactivity' },
  { id: 'q18', text: 'Interrupts or intrudes on others', subscale: 'hyperactivity' },
  { id: 'q19', text: 'Loses temper', subscale: 'oppositional_defiant' },
  { id: 'q20', text: 'Argues with adults', subscale: 'oppositional_defiant' },
  { id: 'q21', text: 'Actively defies or refuses adult requests', subscale: 'oppositional_defiant' },
  { id: 'q22', text: 'Deliberately annoys people', subscale: 'oppositional_defiant' },
  { id: 'q23', text: 'Blames others for mistakes', subscale: 'oppositional_defiant' },
  { id: 'q24', text: 'Is touchy or easily annoyed by others', subscale: 'oppositional_defiant' },
  { id: 'q25', text: 'Is angry or resentful', subscale: 'oppositional_defiant' },
  { id: 'q26', text: 'Is spiteful or vindictive', subscale: 'oppositional_defiant' },
  { id: 'q27', text: 'Is fearful, anxious, or worried', subscale: 'anxiety_depression' },
  { id: 'q28', text: 'Is self-conscious or easily embarrassed', subscale: 'anxiety_depression' },
  { id: 'q29', text: 'Is afraid to try new things for fear of making mistakes', subscale: 'anxiety_depression' },
  { id: 'q30', text: 'Feels worthless or inferior', subscale: 'anxiety_depression' },
  { id: 'q31', text: 'Blames self for problems', subscale: 'anxiety_depression' },
  { id: 'q32', text: 'Feels lonely, unwanted, or unloved', subscale: 'anxiety_depression' },
  { id: 'q33', text: 'Is sad, unhappy, or depressed', subscale: 'anxiety_depression' }
];

const PERFORMANCE_QUESTIONS = [
  { id: 'p1', text: 'Reading', category: 'academic' },
  { id: 'p2', text: 'Mathematics', category: 'academic' },
  { id: 'p3', text: 'Written expression', category: 'academic' },
  { id: 'p4', text: 'Relationship with peers', category: 'behavioral' },
  { id: 'p5', text: 'Following directions', category: 'behavioral' },
  { id: 'p6', text: 'Disrupting class', category: 'behavioral' },
  { id: 'p7', text: 'Assignment completion', category: 'behavioral' },
  { id: 'p8', text: 'Organizational skills', category: 'behavioral' }
];

Deno.serve(async (req) => {
  const url = new URL(req.url);
  const publicId = url.searchParams.get('pid');
  const token = url.searchParams.get('token');

  if (!publicId || !token) {
    return new Response('Invalid link', { status: 400, headers: { 'Content-Type': 'text/plain' } });
  }

  // Fetch assessment
  const base44 = createClient(
    Deno.env.get("BASE44_APP_ID"),
    Deno.env.get("BASE44_SERVICE_ROLE_KEY")
  );
  
  const assessments = await base44.entities.Assessment.filter({ public_id: publicId });
  const assessment = assessments[0];

  if (!assessment || assessment.access_token !== token) {
    return new Response('Invalid or expired link', { status: 403, headers: { 'Content-Type': 'text/plain' } });
  }

  if (assessment.status === 'completed') {
    return new Response('This assessment has already been completed', { status: 410, headers: { 'Content-Type': 'text/plain' } });
  }

  // Generate HTML
  const html = `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>ADHD Assessment - ${assessment.patient_name}</title>
  <script src="https://cdn.tailwindcss.com"></script>
</head>
<body class="bg-gradient-to-br from-violet-50 via-white to-slate-50 min-h-screen">
  <div class="max-w-4xl mx-auto p-4 py-8">
    <!-- Header -->
    <div class="bg-white rounded-xl shadow-sm p-6 mb-6">
      <div class="flex items-center gap-3 mb-4">
        <div class="w-12 h-12 rounded-xl bg-gradient-to-br from-violet-500 to-purple-600 flex items-center justify-center">
          <svg class="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z"></path>
          </svg>
        </div>
        <div>
          <h1 class="text-2xl font-bold text-slate-800">ADHD Assessment</h1>
          <p class="text-slate-500">For: ${assessment.patient_name}</p>
        </div>
      </div>
      <div class="bg-violet-50 rounded-lg p-4">
        <p class="text-sm text-violet-800">
          This assessment helps evaluate attention, behavior, and emotional symptoms. 
          Please answer based on the child's behavior over the past 6 months.
        </p>
      </div>
    </div>

    <!-- Form -->
    <form id="assessmentForm" class="space-y-6">
      <div class="bg-white rounded-xl shadow-sm p-6">
        <h2 class="text-lg font-semibold mb-4">Your Information</h2>
        <input type="text" id="respondentName" required placeholder="Your full name" 
          class="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-violet-500 focus:border-transparent">
      </div>

      <div class="bg-white rounded-xl shadow-sm p-6">
        <h2 class="text-lg font-semibold mb-4">Behavior Questions</h2>
        <p class="text-sm text-slate-600 mb-6">Rate each behavior: Never (0), Occasionally (1), Often (2), Very Often (3)</p>
        <div class="space-y-6">
          ${VANDERBILT_PARENT_QUESTIONS.map((q, idx) => `
            <div class="pb-4 border-b border-slate-100">
              <p class="font-medium text-slate-800 mb-3">${idx + 1}. ${q.text}</p>
              <div class="flex gap-2 flex-wrap">
                ${[0, 1, 2, 3].map(val => `
                  <label class="flex items-center cursor-pointer">
                    <input type="radio" name="${q.id}" value="${val}" required class="peer sr-only">
                    <div class="px-4 py-2 rounded-lg border border-slate-200 peer-checked:bg-violet-100 peer-checked:border-violet-300 peer-checked:text-violet-800 hover:border-slate-300 transition">
                      ${['Never', 'Occasionally', 'Often', 'Very Often'][val]}
                    </div>
                  </label>
                `).join('')}
              </div>
            </div>
          `).join('')}
        </div>
      </div>

      <div class="bg-white rounded-xl shadow-sm p-6">
        <h2 class="text-lg font-semibold mb-4">Performance Questions</h2>
        <p class="text-sm text-slate-600 mb-6">Rate performance: Excellent (1), Above Average (2), Average (3), Somewhat of a Problem (4), Problematic (5)</p>
        <div class="space-y-6">
          ${PERFORMANCE_QUESTIONS.map((q, idx) => `
            <div class="pb-4 border-b border-slate-100">
              <p class="font-medium text-slate-800 mb-3">${idx + 1}. ${q.text}</p>
              <div class="flex gap-2 flex-wrap">
                ${[1, 2, 3, 4, 5].map(val => `
                  <label class="flex items-center cursor-pointer">
                    <input type="radio" name="${q.id}" value="${val}" required class="peer sr-only">
                    <div class="px-3 py-2 rounded-lg border border-slate-200 text-sm peer-checked:bg-violet-100 peer-checked:border-violet-300 peer-checked:text-violet-800 hover:border-slate-300 transition">
                      ${['Excellent', 'Above Avg', 'Average', 'Problem', 'Problematic'][val - 1]}
                    </div>
                  </label>
                `).join('')}
              </div>
            </div>
          `).join('')}
        </div>
      </div>

      <button type="submit" id="submitBtn" 
        class="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-semibold py-3 px-6 rounded-lg transition">
        Submit Assessment
      </button>
    </form>

    <div id="successMessage" class="hidden bg-white rounded-xl shadow-sm p-8 text-center">
      <div class="w-20 h-20 rounded-full bg-emerald-100 flex items-center justify-center mx-auto mb-6">
        <svg class="w-10 h-10 text-emerald-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7"></path>
        </svg>
      </div>
      <h2 class="text-2xl font-semibold text-slate-800 mb-2">Thank You!</h2>
      <p class="text-slate-600">Your assessment has been submitted successfully.</p>
    </div>
  </div>

  <script>
    document.getElementById('assessmentForm').addEventListener('submit', async (e) => {
      e.preventDefault();
      const submitBtn = document.getElementById('submitBtn');
      submitBtn.disabled = true;
      submitBtn.textContent = 'Submitting...';

      const formData = new FormData(e.target);
      const respondentName = document.getElementById('respondentName').value;
      
      const responses = [];
      const subscaleScores = { inattention: 0, hyperactivity: 0, oppositional_defiant: 0, anxiety_depression: 0 };
      
      ${JSON.stringify(VANDERBILT_PARENT_QUESTIONS)}.forEach(q => {
        const value = parseInt(formData.get(q.id));
        responses.push({
          question_id: q.id,
          question_text: q.text,
          answer: value,
          answer_text: ['Never', 'Occasionally', 'Often', 'Very Often'][value]
        });
        if (subscaleScores[q.subscale] !== undefined) {
          subscaleScores[q.subscale] += value;
        }
      });

      ${JSON.stringify(PERFORMANCE_QUESTIONS)}.forEach(q => {
        const value = parseInt(formData.get(q.id));
        responses.push({
          question_id: q.id,
          question_text: q.text,
          answer: value,
          answer_text: ['Excellent', 'Above Average', 'Average', 'Somewhat of a Problem', 'Problematic'][value - 1]
        });
      });

      const totalScore = Object.values(subscaleScores).reduce((a, b) => a + b, 0);

      try {
        const response = await fetch('/api/submitPublicAssessment', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            assessmentId: '${assessment.id}',
            token: '${token}',
            respondentName,
            responses,
            subscaleScores,
            totalScore
          })
        });

        if (response.ok) {
          document.getElementById('assessmentForm').style.display = 'none';
          document.getElementById('successMessage').classList.remove('hidden');
        } else {
          alert('Failed to submit assessment. Please try again.');
          submitBtn.disabled = false;
          submitBtn.textContent = 'Submit Assessment';
        }
      } catch (error) {
        alert('Error submitting assessment. Please try again.');
        submitBtn.disabled = false;
        submitBtn.textContent = 'Submit Assessment';
      }
    });
  </script>
</body>
</html>
  `;

  return new Response(html, {
    headers: { 'Content-Type': 'text/html' }
  });
});