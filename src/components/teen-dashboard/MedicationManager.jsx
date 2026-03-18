import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { base44 } from "@/api/base44Client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Pill, Check, X, Clock } from "lucide-react";
import { format } from "date-fns";

export default function MedicationManager({ patientId, theme }) {
  const queryClient = useQueryClient();
  const today = format(new Date(), 'yyyy-MM-dd');
  const currentHour = new Date().getHours();
  const currentMinute = new Date().getMinutes();
  const currentTime = `${currentHour.toString().padStart(2, '0')}:${currentMinute.toString().padStart(2, '0')}`;

  const { data: medications = [] } = useQuery({
    queryKey: ['medications', patientId],
    queryFn: async () => {
      const meds = await base44.entities.Medication.filter({ patient_id: patientId, is_active: true });
      return meds;
    },
    enabled: !!patientId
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

  const { data: todayLogs = [] } = useQuery({
    queryKey: ['medicationLogs', patientId, today],
    queryFn: () => base44.entities.MedicationLog.filter({ patient_id: patientId, date: today }),
    enabled: !!patientId
  });

  const logMedicationMutation = useMutation({
    mutationFn: async (data) => {
      const log = await base44.entities.MedicationLog.create(data);
      
      // Notify parent
      if (patient && patient.parent_email && data.status === 'taken') {
        try {
          const medication = medications.find(m => m.id === data.medication_id);
          await base44.entities.Notification.create({
            parent_email: patient.parent_email,
            patient_id: patient.id,
            patient_name: patient.name,
            type: 'general',
            title: 'Medication Taken',
            message: `${patient.name} took their medication: ${medication?.name || data.medication_name} (${medication?.dosage || ''}) at ${data.scheduled_time || currentTime}`,
            is_read: false
          });
        } catch (error) {
          console.error('Failed to notify parent:', error);
        }
      }
      
      return log;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['medicationLogs'] })
  });

  const handleLog = (medication, status, scheduledTime) => {
    logMedicationMutation.mutate({
      medication_id: medication.id,
      patient_id: patientId,
      medication_name: medication.name,
      scheduled_time: scheduledTime || currentTime,
      status,
      date: today,
      logged_by: "child"
    });
  };

  const getDoseStatus = (medication, scheduledTime) => {
    if (!scheduledTime) return "anytime";
    
    const logged = todayLogs.find(log => 
      log.medication_id === medication.id && 
      log.scheduled_time === scheduledTime
    );
    if (logged) return logged.status;

    const [schedHour, schedMin] = scheduledTime.split(':').map(Number);
    const scheduleMinutes = schedHour * 60 + schedMin;
    const currentMinutes = currentHour * 60 + currentMinute;

    if (currentMinutes < scheduleMinutes - 30) return "upcoming";
    if (currentMinutes > scheduleMinutes + 60) return "overdue";
    return "due";
  };

  return (
    <Card className={theme === 'dark' ? 'bg-slate-800 border-slate-700' : ''}>
      <CardHeader>
        <CardTitle className={`flex items-center gap-2 ${theme === 'dark' ? 'text-white' : ''}`}>
          <Pill className="w-5 h-5 text-blue-500" />
          Medications
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        {medications.length === 0 ? (
          <div className={`text-center py-6 ${theme === 'dark' ? 'text-slate-400' : 'text-slate-500'}`}>
            <Pill className="w-10 h-10 mx-auto mb-2 opacity-50" />
            <p className="text-sm">No medications scheduled</p>
          </div>
        ) : (
          medications.map(med => {
            // Handle medications with multiple doses per day
            const scheduledTimes = med.scheduled_times || [];
            const hasDoses = scheduledTimes.length > 0;

            return (
              <div 
                key={med.id}
                className={`p-3 rounded-lg border ${
                  theme === 'dark' ? 'border-slate-700 bg-slate-900/50' : 'border-slate-200 bg-white'
                }`}
              >
                <div className="mb-3">
                  <h4 className={`font-medium ${theme === 'dark' ? 'text-white' : 'text-slate-900'}`}>
                    {med.name}
                  </h4>
                  <p className={`text-sm ${theme === 'dark' ? 'text-slate-400' : 'text-slate-600'}`}>
                    {med.dosage} • {med.frequency.replace('_', ' ')}
                  </p>
                </div>

                {hasDoses ? (
                  <div className="space-y-2">
                    {scheduledTimes.map((time, idx) => {
                      const status = getDoseStatus(med, time);
                      const logged = todayLogs.find(log => 
                        log.medication_id === med.id && 
                        log.scheduled_time === time
                      );

                      return (
                        <div 
                          key={`${med.id}-${time}`}
                          className={`p-2 rounded border ${
                            theme === 'dark' ? 'border-slate-700' : 'border-slate-200'
                          } ${status === 'overdue' ? 'border-l-4 border-l-red-500' : ''} ${status === 'due' ? 'border-l-4 border-l-amber-500' : ''}`}
                        >
                          <div className="flex items-center justify-between mb-2">
                            <p className={`text-sm flex items-center gap-1 ${theme === 'dark' ? 'text-slate-300' : 'text-slate-700'}`}>
                              <Clock className="w-3 h-3" />
                              {time}
                            </p>
                            {logged ? (
                              <Badge className={
                                logged.status === 'taken' ? 'bg-emerald-100 text-emerald-700' :
                                logged.status === 'skipped' ? 'bg-amber-100 text-amber-700' :
                                'bg-rose-100 text-rose-700'
                              }>
                                {logged.status === 'taken' ? '✓ Taken' : logged.status === 'skipped' ? 'Skipped' : 'Missed'}
                              </Badge>
                            ) : (
                              <Badge variant="outline" className={
                                status === 'due' ? 'border-amber-500 text-amber-700' :
                                status === 'overdue' ? 'border-rose-500 text-rose-700' :
                                'text-slate-500'
                              }>
                                {status === 'due' ? 'Due Now' : status === 'overdue' ? 'Overdue' : status === 'upcoming' ? 'Upcoming' : 'As Needed'}
                              </Badge>
                            )}
                          </div>

                          {!logged && status !== 'upcoming' && (
                            <div className="flex gap-2">
                              <Button 
                                size="sm" 
                                className="flex-1 gap-1 h-8 text-xs"
                                onClick={() => handleLog(med, 'taken', time)}
                              >
                                <Check className="w-3 h-3" />
                                Taken
                              </Button>
                              <Button 
                                size="sm" 
                                variant="outline"
                                className="h-8 text-xs"
                                onClick={() => handleLog(med, 'skipped', time)}
                              >
                                <X className="w-3 h-3" />
                                Skip
                              </Button>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  // As-needed medication
                  <div className="flex gap-2">
                    <Button 
                      size="sm" 
                      className="flex-1 gap-1"
                      onClick={() => handleLog(med, 'taken', null)}
                    >
                      <Check className="w-4 h-4" />
                      Taken
                    </Button>
                  </div>
                )}
              </div>
            );
          })
        )}
      </CardContent>
    </Card>
  );
}