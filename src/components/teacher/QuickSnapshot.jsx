import { useState } from "react";
import { base44 } from "@/api/base44Client";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import { Card, CardContent } from "@/components/ui/card";
import { Clock, Save, TrendingUp } from "lucide-react";
import { format } from "date-fns";

const SNAPSHOT_METRICS = [
  { key: 'sustained_attention', label: 'Sustained Attention', description: 'Maintains focus on tasks' },
  { key: 'task_completion', label: 'Task Completion', description: 'Completes assigned work' },
  { key: 'impulsivity', label: 'Impulsivity Control', description: 'Thinks before acting' },
  { key: 'classroom_behavior', label: 'Classroom Behavior', description: 'Follows classroom rules' },
  { key: 'emotional_regulation', label: 'Emotional Regulation', description: 'Manages emotions appropriately' },
  { key: 'peer_interactions', label: 'Peer Interactions', description: 'Positive social interactions' },
  { key: 'transitions', label: 'Transitions', description: 'Handles activity changes' },
  { key: 'organization', label: 'Organization', description: 'Manages materials and tasks' }
];

const SCALE_LABELS = ['Never', 'Rarely', 'Sometimes', 'Often'];

export default function QuickSnapshot({ student }) {
  const queryClient = useQueryClient();
  const [ratings, setRatings] = useState(
    SNAPSHOT_METRICS.reduce((acc, metric) => ({ ...acc, [metric.key]: 2 }), {})
  );
  const [timeOfDay, setTimeOfDay] = useState('morning');

  const saveSnapshotMutation = useMutation({
    mutationFn: (data) => base44.entities.SymptomLog.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['symptomLogs'] });
      // Reset ratings
      setRatings(SNAPSHOT_METRICS.reduce((acc, metric) => ({ ...acc, [metric.key]: 2 }), {}));
    }
  });

  const handleSave = () => {
    const symptoms = SNAPSHOT_METRICS.map(metric => ({
      name: metric.label,
      severity: ratings[metric.key],
      category: 'teacher_snapshot'
    }));

    const avgRating = Math.round(
      Object.values(ratings).reduce((sum, val) => sum + val, 0) / SNAPSHOT_METRICS.length
    );

    saveSnapshotMutation.mutate({
      patient_id: student.id,
      reporter_role: 'teacher',
      date: format(new Date(), 'yyyy-MM-dd'),
      time_of_day: timeOfDay,
      symptoms,
      overall_rating: avgRating,
      notes: 'Quick teacher snapshot'
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between p-4 bg-amber-50 rounded-lg border border-amber-200">
        <div className="flex items-center gap-3">
          <Clock className="w-5 h-5 text-amber-600" />
          <div>
            <p className="font-semibold text-slate-800">Quick Daily/Weekly Snapshot</p>
            <p className="text-sm text-slate-600">Takes 30-60 seconds • Auto-graphed over time</p>
          </div>
        </div>
        <div className="flex gap-2">
          {['morning', 'afternoon', 'end_of_day'].map(time => (
            <Button
              key={time}
              size="sm"
              variant={timeOfDay === time ? 'default' : 'outline'}
              onClick={() => setTimeOfDay(time)}
              className="text-xs"
            >
              {time.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase())}
            </Button>
          ))}
        </div>
      </div>

      <div className="space-y-4">
        {SNAPSHOT_METRICS.map(metric => (
          <Card key={metric.key} className="border-slate-200">
            <CardContent className="p-4">
              <div className="space-y-3">
                <div>
                  <h4 className="font-medium text-slate-800">{metric.label}</h4>
                  <p className="text-xs text-slate-500">{metric.description}</p>
                </div>
                
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-slate-600">Rating:</span>
                    <span className="text-sm font-semibold text-amber-600">
                      {SCALE_LABELS[ratings[metric.key]]}
                    </span>
                  </div>
                  
                  <Slider
                    value={[ratings[metric.key]]}
                    onValueChange={(v) => setRatings({ ...ratings, [metric.key]: v[0] })}
                    max={3}
                    step={1}
                    className="w-full"
                  />
                  
                  <div className="flex justify-between text-xs text-slate-400">
                    {SCALE_LABELS.map(label => (
                      <span key={label}>{label}</span>
                    ))}
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="flex gap-3">
        <Button 
          onClick={handleSave}
          disabled={saveSnapshotMutation.isPending}
          className="flex-1 bg-amber-600 hover:bg-amber-700"
        >
          {saveSnapshotMutation.isPending ? (
            "Saving..."
          ) : (
            <>
              <Save className="w-4 h-4 mr-2" />
              Save Snapshot
            </>
          )}
        </Button>
        <Button variant="outline" className="flex-1">
          <TrendingUp className="w-4 h-4 mr-2" />
          View Trends
        </Button>
      </div>

      <div className="p-3 bg-emerald-50 rounded-lg border border-emerald-200">
        <p className="text-xs text-slate-600">
          ✓ Data shared with parents & clinicians (with consent)
          <br />
          ✓ Auto-compared against baseline
          <br />
          ✓ FERPA-compliant: No medical details visible to you
        </p>
      </div>
    </div>
  );
}