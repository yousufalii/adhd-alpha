import { useState } from "react";
import { base44 } from "@/api/base44Client";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { CheckSquare, Save, TrendingUp } from "lucide-react";
import { format } from "date-fns";

const ACADEMIC_METRICS = [
  { key: 'assignment_completion', label: 'Assignment Completion' },
  { key: 'work_accuracy', label: 'Work Accuracy' },
  { key: 'test_performance', label: 'Test Performance' },
  { key: 'following_instructions', label: 'Following Instructions' },
  { key: 'independent_work', label: 'Independent Work' },
  { key: 'need_for_redirection', label: 'Need for Redirection' }
];

const PERFORMANCE_LEVELS = ['Excellent', 'Good', 'Fair', 'Needs Support'];

export default function AcademicTracker({ student }) {
  const queryClient = useQueryClient();
  const [ratings, setRatings] = useState(
    ACADEMIC_METRICS.reduce((acc, metric) => ({ ...acc, [metric.key]: 'Good' }), {})
  );
  const [subject, setSubject] = useState('general');

  const saveAcademicMutation = useMutation({
    mutationFn: (data) => base44.entities.HomeworkTask.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['homeworkTasks'] });
    }
  });

  const handleSave = () => {
    saveAcademicMutation.mutate({
      patient_id: student.id,
      title: `Academic Check - ${format(new Date(), 'MMM d, yyyy')}`,
      subject: subject,
      description: JSON.stringify(ratings),
      status: 'completed',
      completed_date: new Date().toISOString(),
      notes: 'Teacher academic tracking'
    });
  };

  return (
    <div className="space-y-6">
      <div className="p-4 bg-blue-50 rounded-lg border border-blue-200">
        <div className="flex items-center gap-3 mb-3">
          <CheckSquare className="w-5 h-5 text-blue-600" />
          <div>
            <p className="font-semibold text-slate-800">Academic Functioning Tracker</p>
            <p className="text-sm text-slate-600">Track performance beyond behavior</p>
          </div>
        </div>
        
        <div className="space-y-2">
          <label className="text-sm font-medium text-slate-700">Subject Area</label>
          <Select value={subject} onValueChange={setSubject}>
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="general">General</SelectItem>
              <SelectItem value="math">Math</SelectItem>
              <SelectItem value="reading">Reading</SelectItem>
              <SelectItem value="writing">Writing</SelectItem>
              <SelectItem value="science">Science</SelectItem>
              <SelectItem value="social_studies">Social Studies</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="space-y-3">
        {ACADEMIC_METRICS.map(metric => (
          <Card key={metric.key} className="border-slate-200">
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <label className="text-sm font-medium text-slate-800">
                  {metric.label}
                </label>
                <Select 
                  value={ratings[metric.key]}
                  onValueChange={(v) => setRatings({ ...ratings, [metric.key]: v })}
                >
                  <SelectTrigger className="w-40">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {PERFORMANCE_LEVELS.map(level => (
                      <SelectItem key={level} value={level}>{level}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="flex gap-3">
        <Button 
          onClick={handleSave}
          disabled={saveAcademicMutation.isPending}
          className="flex-1 bg-blue-600 hover:bg-blue-700"
        >
          {saveAcademicMutation.isPending ? "Saving..." : (
            <>
              <Save className="w-4 h-4 mr-2" />
              Save Assessment
            </>
          )}
        </Button>
        <Button variant="outline" className="flex-1">
          <TrendingUp className="w-4 h-4 mr-2" />
          View Trends
        </Button>
      </div>

      <div className="p-3 bg-blue-50 rounded-lg border border-blue-200">
        <p className="text-xs text-slate-600">
          📈 Shown as trends, not raw grades
          <br />
          ✓ Helps identify functional performance patterns
          <br />
          ✓ Data supports treatment planning
        </p>
      </div>
    </div>
  );
}