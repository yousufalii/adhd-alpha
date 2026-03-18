import { useState, useEffect, useRef } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useSearchParams, useNavigate } from "react-router-dom";
import { SIDE_EFFECTS } from "@/components/symptoms/SymptomCategories";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { format, parseISO } from "date-fns";
import { 
  AlertTriangle, 
  Save, 
  Utensils,
  Moon,
  Smile,
  Loader2,
  Calendar,
  User,
  TrendingUp,
  TrendingDown,
  ArrowLeft,
  Eye,
  Edit2,
  X,
  Trash2
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { cn } from "@/lib/utils";

const SEVERITY_COLORS = [
  "bg-emerald-500",
  "bg-lime-500",
  "bg-amber-500",
  "bg-orange-500",
  "bg-rose-500"
];

const initialFormData = {
  date: format(new Date(), 'yyyy-MM-dd'),
  side_effects: {},
  appetite_level: "normal",
  sleep_quality: "good",
  mood: "neutral",
  notes: "",
  reporter_role: "parent",
  patient_id: ""
};

export default function SideEffects() {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [selectedSideEffect, setSelectedSideEffect] = useState(null);
  const [editingLog, setEditingLog] = useState(null);
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  const [showNavigationWarning, setShowNavigationWarning] = useState(false);
  const [pendingNavigation, setPendingNavigation] = useState(null);
  const hasAutoSelectedPatient = useRef(false);
  
  const [formData, setFormData] = useState(initialFormData);

  const { data: sideEffectLogs = [], isLoading } = useQuery({
    queryKey: ['sideEffectLogs'],
    queryFn: () => base44.entities.SideEffectLog.list('-created_date', 30)
  });

  // Auto-open log details if logId in URL
  useEffect(() => {
    const logId = searchParams.get('logId');
    if (logId && sideEffectLogs.length > 0) {
      const log = sideEffectLogs.find(l => l.id === logId);
      if (log) {
        setSelectedSideEffect(log);
        // Wait for render, then scroll
        setTimeout(() => {
          const element = document.querySelector('[role="dialog"]');
          if (element) {
            element.scrollIntoView({ behavior: 'smooth', block: 'center' });
          }
        }, 100);
      }
    }
  }, [searchParams, sideEffectLogs]);

  const { data: medications = [] } = useQuery({
    queryKey: ['medications'],
    queryFn: () => base44.entities.Medication.filter({ is_active: true })
  });

  const { data: patients = [] } = useQuery({
    queryKey: ['patients'],
    queryFn: () => base44.entities.Patient.list()
  });

  // Auto-select first patient on initial load only (once)
  useEffect(() => {
    if (!hasAutoSelectedPatient.current && !formData.patient_id && patients.length > 0 && !editingLog) {
      setFormData(prev => ({ ...prev, patient_id: patients[0].id }));
      hasAutoSelectedPatient.current = true;
    }
  }, [patients, formData.patient_id, editingLog]);

  const createLogMutation = useMutation({
    mutationFn: (data) => base44.entities.SideEffectLog.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['sideEffectLogs'] });
      setFormData(prev => ({
        ...initialFormData,
        patient_id: prev.patient_id,
        reporter_role: prev.reporter_role
      }));
      setEditingLog(null);
      setHasUnsavedChanges(false);
    }
  });

  const updateLogMutation = useMutation({
    mutationFn: ({ id, data }) => base44.entities.SideEffectLog.update(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['sideEffectLogs'] });
      setFormData(prev => ({
        ...initialFormData,
        patient_id: prev.patient_id,
        reporter_role: prev.reporter_role
      }));
      setEditingLog(null);
      setHasUnsavedChanges(false);
    }
  });

  const deleteLogMutation = useMutation({
    mutationFn: (id) => base44.entities.SideEffectLog.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['sideEffectLogs'] });
      if (editingLog) {
        setEditingLog(null);
        setFormData(prev => ({
          ...initialFormData,
          patient_id: prev.patient_id,
          reporter_role: prev.reporter_role
        }));
      }
    }
  });

  // Warn on browser close/refresh
  useEffect(() => {
    const handleBeforeUnload = (e) => {
      if (hasUnsavedChanges) {
        e.preventDefault();
        e.returnValue = '';
      }
    };

    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [hasUnsavedChanges]);

  // Handle navigation with unsaved changes check
  const handleNavigateBack = () => {
    if (hasUnsavedChanges) {
      setPendingNavigation('back');
      setShowNavigationWarning(true);
    } else {
      navigate(-1);
    }
  };

  const confirmNavigation = () => {
    setHasUnsavedChanges(false);
    setShowNavigationWarning(false);
    if (pendingNavigation === 'back') {
      navigate(-1);
    }
    setPendingNavigation(null);
  };

  const cancelNavigation = () => {
    setShowNavigationWarning(false);
    setPendingNavigation(null);
  };

  // Track unsaved changes
  useEffect(() => {
    const hasChanges = 
      Object.keys(formData.side_effects).length > 0 ||
      formData.notes !== "" ||
      formData.appetite_level !== "normal" ||
      formData.sleep_quality !== "good" ||
      formData.mood !== "neutral";
    
    setHasUnsavedChanges(hasChanges);
  }, [formData.side_effects, formData.appetite_level, formData.sleep_quality, formData.mood, formData.notes]);

  const handleSideEffectChange = (name, value) => {
    setFormData(prev => ({
      ...prev,
      side_effects: {
        ...prev.side_effects,
        [name]: { name, severity: value }
      }
    }));
  };

  const handleCancelEdit = () => {
    setEditingLog(null);
    setFormData({
      ...initialFormData,
      patient_id: formData.patient_id
    });
    setHasUnsavedChanges(false);
  };

  const handleSubmit = async () => {
    if (!formData.patient_id) {
      alert('Please select a child');
      return;
    }

    const sideEffectsArray = Object.values(formData.side_effects).filter(s => s.severity > 0);
    
    const logData = {
      patient_id: formData.patient_id,
      medication_id: formData.medication_id,
      medication_name: formData.medication_name,
      date: formData.date,
      side_effects: sideEffectsArray,
      appetite_level: formData.appetite_level,
      sleep_quality: formData.sleep_quality,
      mood: formData.mood,
      notes: formData.notes,
      reporter_role: formData.reporter_role
    };

    if (editingLog) {
      await updateLogMutation.mutateAsync({ id: editingLog.id, data: logData });
    } else {
      await createLogMutation.mutateAsync(logData);
    }
  };

  const handleEditLog = (log) => {
    setEditingLog(log);
    
    const sideEffectsObj = {};
    log.side_effects?.forEach(se => {
      sideEffectsObj[se.name] = se;
    });

    setFormData({
      patient_id: log.patient_id || "",
      medication_id: log.medication_id || "",
      medication_name: log.medication_name || "",
      date: log.date,
      side_effects: sideEffectsObj,
      appetite_level: log.appetite_level || "normal",
      sleep_quality: log.sleep_quality || "good",
      mood: log.mood || "neutral",
      notes: log.notes || "",
      reporter_role: log.reporter_role || "parent"
    });
    
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const getMostCommonSideEffects = () => {
    const counts = {};
    sideEffectLogs.forEach(log => {
      log.side_effects?.forEach(se => {
        counts[se.name] = (counts[se.name] || 0) + 1;
      });
    });
    return Object.entries(counts)
      .sort(([,a], [,b]) => b - a)
      .slice(0, 5);
  };

  const getAverageMetric = (metric) => {
    const values = { very_low: 1, low: 2, fair: 2, normal: 3, neutral: 3, poor: 1, good: 4, high: 4, excellent: 5 };
    const logs = sideEffectLogs.filter(l => l[metric]);
    if (logs.length === 0) return null;
    const avg = logs.reduce((sum, l) => sum + (values[l[metric]] || 3), 0) / logs.length;
    return avg.toFixed(1);
  };

  return (
    <div className="space-y-8">
      {/* Header */}
      <div>
        <div className="flex items-center gap-3">
          <Button 
            variant="ghost" 
            size="icon"
            onClick={handleNavigateBack}
            className="text-slate-600 hover:text-slate-800"
          >
            <ArrowLeft className="w-5 h-5" />
          </Button>
          <div>
            <h1 className="text-3xl font-bold text-slate-800">Side Effect Tracking</h1>
            <p className="text-slate-500 mt-1">Monitor medication side effects and wellbeing</p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Log Form */}
        <div className="lg:col-span-2">
          <Card className="shadow-sm border-slate-100">
            <CardHeader>
              <CardTitle className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <AlertTriangle className="w-5 h-5 text-amber-500" />
                  {editingLog ? "Edit Side Effect Log" : "Log Side Effects"}
                </div>
                {editingLog && (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={handleCancelEdit}
                  >
                    <X className="w-4 h-4 mr-1" />
                    Cancel Edit
                  </Button>
                )}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              {/* Basic Info */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-end">
                <div className="space-y-2">
                  <label className="text-sm font-medium text-slate-700">Date</label>
                  <input 
                    type="date"
                    value={formData.date}
                    onChange={(e) => setFormData({...formData, date: e.target.value})}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:ring-2 focus:ring-violet-500"
                  />
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-medium text-slate-700">Reporter</label>
                  <Select 
                    value={formData.reporter_role}
                    onValueChange={(v) => setFormData({...formData, reporter_role: v})}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="child">Child (Self)</SelectItem>
                      <SelectItem value="parent">Parent</SelectItem>
                      <SelectItem value="clinician">Clinician</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-medium text-slate-700">Child</label>
                  <Select 
                    value={formData.patient_id}
                    onValueChange={(v) => setFormData({...formData, patient_id: v})}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select child" />
                    </SelectTrigger>
                    <SelectContent>
                      {patients.length === 0 ? (
                        <SelectItem value={null} disabled>No children added yet</SelectItem>
                      ) : (
                        patients.map(p => (
                          <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>
                        ))
                      )}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-medium text-slate-700">Medication</label>
                  <Select 
                    value={formData.medication_id}
                    onValueChange={(v) => {
                      const med = medications.find(m => m.id === v);
                      setFormData({...formData, medication_id: v, medication_name: med?.name});
                    }}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select medication" />
                    </SelectTrigger>
                    <SelectContent>
                      {medications.filter(m => m.patient_id === formData.patient_id).length === 0 ? (
                        <SelectItem value={null} disabled>No medications for this child</SelectItem>
                      ) : (
                        medications.filter(m => m.patient_id === formData.patient_id).map(m => (
                          <SelectItem key={m.id} value={m.id}>{m.name} ({m.dosage})</SelectItem>
                        ))
                      )}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              {/* Side Effects Grid */}
              <div className="space-y-4">
                <h3 className="font-medium text-slate-800">Side Effects</h3>
                <p className="text-sm text-slate-500">Rate severity from 0 (none) to 4 (severe)</p>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {SIDE_EFFECTS.map((effect) => (
                    <div 
                      key={effect.name}
                      className="bg-slate-50 rounded-xl p-4"
                    >
                      <div className="flex items-center justify-between mb-3">
                        <span className="font-medium text-slate-700">{effect.name}</span>
                        <span className={cn(
                          "text-xs px-2 py-1 rounded-full text-white",
                          SEVERITY_COLORS[formData.side_effects[effect.name]?.severity || 0]
                        )}>
                          {formData.side_effects[effect.name]?.severity || 0}/4
                        </span>
                      </div>
                      <Slider
                        key={`${effect.name}-${editingLog?.id || 'new'}-${formData.side_effects[effect.name]?.severity || 0}`}
                        value={[formData.side_effects[effect.name]?.severity || 0]}
                        onValueChange={(v) => handleSideEffectChange(effect.name, v[0])}
                        max={4}
                        step={1}
                      />
                    </div>
                  ))}
                </div>
              </div>

              {/* Wellbeing Metrics */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-4 border-t border-slate-100">
                <div className="space-y-3">
                  <div className="flex items-center gap-2">
                    <Utensils className="w-4 h-4 text-orange-500" />
                    <label className="text-sm font-medium text-slate-700">Appetite</label>
                  </div>
                  <Select 
                    value={formData.appetite_level}
                    onValueChange={(v) => setFormData({...formData, appetite_level: v})}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="very_low">Very Low</SelectItem>
                      <SelectItem value="low">Low</SelectItem>
                      <SelectItem value="normal">Normal</SelectItem>
                      <SelectItem value="high">High</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-3">
                  <div className="flex items-center gap-2">
                    <Moon className="w-4 h-4 text-indigo-500" />
                    <label className="text-sm font-medium text-slate-700">Sleep Quality</label>
                  </div>
                  <Select 
                    value={formData.sleep_quality}
                    onValueChange={(v) => setFormData({...formData, sleep_quality: v})}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="poor">Poor</SelectItem>
                      <SelectItem value="fair">Fair</SelectItem>
                      <SelectItem value="good">Good</SelectItem>
                      <SelectItem value="excellent">Excellent</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-3">
                  <div className="flex items-center gap-2">
                    <Smile className="w-4 h-4 text-amber-500" />
                    <label className="text-sm font-medium text-slate-700">Mood</label>
                  </div>
                  <Select 
                    value={formData.mood}
                    onValueChange={(v) => setFormData({...formData, mood: v})}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="very_low">Very Low</SelectItem>
                      <SelectItem value="low">Low</SelectItem>
                      <SelectItem value="neutral">Neutral</SelectItem>
                      <SelectItem value="good">Good</SelectItem>
                      <SelectItem value="excellent">Excellent</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              {/* Notes */}
              <div className="space-y-2">
                <label className="text-sm font-medium text-slate-700">Additional Notes</label>
                <Textarea 
                  placeholder="Any other observations..."
                  value={formData.notes}
                  onChange={(e) => setFormData({...formData, notes: e.target.value})}
                />
              </div>

              {/* Save Button */}
              <div className="flex items-center justify-center gap-3">
                <Button
                  onClick={handleSubmit}
                  disabled={!formData.patient_id || createLogMutation.isPending || updateLogMutation.isPending}
                  className="bg-violet-600 hover:bg-violet-700"
                >
                  {(createLogMutation.isPending || updateLogMutation.isPending) ? (
                    <>
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                      Saving...
                    </>
                  ) : (
                    <>
                      <Save className="w-4 h-4 mr-2" />
                      {editingLog ? 'Update Log' : 'Save Log'}
                    </>
                  )}
                </Button>
                {hasUnsavedChanges && (
                  <span className="text-sm text-amber-600">Unsaved changes</span>
                )}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Sidebar */}
        <div className="space-y-4">
          {/* Common Side Effects */}
          <Card className="shadow-sm border-slate-100">
            <CardHeader>
              <CardTitle className="text-lg">Most Reported</CardTitle>
            </CardHeader>
            <CardContent>
              {getMostCommonSideEffects().length === 0 ? (
                <p className="text-sm text-slate-500 text-center py-4">No data yet</p>
              ) : (
                <div className="space-y-3">
                  {getMostCommonSideEffects().map(([name, count], idx) => (
                    <div key={name} className="flex items-center justify-between">
                      <span className="text-sm text-slate-700">{name}</span>
                      <Badge variant="outline">{count}x</Badge>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Averages */}
          <Card className="shadow-sm border-slate-100">
            <CardHeader>
              <CardTitle className="text-lg">Wellbeing Averages</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Utensils className="w-4 h-4 text-orange-500" />
                  <span className="text-sm text-slate-700">Appetite</span>
                </div>
                <span className="font-medium">{getAverageMetric('appetite_level') || '-'}/5</span>
              </div>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Moon className="w-4 h-4 text-indigo-500" />
                  <span className="text-sm text-slate-700">Sleep</span>
                </div>
                <span className="font-medium">{getAverageMetric('sleep_quality') || '-'}/5</span>
              </div>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Smile className="w-4 h-4 text-amber-500" />
                  <span className="text-sm text-slate-700">Mood</span>
                </div>
                <span className="font-medium">{getAverageMetric('mood') || '-'}/5</span>
              </div>
            </CardContent>
          </Card>

          {/* Recent Logs */}
          <Card className="shadow-sm border-slate-100">
            <CardHeader>
              <CardTitle className="text-lg">Recent Logs</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3 max-h-[300px] overflow-y-auto">
                {sideEffectLogs.slice(0, 10).map((log) => (
                  <div 
                    key={log.id}
                    className={cn(
                      "p-3 rounded-lg cursor-pointer transition-all",
                      editingLog?.id === log.id ? "bg-violet-100 ring-2 ring-violet-500" : "bg-slate-50 hover:bg-slate-100"
                    )}
                    onClick={() => handleEditLog(log)}
                  >
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-sm font-medium text-slate-800">
                        {log.date && format(parseISO(log.date), 'MMM d')}
                      </span>
                      <div className="flex items-center gap-2">
                        <Badge variant="outline" className="text-xs capitalize">
                          {log.reporter_role}
                        </Badge>
                        <Button
                          size="icon"
                          variant="ghost"
                          className="h-7 w-7 text-slate-600 hover:text-violet-600 hover:bg-violet-50"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleEditLog(log);
                          }}
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </Button>
                        <Button
                          size="icon"
                          variant="ghost"
                          className="h-7 w-7 text-slate-600 hover:text-rose-600 hover:bg-rose-50"
                          onClick={(e) => {
                            e.stopPropagation();
                            if (confirm('Delete this side effect log?')) {
                              deleteLogMutation.mutate(log.id);
                            }
                          }}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </Button>
                      </div>
                    </div>
                    {log.side_effects?.length > 0 && (
                      <div className="flex flex-wrap gap-1">
                        {log.side_effects.slice(0, 3).map((se, idx) => (
                          <span 
                            key={idx}
                            className={cn(
                              "text-xs px-2 py-0.5 rounded text-white",
                              SEVERITY_COLORS[se.severity || 0]
                            )}
                          >
                            {se.name}
                          </span>
                        ))}
                        {log.side_effects.length > 3 && (
                          <span className="text-xs text-slate-500">
                            +{log.side_effects.length - 3} more
                          </span>
                        )}
                      </div>
                    )}
                    {log.side_effects?.length === 0 && (
                      <span className="text-xs text-slate-500">No side effects reported</span>
                    )}
                  </div>
                ))}
                {sideEffectLogs.length === 0 && (
                  <p className="text-sm text-slate-500 text-center py-4">No logs yet</p>
                )}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Side Effect Details Dialog */}
      <Dialog open={!!selectedSideEffect} onOpenChange={() => setSelectedSideEffect(null)}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Side Effect Log Details</DialogTitle>
          </DialogHeader>
          {selectedSideEffect && (
            <div className="space-y-4 mt-4">
              <div className="bg-amber-50 rounded-lg p-4">
                <div className="flex items-center gap-2 mb-3">
                  <AlertTriangle className="w-5 h-5 text-amber-600" />
                  <h3 className="font-semibold text-amber-900">
                    {selectedSideEffect.date && format(parseISO(selectedSideEffect.date), 'MMMM d, yyyy')}
                  </h3>
                </div>
                <div className="space-y-3">
                  {selectedSideEffect.medication_name && (
                    <div>
                      <span className="text-sm text-amber-700">Medication:</span>{' '}
                      <span className="text-sm font-medium text-amber-900">{selectedSideEffect.medication_name}</span>
                    </div>
                  )}
                  {selectedSideEffect.reporter_role && (
                    <div>
                      <span className="text-sm text-amber-700">Reported by:</span>{' '}
                      <span className="text-sm font-medium text-amber-900 capitalize">{selectedSideEffect.reporter_role}</span>
                    </div>
                  )}
                </div>
              </div>

              {selectedSideEffect.side_effects?.length > 0 && (
                <div>
                  <h4 className="font-medium text-slate-800 mb-2">Side Effects</h4>
                  <div className="space-y-2">
                    {selectedSideEffect.side_effects.map((se, idx) => (
                      <div key={idx} className="flex items-center justify-between p-2 bg-slate-50 rounded-lg">
                        <span className="text-sm text-slate-700">{se.name}</span>
                        <Badge variant="outline" className={
                          se.severity === 3 ? "bg-rose-50 text-rose-700" :
                          se.severity === 2 ? "bg-amber-50 text-amber-700" :
                          "bg-blue-50 text-blue-700"
                        }>
                          Severity: {se.severity}/4
                        </Badge>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="grid grid-cols-2 gap-3">
                {selectedSideEffect.appetite_level && (
                  <div className="p-3 bg-slate-50 rounded-lg">
                    <p className="text-xs text-slate-500 mb-1">Appetite</p>
                    <p className="text-sm font-medium text-slate-800 capitalize">
                      {selectedSideEffect.appetite_level.replace(/_/g, ' ')}
                    </p>
                  </div>
                )}
                {selectedSideEffect.sleep_quality && (
                  <div className="p-3 bg-slate-50 rounded-lg">
                    <p className="text-xs text-slate-500 mb-1">Sleep Quality</p>
                    <p className="text-sm font-medium text-slate-800 capitalize">
                      {selectedSideEffect.sleep_quality}
                    </p>
                  </div>
                )}
                {selectedSideEffect.mood && (
                  <div className="p-3 bg-slate-50 rounded-lg">
                    <p className="text-xs text-slate-500 mb-1">Mood</p>
                    <p className="text-sm font-medium text-slate-800 capitalize">
                      {selectedSideEffect.mood.replace(/_/g, ' ')}
                    </p>
                  </div>
                )}
              </div>

              {selectedSideEffect.notes && (
                <div>
                  <h4 className="font-medium text-slate-800 mb-2">Notes</h4>
                  <div className="bg-slate-50 rounded-lg p-3 text-sm text-slate-700">
                    {selectedSideEffect.notes}
                  </div>
                </div>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Navigation Warning Dialog */}
      <AlertDialog open={showNavigationWarning} onOpenChange={setShowNavigationWarning}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Unsaved Changes</AlertDialogTitle>
            <AlertDialogDescription>
              You have unsaved changes. Are you sure you want to leave this page? Your changes will be lost.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel onClick={cancelNavigation}>
              Stay on Page
            </AlertDialogCancel>
            <AlertDialogAction onClick={confirmNavigation}>
              Leave Without Saving
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}