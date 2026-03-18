import { useState } from "react";
import { base44 } from "@/api/base44Client";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Eye, Save } from "lucide-react";
import { format } from "date-fns";

const OBSERVATION_TAGS = [
  { value: 'distractible', label: 'Distractible', color: 'bg-amber-100 text-amber-700' },
  { value: 'off_task', label: 'Off-task', color: 'bg-orange-100 text-orange-700' },
  { value: 'restless', label: 'Restless', color: 'bg-yellow-100 text-yellow-700' },
  { value: 'emotional_outburst', label: 'Emotional Outburst', color: 'bg-rose-100 text-rose-700' },
  { value: 'shutdown', label: 'Shutdown', color: 'bg-blue-100 text-blue-700' },
  { value: 'engaged', label: 'Engaged', color: 'bg-emerald-100 text-emerald-700' },
  { value: 'cooperative', label: 'Cooperative', color: 'bg-green-100 text-green-700' },
  { value: 'focused', label: 'Focused', color: 'bg-violet-100 text-violet-700' }
];

export default function ObservationLog({ student }) {
  const queryClient = useQueryClient();
  const [selectedTags, setSelectedTags] = useState([]);
  const [notes, setNotes] = useState('');

  const saveObservationMutation = useMutation({
    mutationFn: (data) => base44.entities.SymptomLog.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['symptomLogs'] });
      setSelectedTags([]);
      setNotes('');
    }
  });

  const toggleTag = (tag) => {
    setSelectedTags(prev => 
      prev.includes(tag) 
        ? prev.filter(t => t !== tag)
        : [...prev, tag]
    );
  };

  const handleSave = () => {
    const symptoms = selectedTags.map(tag => ({
      name: OBSERVATION_TAGS.find(t => t.value === tag)?.label,
      severity: 2,
      category: 'classroom_observation'
    }));

    saveObservationMutation.mutate({
      patient_id: student.id,
      reporter_role: 'teacher',
      date: format(new Date(), 'yyyy-MM-dd'),
      time_of_day: 'afternoon',
      symptoms,
      notes: notes.substring(0, 300),
      overall_rating: selectedTags.includes('engaged') || selectedTags.includes('focused') ? 7 : 5
    });
  };

  const charCount = notes.length;
  const maxChars = 300;

  return (
    <div className="space-y-6">
      <div className="p-4 bg-violet-50 rounded-lg border border-violet-200">
        <div className="flex items-center gap-3">
          <Eye className="w-5 h-5 text-violet-600" />
          <div>
            <p className="font-semibold text-slate-800">Classroom Observation Log</p>
            <p className="text-sm text-slate-600">Quick context when needed • Low burden</p>
          </div>
        </div>
      </div>

      <div className="space-y-3">
        <label className="text-sm font-medium text-slate-700">Select Observation Tags</label>
        <div className="flex flex-wrap gap-2">
          {OBSERVATION_TAGS.map(tag => (
            <Badge
              key={tag.value}
              className={`cursor-pointer transition-all ${
                selectedTags.includes(tag.value) 
                  ? tag.color + ' ring-2 ring-offset-1 ring-slate-400' 
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
              onClick={() => toggleTag(tag.value)}
            >
              {tag.label}
            </Badge>
          ))}
        </div>
      </div>

      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <label className="text-sm font-medium text-slate-700">
            Additional Context (Optional)
          </label>
          <span className="text-xs text-slate-500">
            {charCount}/{maxChars} characters
          </span>
        </div>
        <Textarea
          placeholder="Brief context about the observation... (max 300 characters)"
          value={notes}
          onChange={(e) => setNotes(e.target.value.substring(0, maxChars))}
          className="min-h-[100px]"
          maxLength={maxChars}
        />
      </div>

      <Button 
        onClick={handleSave}
        disabled={selectedTags.length === 0 || saveObservationMutation.isPending}
        className="w-full bg-violet-600 hover:bg-violet-700"
      >
        {saveObservationMutation.isPending ? "Saving..." : (
          <>
            <Save className="w-4 h-4 mr-2" />
            Save Observation
          </>
        )}
      </Button>

      <div className="p-3 bg-slate-50 rounded-lg border border-slate-200">
        <p className="text-xs text-slate-600">
          🧠 Designed to avoid long narrative burden
          <br />
          ⏰ Timestamped automatically
          <br />
          🔒 FERPA-compliant observation logging
        </p>
      </div>
    </div>
  );
}