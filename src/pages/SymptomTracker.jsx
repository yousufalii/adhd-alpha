import { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useNavigate, useSearchParams } from "react-router-dom";
import { ADHD_SYMPTOMS } from "@/components/symptoms/SymptomCategories";
import SymptomSlider from "@/components/symptoms/SymptomSlider";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { SelectResponsive } from "@/components/ui/select-responsive";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { Slider } from "@/components/ui/slider";
import { Badge } from "@/components/ui/badge";
import { format, parseISO } from "date-fns";
import { PullToRefresh } from "@/components/utils/PullToRefresh";
import {
  Activity,
  Save,
  Clock,
  User,
  Calendar,
  TrendingUp,
  ChevronDown,
  ChevronUp,
  Loader2,
  ArrowLeft,
  Edit2,
  X
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { cn } from "@/lib/utils";

export default function SymptomTracker() {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [activeCategory, setActiveCategory] = useState("inattention");
  const [expandedLog, setExpandedLog] = useState(null);
  const [editingLog, setEditingLog] = useState(null);

  const [formData, setFormData] = useState({
    reporter_role: "parent",
    date: format(new Date(), 'yyyy-MM-dd'),
    time_of_day: "morning",
    symptoms: {},
    notes: "",
    overall_rating: 5,
    notifyParent: false
  });


  const { data: symptomLogs = [], isLoading } = useQuery({
    queryKey: ['symptomLogs'],
    queryFn: () => base44.entities.SymptomLog.list('-created_date', 50)
  });

  // Auto-expand and scroll to log if logId in URL
  useEffect(() => {
    const logId = searchParams.get('logId');
    if (logId && symptomLogs.length > 0) {
      setExpandedLog(logId);
      // Wait for render, then scroll
      setTimeout(() => {
        const element = document.getElementById(`log-${logId}`);
        if (element) {
          element.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
      }, 100);
    }
  }, [searchParams, symptomLogs]);

  const { data: patients = [] } = useQuery({
    queryKey: ['patients'],
    queryFn: async () => {
      const patientList = await base44.entities.Patient.list();
      
      // Initialize managedPatientIds if user has patients
      if (patientList.length > 0) {
        const user = await base44.auth.me();
        const managedIds = user.data?.managedPatientIds || [];
        const patientIds = patientList.map(p => p.id);
        const missingIds = patientIds.filter(id => !managedIds.includes(id));
        
        if (missingIds.length > 0) {
          await base44.auth.updateMe({
            managedPatientIds: [...managedIds, ...missingIds]
          });
        }
        
        // Auto-select first patient if none selected
        if (!formData.patient_id && patientList.length > 0) {
          setFormData(prev => ({ ...prev, patient_id: patientList[0].id }));
        }
      }
      
      return patientList;
    }
  });

  const createLogMutation = useMutation({
    mutationFn: async (data) => {
      const log = await base44.entities.SymptomLog.create(data.logData);
      
      // If teacher is reporting and chose to notify parent
      if (data.notifyParent && data.logData.reporter_role === 'teacher') {
        const patient = patients.find(p => p.id === data.logData.patient_id);
        if (patient && patient.parent_email) {
          await base44.entities.Notification.create({
            parent_email: patient.parent_email,
            patient_id: patient.id,
            patient_name: patient.name,
            type: 'general',
            title: 'New Symptom Report from Teacher',
            message: `Your child's teacher logged symptoms for ${patient.name}. Overall rating: ${data.logData.overall_rating}/10${data.logData.notes ? '. Notes: ' + data.logData.notes : ''}`,
            is_read: false
          });
        }
      }
      
      return log;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['symptomLogs'] });
      setFormData({
        reporter_role: "parent",
        date: format(new Date(), 'yyyy-MM-dd'),
        time_of_day: "morning",
        symptoms: {},
        notes: "",
        overall_rating: 5,
        notifyParent: false
      });
      setEditingLog(null);
    }
  });

  const updateLogMutation = useMutation({
    mutationFn: ({ id, data }) => base44.entities.SymptomLog.update(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['symptomLogs'] });
      setFormData({
        reporter_role: "parent",
        date: format(new Date(), 'yyyy-MM-dd'),
        time_of_day: "morning",
        symptoms: {},
        notes: "",
        overall_rating: 5,
        notifyParent: false
      });
      setEditingLog(null);
    }
  });

  const handleSymptomChange = (symptom, category, value) => {
    setFormData((prev) => ({
      ...prev,
      symptoms: {
        ...prev.symptoms,
        [`${category}_${symptom}`]: { name: symptom, severity: value, category }
      }
    }));
  };

  const handleSubmit = async () => {
    // Ensure patient is selected
    if (!formData.patient_id && patients.length > 0) {
      alert('Please select a patient');
      return;
    }

    const symptomsArray = Object.values(formData.symptoms);
    
    // Get day of week from date
    const selectedDate = new Date(formData.date);
    const dayOfWeek = selectedDate.toLocaleDateString('en-US', { weekday: 'long' });
    
    const logData = {
      patient_id: formData.patient_id,
      reporter_role: formData.reporter_role,
      date: formData.date,
      day_of_week: dayOfWeek,
      time_of_day: formData.time_of_day,
      symptoms: symptomsArray,
      notes: formData.notes,
      overall_rating: formData.overall_rating
    };

    if (editingLog) {
      await updateLogMutation.mutateAsync({ id: editingLog.id, data: logData });
    } else {
      await createLogMutation.mutateAsync({ 
        logData, 
        notifyParent: formData.notifyParent 
      });
    }
  };

  const handleEditLog = (log) => {
    // Convert symptoms array back to object format
    const symptomsObj = {};
    log.symptoms?.forEach(symptom => {
      symptomsObj[`${symptom.category}_${symptom.name}`] = symptom;
    });

    setFormData({
      patient_id: log.patient_id,
      reporter_role: log.reporter_role,
      date: log.date,
      time_of_day: log.time_of_day,
      symptoms: symptomsObj,
      notes: log.notes || "",
      overall_rating: log.overall_rating || 5,
      notifyParent: false
    });
    setEditingLog(log);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const categoryColors = {
    inattention: "violet",
    hyperactivity: "orange",
    oppositional: "rose",
    anxiety: "blue"
  };

  return (
    <PullToRefresh>
    <div className="space-y-8">
      {/* Header */}
      <div>
        <div className="flex items-center gap-3">
          <Button 
            variant="ghost" 
            size="icon"
            onClick={() => navigate(-1)}
            className="text-slate-600 hover:text-slate-800"
          >
            <ArrowLeft className="w-5 h-5" />
          </Button>
          <div>
            <h1 className="text-3xl font-bold text-slate-800">Symptom Tracker</h1>
            <p className="text-slate-500 mt-1">Log and monitor ADHD symptoms over time</p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Log Form */}
        <div className="lg:col-span-2 space-y-6">
          <Card className="shadow-sm border-slate-100">
            <CardHeader>
              <CardTitle className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Activity className="w-5 h-5 text-violet-600" />
                  {editingLog ? "Edit Symptom Log" : "Log Symptoms"}
                </div>
                {editingLog && (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                      setEditingLog(null);
                      setFormData({
                        reporter_role: "parent",
                        date: format(new Date(), 'yyyy-MM-dd'),
                        time_of_day: "morning",
                        symptoms: {},
                        notes: "",
                        overall_rating: 5
                      });
                    }}
                  >
                    <X className="w-4 h-4 mr-1" />
                    Cancel Edit
                  </Button>
                )}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              {/* Reporter Info */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="space-y-2">
                  <label className="text-sm font-medium text-slate-700">Reporter Role</label>
                  <SelectResponsive
                    value={formData.reporter_role}
                    onValueChange={(v) => setFormData({ ...formData, reporter_role: v })}
                    placeholder="Select role"
                    label="Reporter Role"
                  >
                    <SelectItem value="child">Child (Self)</SelectItem>
                    <SelectItem value="parent">Parent</SelectItem>
                    <SelectItem value="teacher">Teacher</SelectItem>
                    <SelectItem value="clinician">Clinician</SelectItem>
                  </SelectResponsive>
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-medium text-slate-700">Date</label>
                  <input
                    type="date"
                    value={formData.date}
                    onChange={(e) => setFormData({ ...formData, date: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:ring-2 focus:ring-violet-500 focus:border-transparent" />

                </div>

                <div className="space-y-2">
                  <label className="text-sm font-medium text-slate-700">Time of Day</label>
                  <SelectResponsive
                    value={formData.time_of_day}
                    onValueChange={(v) => setFormData({ ...formData, time_of_day: v })}
                    placeholder="Select time"
                    label="Time of Day"
                  >
                    <SelectItem value="morning">Morning</SelectItem>
                    <SelectItem value="afternoon">Afternoon</SelectItem>
                    <SelectItem value="evening">Evening</SelectItem>
                    <SelectItem value="night">Night</SelectItem>
                  </SelectResponsive>
                </div>
              </div>

              {/* Patient Select */}
              {patients.length > 0 && (
                <div className="space-y-2">
                  <label className="text-sm font-medium text-slate-700">Patient *</label>
                  <SelectResponsive
                    value={formData.patient_id}
                    onValueChange={(v) => setFormData({ ...formData, patient_id: v })}
                    placeholder="Select patient"
                    label="Patient"
                  >
                    {patients.map((p) => (
                      <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>
                    ))}
                  </SelectResponsive>
                </div>
              )}

              {/* Category Tabs */}
              <Tabs value={activeCategory} onValueChange={setActiveCategory}>
                <TabsList className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-2 bg-slate-100 p-2">
                    {Object.entries(ADHD_SYMPTOMS).map(([key, { label, color }]) =>
                  <TabsTrigger
                    key={key}
                    value={key} className="text-slate-700 px-3 py-1 text-xs font-medium rounded-md inline-flex items-center justify-center whitespace-nowrap ring-offset-background transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 data-[state=active]:shadow-sm data-[state=active]:bg-violet-50 data-[state=active]:text-violet-700 md:text-sm">


                        {label.includes('(') ? label.split('(')[0].trim() : label.split('/')[0]}
                      </TabsTrigger>
                  )}
                </TabsList>

                {Object.entries(ADHD_SYMPTOMS).map(([key, { label, symptoms }]) =>
                <TabsContent key={key} value={key} className="mt-16 space-y-3">
                    <div className="bg-slate-50 rounded-lg p-4 mb-4">
                      <h3 className="font-medium text-slate-800 mb-1">{label}</h3>
                      <p className="text-sm text-slate-500">
                        {key === 'depression' ?
                      "Rate how often you've been bothered by the following over the past 2 weeks: Never (0) to Nearly Every Day (3)" :
                      "Rate each symptom based on frequency: Never (0) to Very Often (3)"
                      }
                      </p>
                    </div>
                    {symptoms.map((symptom, idx) =>
                  <SymptomSlider
                    key={idx}
                    symptom={symptom}
                    category={label}
                    value={formData.symptoms[`${key}_${symptom}`]?.severity || 0}
                    onChange={(value) => handleSymptomChange(symptom, key, value)}
                    isDepression={key === 'depression'} />

                  )}
                  </TabsContent>
                )}
              </Tabs>

              {/* Overall Rating */}
              <div className="space-y-4 pt-4 border-t border-slate-100">
                <div className="flex items-center justify-between">
                  <label className="text-sm font-medium text-slate-700">Overall Day Rating</label>
                  <span className="text-2xl font-bold text-violet-600">{formData.overall_rating}/10</span>
                </div>
                <Slider
                  value={[formData.overall_rating]}
                  onValueChange={(v) => setFormData({ ...formData, overall_rating: v[0] })}
                  max={10}
                  step={1}
                  className="w-full" />

                <div className="flex justify-between text-xs text-slate-400">
                  <span>Poor</span>
                  <span>Excellent</span>
                </div>
              </div>

              {/* Notes */}
              <div className="space-y-2">
                <label className="text-sm font-medium text-slate-700">Additional Notes</label>
                <Textarea
                  placeholder="Any observations, triggers, or context..."
                  value={formData.notes}
                  onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                  className="min-h-[100px]" />

              </div>

              {/* Teacher notification option */}
              {formData.reporter_role === 'teacher' && !editingLog && (
                <div className="flex items-center space-x-2 p-3 bg-blue-50 rounded-lg border border-blue-100">
                  <Checkbox
                    id="notifyParent"
                    checked={formData.notifyParent}
                    onCheckedChange={(checked) => setFormData({ ...formData, notifyParent: checked })}
                  />
                  <label
                    htmlFor="notifyParent"
                    className="text-sm font-medium text-slate-700 cursor-pointer"
                  >
                    Send notification to parent about this symptom log
                  </label>
                </div>
              )}

              {/* Submit Button */}
              <Button 
                onClick={handleSubmit}
                disabled={createLogMutation.isPending || updateLogMutation.isPending || !formData.patient_id}
                className="w-full bg-violet-600 hover:bg-violet-700"
              >
                {(createLogMutation.isPending || updateLogMutation.isPending) ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    Saving...
                  </>
                ) : editingLog ? (
                  <>
                    <Save className="w-4 h-4 mr-2" />
                    Update Log
                  </>
                ) : (
                  <>
                    <Save className="w-4 h-4 mr-2" />
                    Save Log
                  </>
                )}
              </Button>
            </CardContent>
          </Card>
        </div>

        {/* History */}
        <div className="space-y-4">
          <Card className="shadow-sm border-slate-100">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-lg">
                <Clock className="w-5 h-5 text-slate-400" />
                Recent Logs
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 max-h-[600px] overflow-y-auto">
{isLoading ? (
                <div className="flex justify-center py-8">
                  <Loader2 className="w-6 h-6 animate-spin text-violet-500" />
                </div>
              ) : symptomLogs.length === 0 ? (
                <div className="text-center py-8 text-slate-500">
                  <Activity className="w-12 h-12 mx-auto mb-3 text-slate-300" />
                  <p>No logs yet</p>
                </div>
              ) : (
                <AnimatePresence>
                  {Object.entries(
                    symptomLogs.reduce((acc, log) => {
                      const dateKey = log.date || '';
                      const patientKey = `${dateKey}_${log.patient_id}`;
                      if (!acc[patientKey]) {
                        acc[patientKey] = {
                          date: dateKey,
                          patient_id: log.patient_id,
                          logs: []
                        };
                      }
                      acc[patientKey].logs.push(log);
                      return acc;
                    }, {})
                  ).map(([key, { date, patient_id, logs }]) => {
                    const patient = patients.find(p => p.id === patient_id);
                    const hasMultiple = logs.length > 1;
                    const avgRating = logs.reduce((sum, l) => sum + (l.overall_rating || 0), 0) / logs.length;
                    const isExpanded = expandedLog === key;
                    
                    return (
                      <motion.div
                        key={key}
                        id={`log-${key}`}
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0 }}
                        className={cn(
                          "bg-slate-50 rounded-xl p-4 transition-colors cursor-pointer hover:bg-slate-100",
                          isExpanded && "ring-2 ring-blue-300"
                        )}
                        onClick={() => setExpandedLog(isExpanded ? null : key)}
                      >
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-3 flex-1">
                            <div className={cn(
                              "w-8 h-8 rounded-full flex items-center justify-center",
                              avgRating >= 7 ? "bg-emerald-100 text-emerald-600" :
                              avgRating >= 4 ? "bg-amber-100 text-amber-600" :
                              "bg-rose-100 text-rose-600"
                            )}>
                              <User className="w-4 h-4" />
                            </div>
                            <div>
                              <p className="font-medium text-slate-800 text-sm">
                                {patient?.name || 'Unknown'}
                              </p>
                              <p className="text-xs text-slate-500">
                                {date && format(parseISO(date), 'MMM d, yyyy')}
                                {hasMultiple && ` • ${logs.length} entries`}
                              </p>
                            </div>
                          </div>
                          <div className="flex items-center gap-2">
                            <Badge variant="outline" className="text-xs">
                              {avgRating.toFixed(1)}/10
                            </Badge>
                            {isExpanded ? (
                              <ChevronUp className="w-4 h-4 text-slate-400" />
                            ) : (
                              <ChevronDown className="w-4 h-4 text-slate-400" />
                            )}
                          </div>
                        </div>

                        <AnimatePresence>
                          {isExpanded && (
                            <motion.div
                              initial={{ height: 0, opacity: 0 }}
                              animate={{ height: "auto", opacity: 1 }}
                              exit={{ height: 0, opacity: 0 }}
                              className="mt-3 pt-3 border-t border-slate-200 space-y-3"
                            >
                              {logs.map((log) => (
                                <div 
                                  key={log.id}
                                  className={cn(
                                    "bg-white rounded-lg p-3 border border-slate-200",
                                    editingLog?.id === log.id && "ring-2 ring-violet-500 bg-violet-50"
                                  )}
                                  onClick={(e) => e.stopPropagation()}
                                >
                                  <div className="flex items-center justify-between mb-2">
                                    <div className="flex items-center gap-2">
                                      <p className="text-sm font-medium text-slate-800 capitalize">
                                        {log.time_of_day} • {log.reporter_role}
                                      </p>
                                      <Badge variant="outline" className="text-xs">
                                        {log.overall_rating}/10
                                      </Badge>
                                    </div>
                                    <Button
                                      variant="ghost"
                                      size="icon"
                                      className="h-7 w-7 text-violet-600 hover:bg-violet-100"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        handleEditLog(log);
                                      }}
                                    >
                                      <Edit2 className="w-3 h-3" />
                                    </Button>
                                  </div>
                                  
                                  {log.symptoms?.length > 0 && (
                                    <div className="space-y-1 mb-2">
                                      <p className="text-xs font-medium text-slate-600">Top Symptoms:</p>
                                      {log.symptoms
                                        .filter((s) => s.severity >= 2)
                                        .slice(0, 3)
                                        .map((s, idx) => (
                                          <p key={idx} className="text-xs text-slate-500 truncate">
                                            • {s.name}
                                          </p>
                                        ))
                                      }
                                    </div>
                                  )}
                                  
                                  {log.notes && (
                                    <p className="text-xs text-slate-500 italic line-clamp-2">
                                      "{log.notes}"
                                    </p>
                                  )}
                                </div>
                              ))}
                            </motion.div>
                          )}
                        </AnimatePresence>
                      </motion.div>
                    );
                  })}
                </AnimatePresence>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
    </PullToRefresh>);

}