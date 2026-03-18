import { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Pill, Sparkles, Bell, Clock } from "lucide-react";
import { format, parseISO, isAfter, isBefore, addMinutes } from "date-fns";
import confetti from "canvas-confetti";
import { motion, AnimatePresence } from "framer-motion";

const timeOfDayMap = {
  "morning": "Morning",
  "afternoon": "Afternoon", 
  "evening": "Evening",
  "night": "Night"
};

export default function MedicationTracker({ patientId, onMedicationTaken }) {
  const queryClient = useQueryClient();
  const [celebrating, setCelebrating] = useState(null);
  const [currentTime, setCurrentTime] = useState(new Date());

  const { data: medications = [] } = useQuery({
    queryKey: ['medications', patientId],
    queryFn: async () => {
      if (!patientId) return [];
      const allMedications = await base44.entities.Medication.filter({ is_active: true });
      return allMedications.filter(med => med.patient_id === patientId);
    },
    enabled: !!patientId,
    staleTime: 60000,
    refetchInterval: false
  });

  const { data: medicationLogs = [] } = useQuery({
    queryKey: ['medicationLogs'],
    queryFn: () => base44.entities.MedicationLog.list('-created_date', 50),
    staleTime: 30000,
    refetchInterval: false
  });

  const { data: patient } = useQuery({
    queryKey: ['patient', patientId],
    queryFn: async () => {
      if (!patientId) return null;
      const patients = await base44.entities.Patient.list();
      return patients.find(p => p.id === patientId);
    },
    enabled: !!patientId
  });

  // Update current time every minute
  useEffect(() => {
    const interval = setInterval(() => {
      setCurrentTime(new Date());
    }, 60000);
    return () => clearInterval(interval);
  }, []);

  const createLogMutation = useMutation({
    mutationFn: (data) => base44.entities.MedicationLog.create(data),
    onMutate: async (newLog) => {
      await queryClient.cancelQueries({ queryKey: ['medicationLogs'] });
      const previousLogs = queryClient.getQueryData(['medicationLogs']);
      queryClient.setQueryData(['medicationLogs'], (old) => [...(old || []), { ...newLog, id: 'temp-' + Date.now() }]);
      return { previousLogs };
    },
    onError: (err, newLog, context) => {
      queryClient.setQueryData(['medicationLogs'], context.previousLogs);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['medicationLogs'] });
    }
  });

  const launchCelebration = () => {
    // Confetti burst
    const count = 200;
    const defaults = {
      origin: { y: 0.7 }
    };

    function fire(particleRatio, opts) {
      confetti({
        ...defaults,
        ...opts,
        particleCount: Math.floor(count * particleRatio),
        spread: 90,
        startVelocity: 45,
      });
    }

    fire(0.25, {
      spread: 26,
      startVelocity: 55,
    });

    fire(0.2, {
      spread: 60,
    });

    fire(0.35, {
      spread: 100,
      decay: 0.91,
      scalar: 0.8
    });

    fire(0.1, {
      spread: 120,
      startVelocity: 25,
      decay: 0.92,
      scalar: 1.2
    });

    fire(0.1, {
      spread: 120,
      startVelocity: 45,
    });
  };

  const handleMedicationCheck = async (medication, time) => {
    const today = format(new Date(), 'yyyy-MM-dd');
    
    await createLogMutation.mutateAsync({
      medication_id: medication.id,
      patient_id: medication.patient_id,
      medication_name: medication.name,
      scheduled_time: time,
      taken_time: new Date().toISOString(),
      status: "taken",
      date: today,
      logged_by: "child"
    });

    // Notify parent
    if (patient && patient.parent_email) {
      try {
        await base44.entities.Notification.create({
          parent_email: patient.parent_email,
          patient_id: patient.id,
          patient_name: patient.name,
          type: 'general',
          title: 'Medication Taken',
          message: `${patient.name} took their medication: ${medication.name} (${medication.dosage}) at ${time}`,
          is_read: false
        });
      } catch (error) {
        console.error('Failed to notify parent:', error);
      }
    }

    // Trigger celebration
    setCelebrating(medication.id + time);
    launchCelebration();
    
    // Award points if callback provided
    if (onMedicationTaken) {
      onMedicationTaken(10);
    }

    setTimeout(() => {
      setCelebrating(null);
    }, 3000);
  };

  const isMedicationTaken = (medicationId, time) => {
    const today = format(new Date(), 'yyyy-MM-dd');
    return medicationLogs.some(
      log => log.medication_id === medicationId && 
             log.date === today && 
             log.scheduled_time === time &&
             log.status === "taken"
    );
  };

  // Helper to check if medication is due now or overdue
  const getMedicationStatus = (scheduledTime) => {
    const [hours, minutes] = scheduledTime.split(':').map(Number);
    const scheduledDate = new Date();
    scheduledDate.setHours(hours, minutes, 0, 0);
    
    const now = currentTime;
    const windowBefore = addMinutes(scheduledDate, -30); // 30 min before
    const windowAfter = addMinutes(scheduledDate, 30); // 30 min after
    
    if (isAfter(now, scheduledDate) && isBefore(now, windowAfter)) {
      return 'overdue'; // Past scheduled time but within 30 min window
    } else if (isBefore(now, scheduledDate) && isAfter(now, windowBefore)) {
      return 'due_soon'; // Within 30 min before scheduled time
    } else if (isAfter(now, windowAfter)) {
      return 'missed'; // More than 30 min late
    }
    return 'upcoming';
  };

  // Flatten medications by scheduled times
  const medicationSchedule = medications.flatMap(med => 
    (med.scheduled_times || []).map(time => ({
      ...med,
      scheduledTime: time,
      status: getMedicationStatus(time)
    }))
  ).sort((a, b) => {
    // Sort by time
    return a.scheduledTime.localeCompare(b.scheduledTime);
  });

  // Get medications that need attention (due soon or overdue)
  const alertMedications = medicationSchedule.filter(med => 
    !isMedicationTaken(med.id, med.scheduledTime) && 
    (med.status === 'due_soon' || med.status === 'overdue')
  );

  return (
    <Card className="shadow-lg border-2 border-pink-200">
      <CardHeader>
        <CardTitle className="flex items-center justify-between text-2xl">
          <div className="flex items-center gap-2">
            <Pill className="w-6 h-6 text-pink-500" />
            My Medications
          </div>
          {alertMedications.length > 0 && (
            <Badge className="bg-red-500 animate-pulse flex items-center gap-1">
              <Bell className="w-3 h-3" />
              {alertMedications.length} Due
            </Badge>
          )}
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        {/* Alert Section for Due/Overdue Medications */}
        {alertMedications.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            className="mb-4 p-4 bg-red-50 border-2 border-red-300 rounded-xl"
          >
            <div className="flex items-center gap-2 mb-3">
              <Bell className="w-5 h-5 text-red-600 animate-bounce" />
              <h3 className="font-bold text-red-700">Medication Reminder!</h3>
            </div>
            <div className="space-y-2">
              {alertMedications.map(med => (
                <div key={`alert-${med.id}-${med.scheduledTime}`} className="flex items-center justify-between bg-white p-3 rounded-lg">
                  <div>
                    <p className="font-semibold text-slate-800">{med.name}</p>
                    <p className="text-sm text-slate-600">{med.dosage} at {med.scheduledTime}</p>
                  </div>
                  <Button
                    onClick={() => handleMedicationCheck(med, med.scheduledTime)}
                    className="bg-emerald-500 hover:bg-emerald-600"
                    size="sm"
                  >
                    Mark Taken
                  </Button>
                </div>
              ))}
            </div>
          </motion.div>
        )}

        {medicationSchedule.length === 0 ? (
          <div className="text-center py-8 text-slate-500">
            <Pill className="w-12 h-12 mx-auto mb-3 text-slate-300" />
            <p>No medications scheduled yet</p>
          </div>
        ) : (
          medicationSchedule.map((med, index) => {
            const taken = isMedicationTaken(med.id, med.scheduledTime);
            const isCelebrating = celebrating === med.id + med.scheduledTime;
            const isAlert = !taken && (med.status === 'due_soon' || med.status === 'overdue');
            
            return (
              <motion.div
                key={`${med.id}-${med.scheduledTime}-${index}`}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.1 }}
                className="relative"
              >
                <div className={`flex items-center gap-4 p-4 rounded-xl border-2 transition-all ${
                  taken 
                    ? 'bg-emerald-50 border-emerald-300' 
                    : isAlert
                    ? 'bg-amber-50 border-amber-400 shadow-lg'
                    : 'bg-white border-slate-200 hover:border-pink-300'
                }`}>
                  {isAlert && (
                    <Clock className="w-5 h-5 text-amber-600 animate-pulse" />
                  )}
                  
                  <Checkbox
                    id={`med-${med.id}-${med.scheduledTime}`}
                    checked={taken}
                    onCheckedChange={() => !taken && handleMedicationCheck(med, med.scheduledTime)}
                    disabled={taken}
                    className="h-6 w-6"
                  />
                  
                  <div className="flex-1">
                    <label 
                      htmlFor={`med-${med.id}-${med.scheduledTime}`}
                      className={`block font-semibold text-lg cursor-pointer ${
                        taken ? 'text-emerald-700 line-through' : 'text-slate-800'
                      }`}
                    >
                      {med.name}
                    </label>
                    <div className="flex items-center gap-2 mt-1">
                      <span className="text-sm text-slate-600">{med.dosage}</span>
                      <Badge variant="outline" className="text-xs flex items-center gap-1">
                        <Clock className="w-3 h-3" />
                        {med.scheduledTime}
                      </Badge>
                      {isAlert && (
                        <Badge className="bg-amber-500 text-xs">
                          {med.status === 'overdue' ? 'Overdue!' : 'Due Soon'}
                        </Badge>
                      )}
                    </div>
                  </div>

                  {taken && (
                    <Badge className="bg-emerald-500">
                      ✓ Taken
                    </Badge>
                  )}
                </div>

                <AnimatePresence>
                  {isCelebrating && (
                    <motion.div
                      initial={{ opacity: 0, scale: 0.5 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.5 }}
                      className="absolute inset-0 flex items-center justify-center pointer-events-none"
                    >
                      <div className="bg-white/90 backdrop-blur-sm rounded-2xl p-6 shadow-2xl">
                        <motion.div
                          animate={{ 
                            rotate: [0, 10, -10, 10, 0],
                            scale: [1, 1.2, 1]
                          }}
                          transition={{ duration: 0.5, repeat: 2 }}
                        >
                          <Sparkles className="w-16 h-16 text-yellow-400" />
                        </motion.div>
                        <p className="text-2xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-pink-500 to-purple-500 mt-2">
                          Great Job! 🎉
                        </p>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </motion.div>
            );
          })
        )}
      </CardContent>
    </Card>
  );
}