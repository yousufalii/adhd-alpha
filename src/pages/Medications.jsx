import { useState } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { SelectResponsive } from "@/components/ui/select-responsive";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import { format, parseISO, isToday, startOfWeek, endOfWeek, isWithinInterval } from "date-fns";
import { PullToRefresh } from "@/components/utils/PullToRefresh";
import { 
  Pill, 
  Plus, 
  Check, 
  X, 
  Clock,
  Calendar,
  AlertCircle,
  Loader2,
  Timer,
  History,
  ChevronsUpDown,
  Bell,
  BellOff,
  Trash2,
  ArrowLeft
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { cn } from "@/lib/utils";

const COMMON_ADHD_MEDICATIONS = [
  "Adderall",
  "Adderall XR",
  "Ritalin",
  "Ritalin LA",
  "Concerta",
  "Vyvanse",
  "Focalin",
  "Focalin XR",
  "Dexedrine",
  "Dextroamphetamine",
  "Methylphenidate",
  "Strattera",
  "Intuniv",
  "Kapvay",
  "Clonidine",
  "Guanfacine",
  "Daytrana",
  "Quillivant XR",
  "Quillichew ER",
  "Cotempla XR-ODT",
  "Jornay PM",
  "Mydayis",
  "Evekeo",
  "Zenzedi",
  "ProCentra",
  "Adhansia XR",
  "Azstarys"
].sort();

export default function Medications() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [showAddDialog, setShowAddDialog] = useState(false);
  const [selectedDate, setSelectedDate] = useState(format(new Date(), 'yyyy-MM-dd'));
  const [openMedCombobox, setOpenMedCombobox] = useState(false);
  const [activeTab, setActiveTab] = useState('today');
  const [selectedWeekIndex, setSelectedWeekIndex] = useState(0);
  
  const [formData, setFormData] = useState({
    name: "",
    dosage: "",
    frequency: "once_daily",
    scheduled_times: ["08:00"],
    prescriber: "",
    start_date: format(new Date(), 'yyyy-MM-dd'),
    notes: "",
    reminders_enabled: true,
    reminder_method: "email"
  });

  const { data: medications = [], isLoading } = useQuery({
    queryKey: ['medications'],
    queryFn: () => base44.entities.Medication.list('-created_date')
  });

  const { data: patients = [] } = useQuery({
    queryKey: ['patients'],
    queryFn: () => base44.entities.Patient.list()
  });

  const { data: medicationLogs = [] } = useQuery({
    queryKey: ['medicationLogs', selectedDate],
    queryFn: () => base44.entities.MedicationLog.filter({ date: selectedDate })
  });

  const { data: allMedicationLogs = [] } = useQuery({
    queryKey: ['allMedicationLogs'],
    queryFn: () => base44.entities.MedicationLog.list('-created_date', 50)
  });

  // Filter to only show medications for patients that still exist
  const patientIds = new Set(patients.map(p => p.id));
  const activeMedications = medications.filter(m => 
    m.is_active !== false && patientIds.has(m.patient_id)
  );

  const createMedicationMutation = useMutation({
    mutationFn: async (data) => {
      const medication = await base44.entities.Medication.create(data);
      
      // Send reminder notification if parent email exists
      const patient = patients.find(p => p.id === data.patient_id);
      if (patient?.parent_email && data.scheduled_times?.length > 0) {
        try {
          await base44.functions.invoke('sendMedicationReminder', {
            patientId: data.patient_id,
            medicationName: data.name,
            scheduledTime: data.scheduled_times[0],
            parentEmail: patient.parent_email
          });
        } catch (error) {
          console.error('Failed to send reminder:', error);
        }
      }
      
      return medication;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['medications'] });
      setShowAddDialog(false);
      setFormData({
        name: "",
        dosage: "",
        frequency: "once_daily",
        scheduled_times: ["08:00"],
        prescriber: "",
        start_date: format(new Date(), 'yyyy-MM-dd'),
        notes: "",
        reminders_enabled: true,
        reminder_method: "email"
      });
    }
  });

  const logMedicationMutation = useMutation({
    mutationFn: (data) => base44.entities.MedicationLog.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['medicationLogs'] });
      queryClient.invalidateQueries({ queryKey: ['allMedicationLogs'] });
    }
  });

  const updateLogMutation = useMutation({
    mutationFn: ({ logId, status }) => base44.entities.MedicationLog.update(logId, { status }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['medicationLogs'] });
      queryClient.invalidateQueries({ queryKey: ['allMedicationLogs'] });
    }
  });

  const deleteMedicationMutation = useMutation({
    mutationFn: (id) => base44.entities.Medication.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['medications'] });
    }
  });

  const handleLogMedication = (medication, status, specificDate = null) => {
    logMedicationMutation.mutate({
      medication_id: medication.id,
      patient_id: medication.patient_id,
      medication_name: medication.name,
      date: specificDate || selectedDate,
      status: status,
      taken_time: status === 'taken' ? new Date().toISOString() : null,
      logged_by: 'parent'
    });
  };

  const getMedicationStatus = (medicationId) => {
    const log = medicationLogs.find(l => l.medication_id === medicationId);
    return { status: log?.status, logId: log?.id };
  };

  const handleChangeStatus = (logId, newStatus) => {
    updateLogMutation.mutate({ logId, status: newStatus });
  };

  const getStatusBadge = (status) => {
    switch (status) {
      case 'taken':
        return <Badge className="bg-emerald-100 text-emerald-700"><Check className="w-3 h-3 mr-1" />Taken</Badge>;
      case 'missed':
        return <Badge className="bg-rose-100 text-rose-700"><X className="w-3 h-3 mr-1" />Missed</Badge>;
      case 'skipped':
        return <Badge className="bg-amber-100 text-amber-700"><AlertCircle className="w-3 h-3 mr-1" />Skipped</Badge>;
      default:
        return <Badge className="bg-slate-100 text-slate-700"><Clock className="w-3 h-3 mr-1" />Pending</Badge>;
    }
  };

  // Filter logs to only include those for active medications
  const activeMedicationIds = new Set(activeMedications.map(m => m.id));
  const todayLogs = medicationLogs.filter(log => 
    log.date === format(new Date(), 'yyyy-MM-dd') && activeMedicationIds.has(log.medication_id)
  );
  const adherenceRate = activeMedications.length > 0
    ? Math.round((todayLogs.filter(l => l.status === 'taken').length / activeMedications.length) * 100)
    : 0;

  return (
    <PullToRefresh>
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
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
              <h1 className="text-3xl font-bold text-slate-800">Medications</h1>
              <p className="text-slate-500 mt-1">Track medication adherence and schedules</p>
            </div>
          </div>
        </div>
        <Dialog open={showAddDialog} onOpenChange={setShowAddDialog}>
          <DialogTrigger asChild>
            <Button className="bg-violet-600 hover:bg-violet-700">
              <Plus className="w-4 h-4 mr-2" />
              Add Medication
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-md max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Add New Medication</DialogTitle>
            </DialogHeader>
            <div className="space-y-4 mt-4">
              <div className="space-y-2">
                <Label>Medication Name</Label>
                <Popover open={openMedCombobox} onOpenChange={setOpenMedCombobox}>
                  <PopoverTrigger asChild>
                    <Button
                      variant="outline"
                      role="combobox"
                      aria-expanded={openMedCombobox}
                      className="w-full justify-between"
                    >
                      {formData.name || "Select medication..."}
                      <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-full p-0">
                    <Command>
                      <CommandInput placeholder="Search medications..." />
                      <CommandList>
                        <CommandEmpty>No medication found.</CommandEmpty>
                        <CommandGroup>
                          {COMMON_ADHD_MEDICATIONS.map((med) => (
                            <CommandItem
                              key={med}
                              value={med}
                              onSelect={(currentValue) => {
                                setFormData({...formData, name: currentValue});
                                setOpenMedCombobox(false);
                              }}
                            >
                              <Check
                                className={cn(
                                  "mr-2 h-4 w-4",
                                  formData.name === med ? "opacity-100" : "opacity-0"
                                )}
                              />
                              {med}
                            </CommandItem>
                          ))}
                        </CommandGroup>
                      </CommandList>
                    </Command>
                  </PopoverContent>
                </Popover>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Dosage</Label>
                  <Input 
                    placeholder="e.g., 10mg"
                    value={formData.dosage}
                    onChange={(e) => setFormData({...formData, dosage: e.target.value})}
                  />
                </div>
                <div className="space-y-2">
                  <Label>Frequency</Label>
                  <SelectResponsive
                    value={formData.frequency}
                    onValueChange={(v) => setFormData({...formData, frequency: v})}
                    placeholder="Select frequency"
                    label="Frequency"
                  >
                    <SelectItem value="once_daily">Once Daily</SelectItem>
                    <SelectItem value="twice_daily">Twice Daily</SelectItem>
                    <SelectItem value="three_times_daily">Three Times Daily</SelectItem>
                    <SelectItem value="as_needed">As Needed</SelectItem>
                  </SelectResponsive>
                </div>
              </div>

              <div className="space-y-2">
                <Label>Scheduled Time</Label>
                <Input 
                  type="time"
                  value={formData.scheduled_times[0]}
                  onChange={(e) => setFormData({...formData, scheduled_times: [e.target.value]})}
                />
              </div>

              {patients.length > 0 && (
                <div className="space-y-2">
                  <Label>Patient</Label>
                  <SelectResponsive
                    value={formData.patient_id}
                    onValueChange={(v) => setFormData({...formData, patient_id: v})}
                    placeholder="Select patient"
                    label="Patient"
                  >
                    {patients.map(p => (
                      <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>
                    ))}
                  </SelectResponsive>
                </div>
              )}

              <div className="space-y-2">
                <Label>Prescriber</Label>
                <Input 
                  placeholder="Doctor's name"
                  value={formData.prescriber}
                  onChange={(e) => setFormData({...formData, prescriber: e.target.value})}
                />
              </div>

              <div className="space-y-2">
                <Label>Start Date</Label>
                <Input 
                  type="date"
                  value={formData.start_date}
                  onChange={(e) => setFormData({...formData, start_date: e.target.value})}
                />
              </div>

              <div className="space-y-3 pt-4 border-t border-slate-200">
                <div className="flex items-center justify-between">
                  <div>
                    <Label className="text-sm font-medium">Enable Reminders</Label>
                    <p className="text-xs text-slate-500">Get notified to take this medication</p>
                  </div>
                  <Switch 
                    checked={formData.reminders_enabled}
                    onCheckedChange={(checked) => setFormData({...formData, reminders_enabled: checked})}
                  />
                </div>

                {formData.reminders_enabled && (
                  <div className="space-y-2">
                    <Label>Reminder Method</Label>
                    <SelectResponsive
                      value={formData.reminder_method}
                      onValueChange={(v) => setFormData({...formData, reminder_method: v})}
                      placeholder="Select method"
                      label="Reminder Method"
                    >
                      <SelectItem value="email">Email</SelectItem>
                      <SelectItem value="push">Push Notification</SelectItem>
                      <SelectItem value="both">Both</SelectItem>
                    </SelectResponsive>
                  </div>
                )}
              </div>

              <Button 
                onClick={() => createMedicationMutation.mutate(formData)}
                disabled={createMedicationMutation.isPending || !formData.name || !formData.dosage}
                className="w-full bg-violet-600 hover:bg-violet-700"
              >
                {createMedicationMutation.isPending ? (
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                ) : (
                  <Plus className="w-4 h-4 mr-2" />
                )}
                Add Medication
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card className="shadow-sm border-slate-100">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-slate-500">Active Medications</p>
                <p className="text-3xl font-bold text-slate-800 mt-1">{activeMedications.length}</p>
              </div>
              <div className="w-12 h-12 rounded-xl bg-violet-50 flex items-center justify-center">
                <Pill className="w-6 h-6 text-violet-600" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="shadow-sm border-slate-100">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-slate-500">Today's Adherence</p>
                <p className="text-3xl font-bold text-slate-800 mt-1">{adherenceRate}%</p>
              </div>
              <div className={cn(
                "w-12 h-12 rounded-xl flex items-center justify-center",
                adherenceRate >= 80 ? "bg-emerald-50" : "bg-amber-50"
              )}>
                <Check className={cn(
                  "w-6 h-6",
                  adherenceRate >= 80 ? "text-emerald-600" : "text-amber-600"
                )} />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="shadow-sm border-slate-100">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-slate-500">Logged Today</p>
                <p className="text-3xl font-bold text-slate-800 mt-1">{todayLogs.length}/{activeMedications.length}</p>
              </div>
              <div className="w-12 h-12 rounded-xl bg-blue-50 flex items-center justify-center">
                <History className="w-6 h-6 text-blue-600" />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Main Content */}
      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList className="bg-slate-100">
          <TabsTrigger value="today">Today's Schedule</TabsTrigger>
          <TabsTrigger value="all">All Medications</TabsTrigger>
          <TabsTrigger value="history">History</TabsTrigger>
        </TabsList>

        <TabsContent value="today" className="mt-6">
          <div className="mb-4 flex items-center gap-3">
            <Label>View Date:</Label>
            <Input 
              type="date"
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              className="w-auto"
            />
          </div>
          <div className="space-y-4">
            {activeMedications.length === 0 ? (
              <Card className="shadow-sm border-slate-100">
                <CardContent className="p-12 text-center">
                  <Pill className="w-16 h-16 mx-auto mb-4 text-slate-300" />
                  <p className="text-lg text-slate-600">No medications added yet</p>
                  <p className="text-sm text-slate-500 mt-1">Click "Add Medication" to get started</p>
                </CardContent>
              </Card>
            ) : (
              activeMedications.map((medication) => {
                const { status, logId } = getMedicationStatus(medication.id);
                return (
                  <motion.div
                    key={medication.id}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                  >
                    <Card className="shadow-sm border-slate-100 overflow-hidden">
                      <CardContent className="p-0">
                        <div className="flex flex-col md:flex-row md:items-center justify-between p-6 gap-4">
                          <div className="flex items-center gap-4">
                            <div className={cn(
                              "w-14 h-14 rounded-xl flex items-center justify-center",
                              status === 'taken' ? "bg-emerald-100" :
                              status === 'missed' ? "bg-rose-100" :
                              "bg-violet-100"
                            )}>
                              <Pill className={cn(
                                "w-7 h-7",
                                status === 'taken' ? "text-emerald-600" :
                                status === 'missed' ? "text-rose-600" :
                                "text-violet-600"
                              )} />
                            </div>
                            <div>
                              <div className="flex items-center gap-2">
                                <h3 className="font-semibold text-slate-800 text-lg">
                                  {patients.find(p => p.id === medication.patient_id)?.name && (
                                    <span className="text-violet-600">{patients.find(p => p.id === medication.patient_id)?.name} - </span>
                                  )}
                                  {medication.name}
                                </h3>
                                {medication.reminders_enabled && (
                                  <Badge variant="outline" className="bg-blue-50 text-blue-700 border-blue-200">
                                    <Bell className="w-3 h-3 mr-1" />
                                    Reminders
                                  </Badge>
                                )}
                                <Button
                                  size="sm"
                                  variant="ghost"
                                  className="h-6 w-6 p-0 text-rose-500 hover:text-rose-700 hover:bg-rose-50"
                                  onClick={() => {
                                    if (confirm(`Delete ${medication.name}?`)) {
                                      deleteMedicationMutation.mutate(medication.id);
                                    }
                                  }}
                                >
                                  <Trash2 className="w-4 h-4" />
                                </Button>
                              </div>
                              <p className="text-slate-500">{medication.dosage}</p>
                              <div className="flex items-center gap-3 mt-1">
                                <span className="text-sm text-slate-400 flex items-center gap-1">
                                  <Timer className="w-3 h-3" />
                                  {medication.scheduled_times?.[0] || 'Not scheduled'}
                                </span>
                                {medication.prescriber && (
                                  <span className="text-sm text-slate-400">
                                    Dr. {medication.prescriber}
                                  </span>
                                )}
                              </div>
                            </div>
                          </div>

                          <div className="flex items-center gap-3">
                            {getStatusBadge(status)}
                            
                            {!status ? (
                              <div className="flex gap-2">
                                <Button 
                                  size="sm"
                                  className="bg-emerald-600 hover:bg-emerald-700"
                                  onClick={() => handleLogMedication(medication, 'taken')}
                                >
                                  <Check className="w-4 h-4 mr-1" />
                                  Taken
                                </Button>
                                <Button 
                                  size="sm"
                                  variant="outline"
                                  className="text-amber-600 border-amber-200 hover:bg-amber-50"
                                  onClick={() => handleLogMedication(medication, 'skipped')}
                                >
                                  Skip
                                </Button>
                                <Button 
                                  size="sm"
                                  variant="outline"
                                  className="text-rose-600 border-rose-200 hover:bg-rose-50"
                                  onClick={() => handleLogMedication(medication, 'missed')}
                                >
                                  Missed
                                </Button>
                              </div>
                            ) : (
                              <div className="flex gap-2">
                                {status !== 'taken' && (
                                  <Button 
                                    size="sm"
                                    variant="outline"
                                    className="text-emerald-600 border-emerald-200 hover:bg-emerald-50"
                                    onClick={() => handleChangeStatus(logId, 'taken')}
                                  >
                                    <Check className="w-4 h-4 mr-1" />
                                    Taken
                                  </Button>
                                )}
                                {status !== 'skipped' && (
                                  <Button 
                                    size="sm"
                                    variant="outline"
                                    className="text-amber-600 border-amber-200 hover:bg-amber-50"
                                    onClick={() => handleChangeStatus(logId, 'skipped')}
                                  >
                                    Skip
                                  </Button>
                                )}
                                <Button 
                                  size="sm"
                                  variant="outline"
                                  className="text-slate-600 border-slate-200 hover:bg-slate-50"
                                  onClick={() => handleChangeStatus(logId, 'pending')}
                                >
                                  <Clock className="w-4 h-4 mr-1" />
                                  Pending
                                </Button>
                              </div>
                            )}
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  </motion.div>
                );
              })
            )}
          </div>
        </TabsContent>

        <TabsContent value="all" className="mt-6">
          <div className="grid gap-4">
            {medications.map((medication) => (
              <Card key={medication.id} className="shadow-sm border-slate-100">
                <CardContent className="p-6">
                  <div className="flex items-start justify-between">
                    <div className="flex items-start gap-4">
                      <div className="w-12 h-12 rounded-xl bg-violet-50 flex items-center justify-center">
                        <Pill className="w-6 h-6 text-violet-600" />
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <h3 className="font-semibold text-slate-800">
                            {patients.find(p => p.id === medication.patient_id)?.name && (
                              <span className="text-violet-600">{patients.find(p => p.id === medication.patient_id)?.name} - </span>
                            )}
                            {medication.name}
                          </h3>
                          {medication.reminders_enabled ? (
                            <Badge variant="outline" className="bg-blue-50 text-blue-700 border-blue-200">
                              <Bell className="w-3 h-3 mr-1" />
                              {medication.reminder_method || 'email'}
                            </Badge>
                          ) : (
                            <Badge variant="outline" className="bg-slate-50 text-slate-500">
                              <BellOff className="w-3 h-3 mr-1" />
                              No reminders
                            </Badge>
                          )}
                          <Button
                            size="sm"
                            variant="ghost"
                            className="h-6 w-6 p-0 text-rose-500 hover:text-rose-700 hover:bg-rose-50"
                            onClick={() => {
                              if (confirm(`Delete ${medication.name}?`)) {
                                deleteMedicationMutation.mutate(medication.id);
                              }
                            }}
                          >
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        </div>
                        <p className="text-slate-500">{medication.dosage} • {medication.frequency?.replace(/_/g, ' ')}</p>
                        <div className="flex items-center gap-4 mt-2 text-sm text-slate-400">
                          <span className="flex items-center gap-1">
                            <Calendar className="w-3 h-3" />
                            Started: {medication.start_date && format(parseISO(medication.start_date), 'MMM d, yyyy')}
                          </span>
                          {medication.prescriber && (
                            <span>Prescriber: {medication.prescriber}</span>
                          )}
                        </div>
                      </div>
                    </div>
                    <Badge variant="outline" className={medication.is_active !== false ? "bg-emerald-50 text-emerald-700" : "bg-slate-50 text-slate-500"}>
                      {medication.is_active !== false ? "Active" : "Inactive"}
                    </Badge>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </TabsContent>

        <TabsContent value="history" className="mt-6">
          <Card className="shadow-sm border-slate-100">
            <CardHeader>
              <CardTitle>Medication History</CardTitle>
            </CardHeader>
            <CardContent>
              {patients.length === 0 ? (
                <div className="text-center py-8 text-slate-500">
                  <History className="w-12 h-12 mx-auto mb-3 text-slate-300" />
                  <p>No patients added yet</p>
                </div>
              ) : (
                <div className="space-y-8">
                  {patients.map((patient) => {
                    const patientLogs = allMedicationLogs.filter(log => log.patient_id === patient.id);
                    const patientMedications = medications.filter(m => m.patient_id === patient.id);
                    
                    if (patientLogs.length === 0 && patientMedications.length === 0) return null;
                    
                    // Group logs by week and track all dates where meds should have been taken
                    const logsByWeek = {};
                    const logsByDate = {};
                    
                    patientLogs.forEach(log => {
                      if (!log.date) return;
                      const logDate = parseISO(log.date);
                      const weekStart = startOfWeek(logDate, { weekStartsOn: 0 });
                      const weekKey = format(weekStart, 'yyyy-MM-dd');
                      
                      if (!logsByWeek[weekKey]) {
                        logsByWeek[weekKey] = {
                          weekStart,
                          weekEnd: endOfWeek(logDate, { weekStartsOn: 0 }),
                          logs: []
                        };
                      }
                      logsByWeek[weekKey].logs.push(log);
                      
                      if (!logsByDate[log.date]) {
                        logsByDate[log.date] = [];
                      }
                      logsByDate[log.date].push(log);
                    });
                    
                    // Add weeks where medications should have been taken but weren't logged
                    patientMedications.filter(m => m.is_active !== false).forEach(med => {
                      const startDate = med.start_date ? parseISO(med.start_date) : new Date();
                      const today = new Date();
                      
                      // Go through last 4 weeks
                      for (let i = 0; i < 4; i++) {
                        const checkDate = new Date(today);
                        checkDate.setDate(checkDate.getDate() - (i * 7));
                        const weekStart = startOfWeek(checkDate, { weekStartsOn: 0 });
                        const weekKey = format(weekStart, 'yyyy-MM-dd');
                        
                        if (!logsByWeek[weekKey]) {
                          logsByWeek[weekKey] = {
                            weekStart,
                            weekEnd: endOfWeek(checkDate, { weekStartsOn: 0 }),
                            logs: []
                          };
                        }
                      }
                    });
                    
                    const sortedWeeks = Object.values(logsByWeek).sort((a, b) => b.weekStart - a.weekStart);
                    
                    return (
                      <div key={patient.id} className="space-y-4">
                        <div className="flex items-center justify-between pb-3 border-b border-slate-200">
                          <h3 className="font-semibold text-xl text-slate-800">{patient.name}</h3>
                          <Badge variant="outline" className="text-sm">
                            {patientMedications.length} {patientMedications.length === 1 ? 'medication' : 'medications'}
                          </Badge>
                        </div>
                        
                        {/* Patient's Current Medications */}
                        {patientMedications.length > 0 && (
                          <div className="bg-violet-50 rounded-lg p-4">
                            <p className="text-sm font-medium text-violet-700 mb-2">Current Medications:</p>
                            <div className="flex flex-wrap gap-2">
                              {patientMedications.map((med) => (
                                <Badge key={med.id} variant="outline" className="bg-white">
                                  {med.name} ({med.dosage})
                                </Badge>
                              ))}
                            </div>
                          </div>
                        )}
                        
                        {/* Weekly History */}
                        {patientMedications.length === 0 ? (
                          <p className="text-sm text-slate-500 italic">No medications for this patient</p>
                        ) : (
                          <div className="space-y-4">
                            {(() => {
                              // Generate last 8 weeks from today
                              const allWeeks = [];
                              const today = new Date();
                              
                              for (let i = 0; i < 8; i++) {
                                const weekDate = new Date(today);
                                weekDate.setDate(weekDate.getDate() - (i * 7));
                                const weekStart = startOfWeek(weekDate, { weekStartsOn: 0 });
                                const weekEnd = endOfWeek(weekDate, { weekStartsOn: 0 });
                                
                                allWeeks.push({
                                  weekStart,
                                  weekEnd
                                });
                              }
                              
                              const sortedWeeks = allWeeks;
                              
                              return (
                                <div>
                                  {/* Week Selector Dropdown */}
                                  <div className="mb-4">
                                    <Label className="mb-2 block">Select Week:</Label>
                                    <Select 
                                      value={selectedWeekIndex.toString()}
                                      onValueChange={(v) => setSelectedWeekIndex(parseInt(v))}
                                    >
                                      <SelectTrigger className="w-full md:w-auto">
                                        <SelectValue />
                                      </SelectTrigger>
                                      <SelectContent>
                                        {sortedWeeks.map((week, idx) => (
                                          <SelectItem key={idx} value={idx.toString()}>
                                            {format(week.weekStart, 'MMM d')} - {format(week.weekEnd, 'MMM d, yyyy')}
                                          </SelectItem>
                                        ))}
                                      </SelectContent>
                                    </Select>
                                  </div>
                                  
                                  {/* Display selected week */}
                                  {(() => {
                                    const week = sortedWeeks[selectedWeekIndex];
                                    if (!week) return null;
                                    
                                    const idx = selectedWeekIndex;
                                // For each day in the week, check each medication
                                const allEntries = [];
                                let currentDate = new Date(week.weekStart);
                                const weekEndDate = new Date(week.weekEnd);
                                
                                while (currentDate <= weekEndDate && currentDate <= today) {
                                  const dateStr = format(currentDate, 'yyyy-MM-dd');
                                  
                                  patientMedications.forEach(med => {
                                    const medStartDate = med.start_date ? parseISO(med.start_date) : new Date(0);
                                    const medEndDate = med.end_date ? parseISO(med.end_date) : new Date('2099-12-31');
                                    
                                    // Check if medication should be taken on this date
                                    if (currentDate >= medStartDate && currentDate <= medEndDate && med.is_active !== false) {
                                      const existingLog = patientLogs.find(l => 
                                        l.medication_id === med.id && l.date === dateStr
                                      );
                                      
                                      if (existingLog) {
                                        allEntries.push({ type: 'log', log: existingLog, date: currentDate, medication: med });
                                      } else {
                                        // Missing log = missed medication
                                        allEntries.push({ 
                                          type: 'missing', 
                                          date: currentDate, 
                                          dateStr,
                                          medication: med 
                                        });
                                      }
                                    }
                                  });
                                  
                                  currentDate = new Date(currentDate);
                                  currentDate.setDate(currentDate.getDate() + 1);
                                }
                                
                                const takenCount = allEntries.filter(e => e.type === 'log' && e.log.status === 'taken').length;
                                const missedCount = allEntries.filter(e => e.type === 'missing' || (e.type === 'log' && e.log.status === 'missed')).length;
                                const skippedCount = allEntries.filter(e => e.type === 'log' && e.log.status === 'skipped').length;
                                const adherencePercent = allEntries.length > 0 ? Math.round((takenCount / allEntries.length) * 100) : 0;
                                
                                return (
                                  <div key={idx} className="bg-slate-50 rounded-xl p-4">
                                    <div className="flex items-center justify-between mb-3">
                                      <div className="flex items-center gap-2">
                                        <Calendar className="w-4 h-4 text-slate-500" />
                                        <h4 className="font-medium text-slate-800">
                                          {format(week.weekStart, 'MMM d')} - {format(week.weekEnd, 'MMM d, yyyy')}
                                        </h4>
                                      </div>
                                      <div className="flex items-center gap-2">
                                        <Badge variant="outline" className={
                                          adherencePercent >= 80 ? "bg-emerald-50 text-emerald-700" :
                                          adherencePercent >= 50 ? "bg-amber-50 text-amber-700" :
                                          "bg-rose-50 text-rose-700"
                                        }>
                                          {adherencePercent}% adherence
                                        </Badge>
                                      </div>
                                    </div>
                                    
                                    <div className="flex gap-4 mb-3 text-sm">
                                      <span className="text-emerald-600">{takenCount} taken</span>
                                      <span className="text-rose-600">{missedCount} missed</span>
                                      <span className="text-slate-500">{skippedCount} skipped</span>
                                    </div>
                                    
                                    <div className="space-y-2">
                                      {allEntries.map((entry, entryIdx) => {
                                        if (entry.type === 'log') {
                                          const log = entry.log;
                                          return (
                                            <div 
                                              key={`log-${log.id}`}
                                              className="flex items-center justify-between p-3 bg-white rounded-lg"
                                            >
                                              <div className="flex items-center gap-3 flex-1 min-w-0">
                                                <Pill className={cn(
                                                  "w-4 h-4 flex-shrink-0",
                                                  log.status === 'taken' ? "text-emerald-600" :
                                                  log.status === 'missed' ? "text-rose-600" :
                                                  log.status === 'skipped' ? "text-slate-400" :
                                                  "text-amber-600"
                                                )} />
                                                <div className="min-w-0 flex-1">
                                                  <p className="font-medium text-slate-800 text-sm truncate">
                                                    {log.medication_name}
                                                  </p>
                                                  <p className="text-xs text-slate-500">
                                                    {log.date && format(parseISO(log.date), 'EEE, MMM d')}
                                                    {log.taken_time && ` at ${format(parseISO(log.taken_time), 'h:mm a')}`}
                                                  </p>
                                                </div>
                                              </div>
                                              <div className="flex items-center gap-2">
                                                {entry.medication?.dosage && (
                                                  <span className="text-xs text-slate-500">{entry.medication.dosage}</span>
                                                )}
                                                {getStatusBadge(log.status)}
                                              </div>
                                            </div>
                                          );
                                        } else {
                                          // Missing log - clickable to log it
                                          return (
                                            <div 
                                              key={`missing-${entry.medication.id}-${entry.dateStr}`}
                                              className="flex items-center justify-between p-3 bg-white rounded-lg border border-rose-200 cursor-pointer hover:bg-rose-50 transition-colors"
                                              onClick={() => {
                                                setSelectedDate(entry.dateStr);
                                                setActiveTab('today');
                                              }}
                                            >
                                              <div className="flex items-center gap-3 flex-1 min-w-0">
                                                <Pill className="w-4 h-4 flex-shrink-0 text-rose-600" />
                                                <div className="min-w-0 flex-1">
                                                  <p className="font-medium text-slate-800 text-sm truncate">
                                                    {entry.medication.name}
                                                  </p>
                                                  <p className="text-xs text-slate-500">
                                                    {format(entry.date, 'EEE, MMM d')} • Click to log
                                                  </p>
                                                </div>
                                              </div>
                                              <div className="flex items-center gap-2">
                                                {entry.medication.dosage && (
                                                  <span className="text-xs text-slate-500">{entry.medication.dosage}</span>
                                                )}
                                                <Badge className="bg-rose-100 text-rose-700">
                                                  <X className="w-3 h-3 mr-1" />
                                                  Not Logged
                                                </Badge>
                                              </div>
                                            </div>
                                          );
                                        }
                                      })}
                                    </div>
                                  </div>
                                );
                              })()}
                                </div>
                              );
                            })()}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
    </PullToRefresh>
  );
}