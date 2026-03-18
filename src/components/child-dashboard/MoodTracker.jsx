import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Heart } from "lucide-react";
import { motion } from "framer-motion";
import { cn } from "@/lib/utils";
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { format } from "date-fns";

const MOODS = [
  { emoji: "😊", label: "Great", value: 5, color: "emerald", key: "great" },
  { emoji: "🙂", label: "Good", value: 4, color: "blue", key: "good" },
  { emoji: "😐", label: "Okay", value: 3, color: "amber", key: "okay" },
  { emoji: "😟", label: "Not Great", value: 2, color: "orange", key: "not_great" },
  { emoji: "😢", label: "Sad", value: 1, color: "rose", key: "sad" },
];

const getTimeOfDay = () => {
  const hour = new Date().getHours();
  if (hour < 12) return "morning";
  if (hour < 17) return "afternoon";
  return "evening";
};

export default function MoodTracker({ onMoodLog, patientId }) {
  const [selectedMood, setSelectedMood] = useState(null);
  const queryClient = useQueryClient();
  const today = format(new Date(), 'yyyy-MM-dd');
  const timeOfDay = getTimeOfDay();

  const { data: todayLogs = [] } = useQuery({
    queryKey: ['moodLogs', patientId, today],
    queryFn: async () => {
      if (!patientId) return [];
      try {
        return await base44.entities.MoodLog.filter({ patient_id: patientId, date: today });
      } catch {
        return [];
      }
    },
    enabled: !!patientId,
    staleTime: 30000
  });

  const logMoodMutation = useMutation({
    mutationFn: (data) => base44.entities.MoodLog.create(data),
    onMutate: async (newMood) => {
      await queryClient.cancelQueries({ queryKey: ['moodLogs', patientId, today] });
      const previousMoods = queryClient.getQueryData(['moodLogs', patientId, today]);
      queryClient.setQueryData(['moodLogs', patientId, today], (old) => [...(old || []), { ...newMood, id: 'temp-' + Date.now() }]);
      return { previousMoods };
    },
    onError: (err, newMood, context) => {
      queryClient.setQueryData(['moodLogs', patientId, today], context.previousMoods);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['moodLogs'] });
    }
  });

  const alreadyLoggedThisPeriod = todayLogs.some(log => log.time_of_day === timeOfDay);

  const handleMoodSelect = async (mood) => {
    if (alreadyLoggedThisPeriod) {
      setSelectedMood({ ...mood, alreadyLogged: true });
      setTimeout(() => setSelectedMood(null), 2000);
      return;
    }

    setSelectedMood(mood);
    
    // If no patientId, still award points
    if (!patientId) {
      if (onMoodLog) {
        onMoodLog(5);
      }
      setTimeout(() => setSelectedMood(null), 2000);
      return;
    }
    
    await logMoodMutation.mutateAsync({
      patient_id: patientId,
      mood: mood.key,
      mood_value: mood.value,
      date: today,
      time_of_day: timeOfDay,
      points_awarded: 5
    });
    
    // Send notification to parent if mood is concerning (not great or sad)
    if (mood.value <= 2) {
      try {
        const patients = await base44.entities.Patient.list();
        const patient = patients.find(p => p.id === patientId);
        
        // Use parent_email if available, otherwise use created_by (parent who created the patient)
        const parentEmail = patient?.parent_email || patient?.created_by;
        
        if (parentEmail && patient) {
          await base44.entities.Notification.create({
            parent_email: parentEmail,
            patient_id: patientId,
            patient_name: patient.name,
            type: 'mood_logged',
            title: `${patient.name} is feeling ${mood.label.toLowerCase()}`,
            message: `${patient.name} just checked in and indicated they are feeling ${mood.label.toLowerCase()} this ${timeOfDay}. You may want to check in with them.`
          });
        }
      } catch (error) {
        console.error('Failed to send parent notification:', error);
      }
    }
    
    if (onMoodLog) {
      onMoodLog(5);
    }
    setTimeout(() => setSelectedMood(null), 2000);
  };

  return (
    <Card className="shadow-lg border-2 border-pink-200 bg-gradient-to-br from-white to-pink-50">
      <CardHeader>
        <CardTitle className="text-2xl font-bold text-pink-700 flex items-center gap-2">
          <Heart className="w-6 h-6" />
          How are you feeling this {timeOfDay}?
        </CardTitle>
        {alreadyLoggedThisPeriod && (
          <p className="text-xs text-amber-600 mt-1">
            You've already checked in this {timeOfDay}. Try again later!
          </p>
        )}
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid grid-cols-5 gap-3">
          {MOODS.map((mood) => (
            <motion.button
              key={mood.value}
              onClick={() => handleMoodSelect(mood)}
              whileHover={{ scale: alreadyLoggedThisPeriod ? 1 : 1.1 }}
              whileTap={{ scale: alreadyLoggedThisPeriod ? 1 : 0.95 }}
              disabled={alreadyLoggedThisPeriod}
              className={cn(
                "flex flex-col items-center gap-2 p-4 rounded-2xl border-2 transition-all",
                selectedMood?.value === mood.value
                  ? `border-${mood.color}-400 bg-${mood.color}-50`
                  : "border-slate-200 hover:border-slate-300",
                alreadyLoggedThisPeriod && "opacity-50 cursor-not-allowed"
              )}
            >
              <span className="text-4xl">{mood.emoji}</span>
              <span className="text-xs font-medium text-slate-700">{mood.label}</span>
            </motion.button>
          ))}
        </div>
        {selectedMood && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className={cn(
              "text-center p-4 rounded-xl border-2",
              selectedMood.alreadyLogged 
                ? "bg-amber-50 border-amber-300" 
                : "bg-white border-emerald-300"
            )}
          >
            <p className="text-lg font-semibold text-slate-800">
              {selectedMood.alreadyLogged 
                ? "⚠️ Already logged this period!"
                : "Thanks for checking in! +5 points 🌟"}
            </p>
          </motion.div>
        )}
      </CardContent>
    </Card>
  );
}