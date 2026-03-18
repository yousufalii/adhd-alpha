import { useState } from "react";
import { base44 } from "@/api/base44Client";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import { TrendingUp, Save, ThumbsUp, Minus, ThumbsDown } from "lucide-react";
import { format } from "date-fns";

const INTERVENTIONS = [
  { key: 'seating_change', label: 'Seating Changes', icon: '🪑' },
  { key: 'movement_breaks', label: 'Movement Breaks', icon: '🏃' },
  { key: 'extended_time', label: 'Extended Time', icon: '⏱️' },
  { key: 'visual_schedules', label: 'Visual Schedules', icon: '📅' },
  { key: 'chunking', label: 'Chunking Assignments', icon: '✂️' },
  { key: 'check_ins', label: 'Frequent Check-ins', icon: '✅' },
  { key: 'reduced_distractions', label: 'Reduced Distractions', icon: '🔇' },
  { key: 'written_instructions', label: 'Written Instructions', icon: '📝' },
  { key: 'fidget_tools', label: 'Fidget Tools', icon: '🎯' },
  { key: 'preferential_seating', label: 'Preferential Seating', icon: '⭐' }
];

const EFFECTIVENESS_OPTIONS = [
  { value: 'helpful', label: 'Helpful', icon: ThumbsUp, color: 'emerald' },
  { value: 'neutral', label: 'Neutral', icon: Minus, color: 'slate' },
  { value: 'not_helpful', label: 'Not Helpful', icon: ThumbsDown, color: 'rose' }
];

export default function InterventionTracker({ student }) {
  const queryClient = useQueryClient();
  const [selectedInterventions, setSelectedInterventions] = useState({});

  const saveInterventionMutation = useMutation({
    mutationFn: (data) => base44.entities.SymptomLog.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['symptomLogs'] });
      setSelectedInterventions({});
    }
  });

  const toggleIntervention = (key) => {
    setSelectedInterventions(prev => ({
      ...prev,
      [key]: prev[key] ? undefined : { used: true, effectiveness: 'neutral' }
    }));
  };

  const setEffectiveness = (key, effectiveness) => {
    setSelectedInterventions(prev => ({
      ...prev,
      [key]: { ...prev[key], effectiveness }
    }));
  };

  const handleSave = () => {
    const usedInterventions = Object.entries(selectedInterventions)
      .filter(([_, data]) => data?.used)
      .map(([key, data]) => ({
        intervention: INTERVENTIONS.find(i => i.key === key)?.label,
        effectiveness: data.effectiveness
      }));

    saveInterventionMutation.mutate({
      patient_id: student.id,
      reporter_role: 'teacher',
      date: format(new Date(), 'yyyy-MM-dd'),
      time_of_day: 'afternoon',
      symptoms: [],
      notes: `Interventions used: ${JSON.stringify(usedInterventions)}`,
      overall_rating: 7
    });
  };

  return (
    <div className="space-y-6">
      <div className="p-4 bg-emerald-50 rounded-lg border border-emerald-200">
        <div className="flex items-center gap-3">
          <TrendingUp className="w-5 h-5 text-emerald-600" />
          <div>
            <p className="font-semibold text-slate-800">Intervention & Accommodation Tracker</p>
            <p className="text-sm text-slate-600">Track what helps • Valuable for treatment planning</p>
          </div>
        </div>
      </div>

      <div className="space-y-3">
        {INTERVENTIONS.map(intervention => {
          const isSelected = selectedInterventions[intervention.key]?.used;
          const effectiveness = selectedInterventions[intervention.key]?.effectiveness;

          return (
            <Card key={intervention.key} className={`border-slate-200 transition-all ${
              isSelected ? 'ring-2 ring-emerald-500 bg-emerald-50/50' : ''
            }`}>
              <CardContent className="p-4">
                <div className="space-y-3">
                  <div className="flex items-center gap-3">
                    <Checkbox
                      checked={isSelected}
                      onCheckedChange={() => toggleIntervention(intervention.key)}
                      id={intervention.key}
                    />
                    <label 
                      htmlFor={intervention.key}
                      className="flex items-center gap-2 cursor-pointer flex-1"
                    >
                      <span className="text-xl">{intervention.icon}</span>
                      <span className="font-medium text-slate-800">{intervention.label}</span>
                    </label>
                  </div>

                  {isSelected && (
                    <div className="ml-8 space-y-2">
                      <p className="text-xs text-slate-600">Rate effectiveness:</p>
                      <div className="flex gap-2">
                        {EFFECTIVENESS_OPTIONS.map(option => {
                          const Icon = option.icon;
                          const isActive = effectiveness === option.value;
                          return (
                            <Button
                              key={option.value}
                              size="sm"
                              variant={isActive ? 'default' : 'outline'}
                              onClick={() => setEffectiveness(intervention.key, option.value)}
                              className={isActive ? `bg-${option.color}-600 hover:bg-${option.color}-700` : ''}
                            >
                              <Icon className="w-3 h-3 mr-1" />
                              {option.label}
                            </Button>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      <Button 
        onClick={handleSave}
        disabled={Object.keys(selectedInterventions).length === 0 || saveInterventionMutation.isPending}
        className="w-full bg-emerald-600 hover:bg-emerald-700"
      >
        {saveInterventionMutation.isPending ? "Saving..." : (
          <>
            <Save className="w-4 h-4 mr-2" />
            Save Intervention Log
          </>
        )}
      </Button>

      <div className="p-3 bg-emerald-50 rounded-lg border border-emerald-200">
        <p className="text-xs text-slate-600">
          📊 Extremely valuable for treatment planning
          <br />
          ✓ Helps identify what accommodations work best
          <br />
          ✓ Data shared with clinicians for evidence-based adjustments
        </p>
      </div>
    </div>
  );
}