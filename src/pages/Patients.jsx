import { useState } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { format, parseISO, differenceInYears } from "date-fns";
import { 
  Users, 
  Plus, 
  User,
  Mail,
  School,
  Calendar,
  Loader2,
  ChevronRight,
  GraduationCap,
  Phone,
  Edit,
  Trash2,
  ArrowLeft,
  Pill,
  ChevronsUpDown,
  Check,
  Eye,
  CheckCircle2,
  XCircle,
  MinusCircle,
  Send
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { cn } from "@/lib/utils";
import SubscriptionGuard from "@/components/utils/SubscriptionGuard";
import { toast } from "sonner";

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

export default function Patients() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [showAddDialog, setShowAddDialog] = useState(false);
  const [editingPatient, setEditingPatient] = useState(null);
  const [selectedPatient, setSelectedPatient] = useState(null);
  const [openMedCombobox, setOpenMedCombobox] = useState(false);
  const [openMedPopover, setOpenMedPopover] = useState(false);
  const [showInviteChild, setShowInviteChild] = useState(false);
  const [inviteChildEmail, setInviteChildEmail] = useState("");
  const [selectedPatientForInvite, setSelectedPatientForInvite] = useState("");
  const [medicationFormData, setMedicationFormData] = useState({
    name: "",
    dosage: "",
    frequency: "once_daily",
    scheduled_times: ["08:00"]
  });
  
  const [formData, setFormData] = useState({
    name: "",
    date_of_birth: "",
    grade: "",
    school: "",
    parent_name: "",
    parent_email: "",
    teacher_name: "",
    teacher_email: "",
    clinician_name: "",
    diagnosis_date: "",
    medication_name: "",
    medication_dosage: "",
    medication_frequency: "once_daily",
    medication_time: "08:00",
    medication_time2: "14:00",
    notes: "",
    child_user_email: ""
  });

  const { data: patients = [], isLoading } = useQuery({
    queryKey: ['patients'],
    queryFn: () => base44.entities.Patient.list('-created_date')
  });

  const { data: symptomLogs = [] } = useQuery({
    queryKey: ['symptomLogs'],
    queryFn: () => base44.entities.SymptomLog.list('-created_date', 100)
  });

  const { data: medications = [] } = useQuery({
    queryKey: ['medications'],
    queryFn: () => base44.entities.Medication.list()
  });

  const { data: medicationLogs = [] } = useQuery({
    queryKey: ['medicationLogs'],
    queryFn: () => base44.entities.MedicationLog.list('-created_date', 100)
  });

  const createMedicationMutation = useMutation({
    mutationFn: (data) => base44.entities.Medication.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['medications'] });
      setMedicationFormData({
        name: "",
        dosage: "",
        frequency: "once_daily",
        scheduled_times: ["08:00"]
      });
      alert('Medication added successfully!');
    },
    onError: (error) => {
      alert('Failed to add medication: ' + error.message);
    }
  });

  const createMedicationLogMutation = useMutation({
    mutationFn: (data) => base44.entities.MedicationLog.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['medicationLogs'] });
    }
  });

  const createPatientMutation = useMutation({
    mutationFn: (data) => base44.entities.Patient.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['patients'] });
      resetForm();
    }
  });

  const updatePatientMutation = useMutation({
    mutationFn: ({ id, data }) => {
      console.log("Updating patient with ID:", id, "Data:", data);
      return base44.entities.Patient.update(id, data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['patients'] });
      toast.success("Child information updated successfully");
      resetForm();
    },
    onError: (error) => {
      console.error("Update error:", error);
      toast.error("Failed to update child: " + error.message);
    }
  });

  const deletePatientMutation = useMutation({
    mutationFn: async (id) => {
      // Delete all medications associated with this patient first
      const patientMedications = medications.filter(m => m.patient_id === id);
      await Promise.all(patientMedications.map(med => base44.entities.Medication.delete(med.id)));

      // Then delete the patient
      await base44.entities.Patient.delete(id);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['patients'] });
      queryClient.invalidateQueries({ queryKey: ['medications'] });
      setSelectedPatient(null);
    }
  });

  const inviteChildMutation = useMutation({
    mutationFn: async ({ email, patientId }) => {
      const patient = patients.find(p => p.id === patientId);
      
      // Send the platform invitation
      await base44.users.inviteUser(email, "user");
      
      // Send personalized welcome email
      if (patient) {
        await base44.integrations.Core.SendEmail({
          to: email,
          from_name: "ADHD Care Team",
          subject: "Welcome to ADHD Care!",
          body: `Hi ${patient.name}!

Your parent has invited you to join ADHD Care, where you can:

• Access your personal child dashboard with games and activities
• Track your mood and feelings
• Use calming tools and timers to help you focus
• Take your medication reminders
• Earn points and rewards for completing tasks

You should receive another email with a link to create your account. Once you've created your account, you'll be all set to start exploring!

We're excited to have you join us!

Best,
The ADHD Care Team`
        });
        
        // Store the pending link in patient notes
        await base44.entities.Patient.update(patientId, {
          ...patient,
          notes: (patient.notes || "") + `\n[Invitation sent to ${email} on ${new Date().toLocaleDateString()}]`
        });
      }
      
      return { email, patientId };
    },
    onSuccess: ({ email }) => {
      toast.success(`Invitation sent to ${email}! Once they create an account, link it using their email in the child's profile.`);
      setShowInviteChild(false);
      setInviteChildEmail("");
      setSelectedPatientForInvite("");
      queryClient.invalidateQueries({ queryKey: ['patients'] });
    },
    onError: (error) => {
      toast.error("Failed to send invitation: " + error.message);
    }
  });

  const resetForm = () => {
    setShowAddDialog(false);
    setEditingPatient(null);
    setFormData({
      name: "",
      date_of_birth: "",
      grade: "",
      school: "",
      parent_name: "",
      parent_email: "",
      teacher_name: "",
      teacher_email: "",
      clinician_name: "",
      diagnosis_date: "",
      medication_name: "",
      medication_dosage: "",
      medication_frequency: "once_daily",
      medication_time: "08:00",
      medication_time2: "14:00",
      notes: "",
      child_user_email: ""
    });
  };

  const handleEdit = async (patient) => {
    setEditingPatient(patient);
    
    setFormData({
      name: patient.name || "",
      date_of_birth: patient.date_of_birth || "",
      grade: patient.grade || "",
      school: patient.school || "",
      parent_name: patient.parent_name || "",
      parent_email: patient.parent_email || "",
      teacher_name: patient.teacher_name || "",
      teacher_email: patient.teacher_email || "",
      clinician_name: patient.clinician_name || "",
      diagnosis_date: patient.diagnosis_date || "",
      medication_name: "",
      medication_dosage: "",
      medication_frequency: "once_daily",
      medication_time: "08:00",
      medication_time2: "14:00",
      notes: patient.notes || "",
      child_user_email: patient.child_user_email || ""
    });
    setShowAddDialog(true);
  };

  const handleSubmit = async () => {
    console.log("handleSubmit called, editingPatient:", editingPatient);
    console.log("formData:", formData);
    
    try {
      const age = formData.date_of_birth 
        ? differenceInYears(new Date(), parseISO(formData.date_of_birth))
        : null;
      
      const { medication_name, medication_dosage, medication_frequency, medication_time, medication_time2, child_user_email, ...patientData } = formData;
      
      // Look up user by email if provided (using service role via backend function to bypass RLS)
      let userId = editingPatient?.user_id || null;
      let emailToStore = child_user_email || "";
      
      if (child_user_email && child_user_email.trim()) {
        try {
          const response = await base44.functions.invoke('linkChildUser', {
            patientId: editingPatient?.id || "temp",
            childEmail: child_user_email
          });
          userId = response.data?.userId;
          emailToStore = response.data?.email;
        } catch (error) {
          if (editingPatient) {
            toast.error(error.response?.data?.error || "Failed to link child account");
            return;
          }
        }
      }
      
      const data = { ...patientData, age, user_id: userId, child_user_email: emailToStore };
      console.log("Data to save:", data);
      
      if (editingPatient) {
        updatePatientMutation.mutate({ id: editingPatient.id, data });
      } else {
        const newPatient = await createPatientMutation.mutateAsync(data);
        
        if (medication_name && medication_dosage && newPatient) {
          const scheduledTimes = medication_frequency === "twice_daily"
            ? [medication_time, medication_time2]
            : [medication_time];

          await createMedicationMutation.mutateAsync({
            patient_id: newPatient.id,
            name: medication_name,
            dosage: medication_dosage,
            frequency: medication_frequency,
            scheduled_times: scheduledTimes,
            is_active: true
          });
        }
      }
    } catch (error) {
      console.error("Error in handleSubmit:", error);
      toast.error("Failed to save: " + error.message);
    }
  };

  const getPatientStats = (patientId) => {
    const logs = symptomLogs.filter(l => l.patient_id === patientId);
    const meds = medications.filter(m => m.patient_id === patientId);
    return { logCount: logs.length, medCount: meds.length };
  };

  const getPatientMetrics = (patientId) => {
    return getPatientStats(patientId);
  };

  const handleAddMedication = () => {
    if (!selectedPatient || !medicationFormData.name || !medicationFormData.dosage) return;
    
    createMedicationMutation.mutate({
      ...medicationFormData,
      patient_id: selectedPatient.id,
      is_active: true
    });
  };

  const handleMedicationStatusChange = async (medication, status) => {
    const today = format(new Date(), 'yyyy-MM-dd');
    
    // Check if already logged today
    const existingLog = medicationLogs.find(
      log => log.medication_id === medication.id && 
             log.date === today
    );

    if (existingLog) {
      // Update existing log (we'd need an update mutation, but for now create a new one)
      await createMedicationLogMutation.mutateAsync({
        medication_id: medication.id,
        patient_id: medication.patient_id,
        medication_name: medication.name,
        scheduled_time: medication.scheduled_times?.[0] || "08:00",
        taken_time: status === "taken" ? new Date().toISOString() : null,
        status: status,
        date: today,
        logged_by: "parent"
      });
    } else {
      await createMedicationLogMutation.mutateAsync({
        medication_id: medication.id,
        patient_id: medication.patient_id,
        medication_name: medication.name,
        scheduled_time: medication.scheduled_times?.[0] || "08:00",
        taken_time: status === "taken" ? new Date().toISOString() : null,
        status: status,
        date: today,
        logged_by: "parent"
      });
    }
  };

  const getTodayMedicationStatus = (medicationId) => {
    const today = format(new Date(), 'yyyy-MM-dd');
    const log = medicationLogs.find(
      l => l.medication_id === medicationId && l.date === today
    );
    return log?.status || null;
  };

  return (
    <SubscriptionGuard>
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
              <h1 className="text-3xl font-bold text-slate-800">Children</h1>
              <p className="text-slate-500 mt-1">Manage child profiles and information</p>
            </div>
          </div>
        </div>
        <div className="flex gap-2">
          <Button 
            onClick={() => setShowInviteChild(true)}
            variant="outline"
            className="border-emerald-600 text-emerald-600 hover:bg-emerald-50"
          >
            <Send className="w-4 h-4 mr-2" />
            Invite Child
          </Button>
          <Dialog open={showAddDialog} onOpenChange={(open) => {
            if (!open) resetForm();
            else setShowAddDialog(true);
          }}>
            <DialogTrigger asChild>
              <Button className="bg-violet-600 hover:bg-violet-700">
                <Plus className="w-4 h-4 mr-2" />
                Add Child
              </Button>
            </DialogTrigger>
          <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>{editingPatient ? 'Edit Child' : 'Add New Child'}</DialogTitle>
            </DialogHeader>
            <div className="space-y-4 mt-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2 col-span-2">
                  <Label>Full Name *</Label>
                  <Input 
                    placeholder="Child's full name"
                    value={formData.name}
                    onChange={(e) => setFormData({...formData, name: e.target.value})}
                  />
                </div>
                
                <div className="space-y-2">
                  <Label>Date of Birth</Label>
                  <Input 
                    type="date"
                    value={formData.date_of_birth}
                    onChange={(e) => setFormData({...formData, date_of_birth: e.target.value})}
                  />
                </div>
                
                <div className="space-y-2">
                  <Label>Grade</Label>
                  <Input 
                    placeholder="e.g., 5th Grade"
                    value={formData.grade}
                    onChange={(e) => setFormData({...formData, grade: e.target.value})}
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label>School</Label>
                <Input 
                  placeholder="School name"
                  value={formData.school}
                  onChange={(e) => setFormData({...formData, school: e.target.value})}
                />
              </div>

              <div className="border-t border-slate-100 pt-4">
                <h4 className="font-medium text-slate-800 mb-3">Parent/Guardian</h4>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>Name</Label>
                    <Input 
                      placeholder="Parent name"
                      value={formData.parent_name}
                      onChange={(e) => setFormData({...formData, parent_name: e.target.value})}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Email</Label>
                    <Input 
                      type="email"
                      placeholder="parent@email.com"
                      value={formData.parent_email}
                      onChange={(e) => setFormData({...formData, parent_email: e.target.value})}
                    />
                  </div>
                </div>
              </div>

              <div className="border-t border-slate-100 pt-4">
                <h4 className="font-medium text-slate-800 mb-3">Teacher</h4>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>Name</Label>
                    <Input 
                      placeholder="Teacher name"
                      value={formData.teacher_name}
                      onChange={(e) => setFormData({...formData, teacher_name: e.target.value})}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Email</Label>
                    <Input 
                      type="email"
                      placeholder="teacher@school.edu"
                      value={formData.teacher_email}
                      onChange={(e) => setFormData({...formData, teacher_email: e.target.value})}
                      autoComplete="off"
                      name="teacher_email"
                    />
                  </div>
                </div>
              </div>

              <div className="border-t border-slate-100 pt-4">
                <h4 className="font-medium text-slate-800 mb-3">Child User Account (Optional)</h4>
                <div className="space-y-2">
                  <Label>Child's User Email</Label>
                  <Input 
                    type="email"
                    placeholder="child@example.com"
                    value={formData.child_user_email}
                    onChange={(e) => setFormData({...formData, child_user_email: e.target.value})}
                    autoComplete="off"
                    name="child_user_email"
                  />
                  <p className="text-xs text-slate-500">
                    Link this patient to a child user account. The child must be invited first via the user management section.
                  </p>
                </div>
              </div>

              <div className="border-t border-slate-100 pt-4">
                <h4 className="font-medium text-slate-800 mb-3">Clinical Information</h4>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>Clinician Name</Label>
                    <Input 
                      placeholder="Dr. Name"
                      value={formData.clinician_name}
                      onChange={(e) => setFormData({...formData, clinician_name: e.target.value})}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Diagnosis Date</Label>
                    <Input 
                      type="date"
                      value={formData.diagnosis_date}
                      onChange={(e) => setFormData({...formData, diagnosis_date: e.target.value})}
                    />
                  </div>
                </div>
                
                <div className="mt-4 space-y-3">
                  <Label className="text-sm font-medium">Initial Medication (Optional)</Label>
                  <div className="space-y-2">
                    <Popover open={openMedPopover} onOpenChange={setOpenMedPopover}>
                      <PopoverTrigger asChild>
                        <Button
                          variant="outline"
                          role="combobox"
                          className="w-full justify-between"
                        >
                          {formData.medication_name || "Select medication..."}
                          <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                        </Button>
                      </PopoverTrigger>
                      <PopoverContent className="w-full p-0">
                        <Command>
                          <CommandInput placeholder="Search medications..." />
                          <CommandList className="max-h-[300px] overflow-y-auto">
                            <CommandEmpty>No medication found.</CommandEmpty>
                            <CommandGroup>
                              {COMMON_ADHD_MEDICATIONS.map((med) => (
                                <CommandItem
                                  key={med}
                                  value={med}
                                  onSelect={() => {
                                    setFormData({...formData, medication_name: med});
                                    setOpenMedPopover(false);
                                  }}
                                >
                                  <Check
                                    className={cn(
                                      "mr-2 h-4 w-4",
                                      formData.medication_name === med ? "opacity-100" : "opacity-0"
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
                  <div className="space-y-2">
                    <Label className="text-sm">Dosage</Label>
                    <Input
                      placeholder="e.g., 10mg"
                      value={formData.medication_dosage}
                      onChange={(e) => setFormData({...formData, medication_dosage: e.target.value})}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label className="text-sm">Frequency</Label>
                    <Select 
                      value={formData.medication_frequency}
                      onValueChange={(v) => setFormData({...formData, medication_frequency: v})}
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="once_daily">Once Daily</SelectItem>
                        <SelectItem value="twice_daily">Twice Daily</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-2">
                      <Label className="text-sm">{formData.medication_frequency === "twice_daily" ? "First Dose Time" : "Time"}</Label>
                      <Input
                        type="time"
                        value={formData.medication_time}
                        onChange={(e) => setFormData({...formData, medication_time: e.target.value})}
                      />
                    </div>
                    {formData.medication_frequency === "twice_daily" && (
                      <div className="space-y-2">
                        <Label className="text-sm">Second Dose Time</Label>
                        <Input
                          type="time"
                          value={formData.medication_time2}
                          onChange={(e) => setFormData({...formData, medication_time2: e.target.value})}
                        />
                      </div>
                    )}
                  </div>
                </div>
              </div>

              <div className="space-y-2">
                <Label>Notes</Label>
                <Input 
                  placeholder="Additional notes..."
                  value={formData.notes}
                  onChange={(e) => setFormData({...formData, notes: e.target.value})}
                />
              </div>

              <Button 
                onClick={handleSubmit}
                disabled={createPatientMutation.isPending || updatePatientMutation.isPending || !formData.name}
                className="w-full bg-violet-600 hover:bg-violet-700"
                type="button"
              >
                {(createPatientMutation.isPending || updatePatientMutation.isPending) ? (
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                ) : editingPatient ? (
                  <Edit className="w-4 h-4 mr-2" />
                ) : (
                  <Plus className="w-4 h-4 mr-2" />
                )}
                {editingPatient ? 'Update Child' : 'Add Child'}
              </Button>
            </div>
          </DialogContent>
        </Dialog>
        </div>
      </div>

      {/* Patient Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        <AnimatePresence>
          {patients.length === 0 ? (
            <Card className="col-span-full shadow-sm border-slate-100">
              <CardContent className="p-12 text-center">
                <Users className="w-16 h-16 mx-auto mb-4 text-slate-300" />
                <p className="text-lg text-slate-600">No children added yet</p>
                <p className="text-sm text-slate-500 mt-1">Click "Add Child" to get started</p>
              </CardContent>
            </Card>
          ) : (
            patients.map((patient) => {
              const stats = getPatientStats(patient.id);
              const age = patient.date_of_birth 
                ? differenceInYears(new Date(), parseISO(patient.date_of_birth))
                : patient.age;
              
              return (
                <motion.div
                  key={patient.id}
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.95 }}
                >
                  <Card 
                    className="shadow-sm border-slate-100 cursor-pointer hover:shadow-md transition-all"
                    onClick={async () => {
                      setSelectedPatient(patient);
                      // Store selected patient for child dashboard
                      const user = await base44.auth.me();
                      await base44.auth.updateMe({ 
                        selectedPatientId: patient.id,
                        managedPatientIds: [...(user.data?.managedPatientIds || []), patient.id].filter((v, i, a) => a.indexOf(v) === i)
                      });
                    }}
                  >
                    <CardContent className="p-6">
                      <div className="flex items-start justify-between">
                        <div className="flex items-center gap-4">
                          <div className="w-14 h-14 rounded-xl bg-gradient-to-br from-violet-400 to-purple-500 flex items-center justify-center text-white font-bold text-lg">
                            {patient.name?.charAt(0)}
                          </div>
                          <div>
                            <h3 className="font-semibold text-slate-800">{patient.name}</h3>
                            <div className="flex items-center gap-3 mt-1">
                              {age && (
                                <span className="text-sm text-slate-500">{age} years old</span>
                              )}
                              {patient.grade && (
                                <Badge variant="outline" className="text-xs">
                                  <GraduationCap className="w-3 h-3 mr-1" />
                                  {patient.grade}
                                </Badge>
                              )}
                              {patient.user_id && (
                                <Badge variant="outline" className="text-xs bg-emerald-50 text-emerald-700 border-emerald-200">
                                  <User className="w-3 h-3 mr-1" />
                                  Linked Account
                                </Badge>
                              )}
                            </div>
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <Button
                            size="icon"
                            variant="ghost"
                            className="h-8 w-8 text-rose-500 hover:text-rose-700 hover:bg-rose-50"
                            onClick={(e) => {
                              e.stopPropagation();
                              if (confirm(`Delete ${patient.name}? This will also delete all associated data.`)) {
                                deletePatientMutation.mutate(patient.id);
                              }
                            }}
                          >
                            <Trash2 className="w-4 h-4" />
                          </Button>
                          <ChevronRight className="w-5 h-5 text-slate-400" />
                        </div>
                      </div>

                      <div className="mt-4 pt-4 border-t border-slate-100">
                        <div className="flex items-center justify-between text-sm">
                          <span className="text-slate-500">
                            {stats.logCount} symptom logs
                          </span>
                          <span className="text-slate-500">
                            {stats.medCount} medications
                          </span>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </motion.div>
              );
            })
          )}
        </AnimatePresence>
      </div>

      {/* Invite Child Dialog */}
      <Dialog open={showInviteChild} onOpenChange={setShowInviteChild}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Invite Child to Create Account</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 mt-4">
            <p className="text-sm text-slate-600">
              Send an email invitation to your child. They'll receive a link to create their own user account.
            </p>
            <div className="space-y-2">
              <Label>Which Child?</Label>
              <Select 
                value={selectedPatientForInvite}
                onValueChange={setSelectedPatientForInvite}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select child" />
                </SelectTrigger>
                <SelectContent>
                  {patients.filter(p => !p.user_id).map(patient => (
                    <SelectItem key={patient.id} value={patient.id}>
                      {patient.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {patients.filter(p => !p.user_id).length === 0 && (
                <p className="text-xs text-amber-600">All children already have linked accounts.</p>
              )}
            </div>
            <div className="bg-violet-50 p-4 rounded-lg">
              <p className="text-sm font-medium text-slate-800 mb-2">Once they create an account, they can:</p>
              <ul className="text-sm text-slate-600 list-disc list-inside space-y-1">
                <li>Access the child dashboard</li>
                <li>Track their mood and activities</li>
                <li>Use calming tools and timers</li>
                <li>Earn points and rewards</li>
              </ul>
            </div>
            <div className="space-y-2">
              <Label>Child's Email</Label>
              <Input
                type="email"
                placeholder="child@example.com"
                value={inviteChildEmail}
                onChange={(e) => setInviteChildEmail(e.target.value)}
                autoComplete="email"
              />
            </div>
            <div className="bg-amber-50 p-3 rounded-lg border border-amber-200">
              <p className="text-xs text-amber-800">
                <strong>Important:</strong> After they create their account, you must link it by editing the child's profile and entering their email in the "Child User Account" field. This will display a "Linked Account" badge on their card.
              </p>
            </div>
            <Button
              onClick={() => inviteChildMutation.mutate({ 
                email: inviteChildEmail, 
                patientId: selectedPatientForInvite 
              })}
              disabled={!inviteChildEmail || !selectedPatientForInvite || inviteChildMutation.isPending}
              className="w-full bg-violet-600 hover:bg-violet-700"
            >
              {inviteChildMutation.isPending ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Sending...
                </>
              ) : (
                <>
                  <Send className="w-4 h-4 mr-2" />
                  Send Invitation
                </>
              )}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Patient Detail Dialog */}
      <Dialog open={!!selectedPatient} onOpenChange={() => {
        setSelectedPatient(null);
        setMedicationFormData({
          name: "",
          dosage: "",
          frequency: "once_daily",
          scheduled_times: ["08:00"]
        });
      }}>
        <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Child Details</DialogTitle>
          </DialogHeader>
          {selectedPatient && (
            <div className="space-y-6 mt-4">
              <div className="flex items-center gap-4">
                <div className="w-16 h-16 rounded-xl bg-gradient-to-br from-violet-400 to-purple-500 flex items-center justify-center text-white font-bold text-xl">
                  {selectedPatient.name?.charAt(0)}
                </div>
                <div>
                  <h3 className="text-xl font-semibold text-slate-800">{selectedPatient.name}</h3>
                  <div className="flex items-center gap-2 mt-1">
                    {selectedPatient.age && (
                      <Badge variant="outline">{selectedPatient.age} years</Badge>
                    )}
                    {selectedPatient.grade && (
                      <Badge variant="outline">{selectedPatient.grade}</Badge>
                    )}
                    {selectedPatient.user_id && (
                      <Badge className="bg-emerald-100 text-emerald-700">
                        <User className="w-3 h-3 mr-1" />
                        User Account Linked
                      </Badge>
                    )}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                {selectedPatient.school && (
                  <div className="bg-slate-50 rounded-lg p-3">
                    <div className="flex items-center gap-2 text-slate-500 text-sm mb-1">
                      <School className="w-4 h-4" />
                      School
                    </div>
                    <p className="font-medium text-slate-800">{selectedPatient.school}</p>
                  </div>
                )}
                {selectedPatient.diagnosis_date && (
                  <div className="bg-slate-50 rounded-lg p-3">
                    <div className="flex items-center gap-2 text-slate-500 text-sm mb-1">
                      <Calendar className="w-4 h-4" />
                      Diagnosis Date
                    </div>
                    <p className="font-medium text-slate-800">
                      {format(parseISO(selectedPatient.diagnosis_date), 'MMM d, yyyy')}
                    </p>
                  </div>
                )}
              </div>

              {(selectedPatient.parent_name || selectedPatient.parent_email) && (
                <div className="bg-slate-50 rounded-lg p-4">
                  <h4 className="font-medium text-slate-800 mb-2">Parent/Guardian</h4>
                  {selectedPatient.parent_name && (
                    <p className="text-sm text-slate-600 flex items-center gap-2">
                      <User className="w-4 h-4 text-slate-400" />
                      {selectedPatient.parent_name}
                    </p>
                  )}
                  {selectedPatient.parent_email && (
                    <p className="text-sm text-slate-600 flex items-center gap-2 mt-1">
                      <Mail className="w-4 h-4 text-slate-400" />
                      {selectedPatient.parent_email}
                    </p>
                  )}
                </div>
              )}

              {(selectedPatient.teacher_name || selectedPatient.teacher_email) && (
                <div className="bg-slate-50 rounded-lg p-4">
                  <h4 className="font-medium text-slate-800 mb-2">Teacher</h4>
                  {selectedPatient.teacher_name && (
                    <p className="text-sm text-slate-600 flex items-center gap-2">
                      <User className="w-4 h-4 text-slate-400" />
                      {selectedPatient.teacher_name}
                    </p>
                  )}
                  {selectedPatient.teacher_email && (
                    <p className="text-sm text-slate-600 flex items-center gap-2 mt-1">
                      <Mail className="w-4 h-4 text-slate-400" />
                      {selectedPatient.teacher_email}
                    </p>
                  )}
                </div>
              )}

              {selectedPatient.clinician_name && (
                <div className="bg-slate-50 rounded-lg p-4">
                  <h4 className="font-medium text-slate-800 mb-2">Clinician</h4>
                  <p className="text-sm text-slate-600">{selectedPatient.clinician_name}</p>
                </div>
              )}

              {selectedPatient.notes && (
                <div className="bg-slate-50 rounded-lg p-4">
                  <h4 className="font-medium text-slate-800 mb-2">Notes</h4>
                  <p className="text-sm text-slate-600">{selectedPatient.notes}</p>
                </div>
              )}

              {/* Today's Medication Tracking */}
              <div className="bg-violet-50 rounded-lg p-4 border border-violet-100">
                <h4 className="font-medium text-slate-800 mb-3 flex items-center gap-2">
                  <Pill className="w-4 h-4 text-violet-600" />
                  Today's Medications
                </h4>
                {(() => {
                  const patientMedications = medications.filter(m => m.patient_id === selectedPatient.id && m.is_active);
                  
                  if (patientMedications.length === 0) {
                    return (
                      <p className="text-sm text-slate-500 text-center py-4">
                        No active medications for this child
                      </p>
                    );
                  }
                  
                  return (
                    <div className="space-y-3">
                      {patientMedications.map((med) => {
                        const todayStatus = getTodayMedicationStatus(med.id);
                        
                        return (
                          <div key={med.id} className="bg-white rounded-lg p-3 border border-slate-200">
                            <div className="flex items-start justify-between gap-3">
                              <div className="flex-1">
                                <p className="font-medium text-slate-800">{med.name}</p>
                                <p className="text-sm text-slate-500">{med.dosage}</p>
                              </div>
                              <Select 
                                value={todayStatus || ""}
                                onValueChange={(value) => handleMedicationStatusChange(med, value)}
                              >
                                <SelectTrigger className="w-40">
                                  <SelectValue placeholder="Select status" />
                                </SelectTrigger>
                                <SelectContent>
                                  <SelectItem value="taken">
                                    <div className="flex items-center gap-2">
                                      <CheckCircle2 className="w-4 h-4 text-green-600" />
                                      Given
                                    </div>
                                  </SelectItem>
                                  <SelectItem value="missed">
                                    <div className="flex items-center gap-2">
                                      <XCircle className="w-4 h-4 text-red-600" />
                                      Not Given
                                    </div>
                                  </SelectItem>
                                  <SelectItem value="skipped">
                                    <div className="flex items-center gap-2">
                                      <MinusCircle className="w-4 h-4 text-slate-600" />
                                      Not Applicable
                                    </div>
                                  </SelectItem>
                                </SelectContent>
                              </Select>
                            </div>
                            {todayStatus && (
                              <Badge 
                                className={cn(
                                  "mt-2",
                                  todayStatus === "taken" && "bg-green-100 text-green-800",
                                  todayStatus === "missed" && "bg-red-100 text-red-800",
                                  todayStatus === "skipped" && "bg-slate-100 text-slate-800"
                                )}
                              >
                                {todayStatus === "taken" && "✓ Given today"}
                                {todayStatus === "missed" && "✗ Not given today"}
                                {todayStatus === "skipped" && "— Not applicable today"}
                              </Badge>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  );
                })()}
              </div>

              <div className="flex gap-3">
                <Button 
                  variant="outline" 
                  className="flex-1"
                  onClick={() => {
                    setSelectedPatient(null);
                    navigate('/ChildDashboard');
                  }}
                >
                  <Eye className="w-4 h-4 mr-2" />
                  View
                </Button>
                <Button 
                  variant="outline" 
                  className="flex-1"
                  onClick={() => {
                    setSelectedPatient(null);
                    handleEdit(selectedPatient);
                  }}
                >
                  <Edit className="w-4 h-4 mr-2" />
                  Edit
                </Button>
                <Button 
                  variant="outline" 
                  className="text-rose-600 border-rose-200 hover:bg-rose-50"
                  onClick={() => deletePatientMutation.mutate(selectedPatient.id)}
                >
                  <Trash2 className="w-4 h-4 mr-2" />
                  Delete
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
      </div>
    </SubscriptionGuard>
  );
}