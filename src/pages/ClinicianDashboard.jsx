import { useState, useEffect, useRef, createElement } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import PatientReportView from "@/components/clinician/PatientReportView";
import AddPatientModal from "@/components/clinician/AddPatientModal";
import { logAudit } from "@/components/utils/auditLog";
import { 
  Users, 
  Search, 
  Calendar,
  AlertCircle,
  Flag,
  TrendingUp,
  FileText,
  Send,
  Upload,
  Clock,
  Activity,
  Pill,
  Moon,
  Brain,
  CheckSquare,
  Filter,
  Download,
  Bell,
  BellOff,
  User
} from "lucide-react";
import { format, parseISO } from "date-fns";
import { motion } from "framer-motion";
import { toast } from "sonner";
import { jsPDF } from "jspdf";
import { useNavigate } from "react-router-dom";
import { createPageUrl } from "../utils";

export default function ClinicianDashboard() {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState("");
  const [filterType, setFilterType] = useState("all");
  const [selectedPatient, setSelectedPatient] = useState(null);
  const [showSendQuestionnaire, setShowSendQuestionnaire] = useState(false);
  const [showDocumentShare, setShowDocumentShare] = useState(false);
  const [showAppointmentPrep, setShowAppointmentPrep] = useState(false);
  const [showPendingAssessments, setShowPendingAssessments] = useState(false);
  const [showReports, setShowReports] = useState(false);
  const [selectedReport, setSelectedReport] = useState(null);
  const [showAddPatient, setShowAddPatient] = useState(false);
  const [showInviteTeacher, setShowInviteTeacher] = useState(false);
  const [teacherEmail, setTeacherEmail] = useState("");
  const [notificationsEnabled, setNotificationsEnabled] = useState(() => {
    const saved = localStorage.getItem('clinicianNotificationsEnabled');
    return saved !== null ? JSON.parse(saved) : true;
  });
  
  const [questionnaireForm, setQuestionnaireForm] = useState({
    patient_id: "",
    assessment_type: "",
    recipient_email: "",
    recipient_phone: "",
    recipient_name: "",
    recipient_role: "parent",
    delivery_method: "email"
  });

  const [documentForm, setDocumentForm] = useState({
    patient_id: "",
    document_type: "",
    delivery_method: "email",
    recipient_email: "",
    recipient_phone: "",
    notes: ""
  });
  const [documentFile, setDocumentFile] = useState(null);

  const { data: patients = [] } = useQuery({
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

  const { data: sideEffectLogs = [] } = useQuery({
    queryKey: ['sideEffectLogs'],
    queryFn: () => base44.entities.SideEffectLog.list('-created_date', 100)
  });

  const { data: homeworkTasks = [] } = useQuery({
    queryKey: ['homeworkTasks'],
    queryFn: () => base44.entities.HomeworkTask.list('-created_date', 100)
  });

  const { data: assessments = [] } = useQuery({
    queryKey: ['assessments'],
    queryFn: () => base44.entities.Assessment.list('-created_date')
  });

  const { data: assessmentResponses = [] } = useQuery({
    queryKey: ['assessmentResponses'],
    queryFn: () => base44.entities.AssessmentResponse.list('-completion_date')
  });

  const { data: subscription = null } = useQuery({
    queryKey: ['clinicianSubscription'],
    queryFn: async () => {
      const user = await base44.auth.me();
      const subs = await base44.entities.Subscription.filter({
        user_email: user.email,
        status: { $in: ["active", "trialing"] }
      });
      return subs.length > 0 ? subs[0] : null;
    }
  });

  // Calculate patient metrics
  const getPatientMetrics = (patientId) => {
    const patientSymptoms = symptomLogs.filter(s => s.patient_id === patientId);
    const patientMeds = medications.filter(m => m.patient_id === patientId);
    const patientMedLogs = medicationLogs.filter(m => m.patient_id === patientId);
    const patientSideEffects = sideEffectLogs.filter(s => s.patient_id === patientId);
    const patientHomework = homeworkTasks.filter(h => h.patient_id === patientId);
    
    const patientRecentSymptoms = patientSymptoms.slice(0, 7);
    const avgRating = patientRecentSymptoms.length > 0 
      ? (patientRecentSymptoms.reduce((sum, s) => sum + (s.overall_rating || 0), 0) / patientRecentSymptoms.length).toFixed(1)
      : 0;

    const adherenceRate = patientMeds.length > 0 && patientMedLogs.length > 0
      ? Math.round((patientMedLogs.filter(l => l.status === 'taken').length / patientMedLogs.length) * 100)
      : 0;

    const completedHomework = patientHomework.filter(h => h.status === 'completed').length;
    const totalHomework = patientHomework.length;

    const hasAlerts = avgRating < 4 || adherenceRate < 70 || patientSideEffects.length > 5;

    return {
      avgRating,
      adherenceRate,
      completedHomework,
      totalHomework,
      hasAlerts,
      recentSymptomLogs: patientSymptoms.length,
      sideEffectsCount: patientSideEffects.length
    };
  };

  // Check subscription before actions
  const checkSubscription = () => {
    if (!subscription || (subscription.status !== 'active' && subscription.status !== 'trialing')) {
      toast.error('Active subscription required', {
        description: 'Please subscribe to access clinician features'
      });
      navigate(createPageUrl('Pricing'));
      return false;
    }
    return true;
  };

  // Calculate alert count
  const alertCount = patients.filter(p => getPatientMetrics(p.id).hasAlerts).length;
  const pendingAssessmentCount = assessments.filter(a => a.status === 'sent' || a.status === 'pending').length;

  // Track previous counts for notifications
  const prevCountsRef = useRef({
    patients: patients.length,
    alerts: alertCount,
    assessments: pendingAssessmentCount
  });

  // Notification logic
  useEffect(() => {
    if (!notificationsEnabled) return;

    const prev = prevCountsRef.current;
    const currentPatients = patients.length;
    const currentAlerts = alertCount;
    const currentAssessments = pendingAssessmentCount;

    // Check for new patients
    if (currentPatients > prev.patients) {
      const newCount = currentPatients - prev.patients;
      toast.success(`${newCount} new patient${newCount > 1 ? 's' : ''} added`, {
        description: 'View in patient list',
        icon: <Users className="w-4 h-4" />
      });
    }

    // Check for new alerts
    if (currentAlerts > prev.alerts) {
      const newCount = currentAlerts - prev.alerts;
      toast.error(`${newCount} new patient alert${newCount > 1 ? 's' : ''}`, {
        description: 'Requires immediate attention',
        icon: <AlertCircle className="w-4 h-4" />
      });
    }

    // Check for new pending assessments
    if (currentAssessments > prev.assessments) {
      const newCount = currentAssessments - prev.assessments;
      toast.info(`${newCount} new assessment${newCount > 1 ? 's' : ''} pending completion`, {
        description: 'Check pending assessments',
        icon: <FileText className="w-4 h-4" />
      });
    }

    // Update ref for next comparison
    prevCountsRef.current = {
      patients: currentPatients,
      alerts: currentAlerts,
      assessments: currentAssessments
    };
  }, [patients.length, alertCount, pendingAssessmentCount, notificationsEnabled]);

  // Handle notification toggle
  const handleNotificationToggle = (enabled) => {
    setNotificationsEnabled(enabled);
    localStorage.setItem('clinicianNotificationsEnabled', JSON.stringify(enabled));
    toast.success(enabled ? 'Notifications enabled' : 'Notifications disabled');
  };

  const sendQuestionnaireMutation = useMutation({
    mutationFn: (data) => base44.entities.Assessment.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['assessments'] });
      setShowSendQuestionnaire(false);
      setQuestionnaireForm({
        patient_id: "",
        assessment_type: "",
        recipient_email: "",
        recipient_phone: "",
        recipient_name: "",
        recipient_role: "parent",
        delivery_method: "email"
      });
    }
  });

  const shareDocumentMutation = useMutation({
    mutationFn: async (data) => {
      // Upload file first
      const { file_url } = await base44.integrations.Core.UploadFile({ file: data.file });

      // Send email if needed
      if (data.delivery_method === 'email' || data.delivery_method === 'both') {
        await base44.integrations.Core.SendEmail({
          to: data.recipient_email,
          subject: `Document Shared: ${data.document_type}`,
          body: `
  Dear Parent/Guardian,

  A new document has been shared with you for ${data.patient_name}.

  Document Type: ${data.document_type.replace(/_/g, ' ').toUpperCase()}

  You can view/download the document here:
  ${file_url}

  ${data.notes ? `Notes from clinician:\n${data.notes}` : ''}

  Thank you,
  ADHD Care Management System
          `
        });
      }

      return { file_url };
    },
    onSuccess: () => {
      setShowDocumentShare(false);
      setDocumentForm({
        patient_id: "",
        document_type: "",
        delivery_method: "email",
        recipient_email: "",
        recipient_phone: "",
        notes: ""
      });
      setDocumentFile(null);
      toast.success('Document shared successfully!');
    },
    onError: (error) => {
      toast.error('Failed to share document', {
        description: error.message
      });
    }
  });

  const deleteAssessmentMutation = useMutation({
    mutationFn: (id) => base44.entities.Assessment.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['assessments'] });
      toast.success('Assessment deleted');
    }
  });

  const addPatientMutation = useMutation({
    mutationFn: async (patientData) => {
      // Calculate age from date of birth
      const dob = new Date(patientData.date_of_birth);
      const today = new Date();
      const age = Math.floor((today - dob) / (365.25 * 24 * 60 * 60 * 1000));

      // Create patient
      const patient = await base44.entities.Patient.create({
        name: patientData.name,
        date_of_birth: patientData.date_of_birth,
        age: age,
        parent_name: patientData.parent_name,
        parent_email: patientData.parent_email,
        notes: patientData.diagnoses.length > 0 
          ? `Diagnoses: ${patientData.diagnoses.join(', ')}` 
          : ''
      });

      // Create medications if any
      if (patientData.medications && patientData.medications.length > 0) {
        for (const med of patientData.medications) {
          await base44.entities.Medication.create({
            patient_id: patient.id,
            name: med.name,
            dosage: med.dosage,
            is_active: true
          });
        }
      }

      return patient;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['patients'] });
      queryClient.invalidateQueries({ queryKey: ['medications'] });
      toast.success('Patient added successfully!');
    }
  });

  const inviteTeacherMutation = useMutation({
    mutationFn: async (email) => {
      const redirectUrl = window.location.origin + createPageUrl("RoleSelection");
      await base44.users.inviteUser(email, "user", redirectUrl);
      return email;
    },
    onSuccess: (email) => {
      toast.success(`Teacher invitation sent to ${email}`);
      setShowInviteTeacher(false);
      setTeacherEmail("");
    },
    onError: (error) => {
      toast.error("Failed to send invitation", {
        description: error.message
      });
    }
  });

  // Filter patients
  const filteredPatients = patients.filter(patient => {
    const matchesSearch = patient.name?.toLowerCase().includes(searchQuery.toLowerCase());
    
    if (filterType === "all") return matchesSearch;
    
    if (filterType === "alerts") {
      const metrics = getPatientMetrics(patient.id);
      return matchesSearch && metrics.hasAlerts;
    }
    
    if (filterType === "flagged") {
      const metrics = getPatientMetrics(patient.id);
      return matchesSearch && metrics.avgRating < 5;
    }
    
    return matchesSearch;
  });

  const handleSendQuestionnaire = async () => {
    const patient = patients.find(p => p.id === questionnaireForm.patient_id);
    const accessToken = Math.random().toString(36).substring(2, 15);
    const publicId = Math.random().toString(36).substring(2, 10);

    // Create the assessment
    const assessment = await sendQuestionnaireMutation.mutateAsync({
      ...questionnaireForm,
      patient_name: patient?.name,
      status: "sent",
      sent_date: new Date().toISOString(),
      access_token: accessToken,
      public_id: publicId
    });

    // Map assessment types to their PDF links
    const assessmentLinks = {
      'vanderbilt_teacher': 'https://www.caringpediatrics.org/storage/app/media/forms/cpp-08-vanderbilt-initial-teacherinformant.pdf',
      'vanderbilt_parent': 'https://www.caringpediatrics.org/storage/app/media/forms/cpp-06-vanderbilt-initial-parentinformant.pdf',
      'conners_teacher': 'https://www.denverhealthmedicalplan.org/sites/default/files/2022-11/ATTACHMENT%20D%20conners%20teacher%20scale.pdf',
      'conners_parent': 'https://www.touchpointpediatrics.com/wp-content/uploads/2020/03/Conners_Parent_Rating.pdf',
      'snap_iv': 'https://www.shared-care.ca/files/Scoring_for_SNAP_IV_Guide_26-item.pdf'
    };
    const assessmentUrl = assessmentLinks[questionnaireForm.assessment_type] || '';
    
    const user = await base44.auth.me();

    // Send via email
    if (questionnaireForm.delivery_method === 'email' || questionnaireForm.delivery_method === 'both') {
      await base44.integrations.Core.SendEmail({
        to: questionnaireForm.recipient_email,
        subject: `ADHD Assessment Request for ${patient?.name}`,
        body: `
Dear ${questionnaireForm.recipient_name || 'Guardian'},

You have been requested to complete an ADHD assessment for ${patient?.name}.

Assessment Type: ${questionnaireForm.assessment_type?.replace(/_/g, ' ').toUpperCase()}

Please click the link below to complete the assessment:
${assessmentUrl}

Once completed, please return the filled assessment form to: ${user.email}

This assessment is an important part of the care process. Please complete it at your earliest convenience.

Thank you,
ADHD Care Management System
        `
      });
    }

    // Send via SMS
    if (questionnaireForm.delivery_method === 'sms' || questionnaireForm.delivery_method === 'both') {
      await base44.functions.invoke('sendSMS', {
        to: questionnaireForm.recipient_phone,
        message: `ADHD Assessment Request for ${patient?.name}

Assessment Type: ${questionnaireForm.assessment_type?.replace(/_/g, ' ').toUpperCase()}

Complete the assessment here: ${assessmentUrl}

Return completed form to: ${user.email}

Thank you,
ADHD Care Management System`
      });
    }

    const deliveryDesc = questionnaireForm.delivery_method === 'both' 
      ? `Email sent to ${questionnaireForm.recipient_email} and SMS sent to ${questionnaireForm.recipient_phone}`
      : questionnaireForm.delivery_method === 'sms'
      ? `SMS sent to ${questionnaireForm.recipient_phone}`
      : `Email sent to ${questionnaireForm.recipient_email}`;

    toast.success('Assessment sent successfully!', {
      description: deliveryDesc
    });
    
    logAudit({
      action: 'send_assessment',
      patientId: questionnaireForm.patient_id,
      patientName: patient?.name,
      resourceType: questionnaireForm.assessment_type,
      details: `Sent ${questionnaireForm.assessment_type} to ${questionnaireForm.recipient_role} via ${questionnaireForm.delivery_method}`
    });
  };

  const handlePatientSelect = (patientId, form = 'questionnaire') => {
    const patient = patients.find(p => p.id === patientId);
    if (!patient) return;

    if (form === 'questionnaire') {
      const role = questionnaireForm.recipient_role;
      setQuestionnaireForm({
        ...questionnaireForm,
        patient_id: patientId,
        recipient_email: role === 'parent' ? patient.parent_email : 
                         role === 'teacher' ? patient.teacher_email : '',
        recipient_name: role === 'parent' ? patient.parent_name : 
                        role === 'teacher' ? patient.teacher_name : ''
      });
    } else if (form === 'document') {
      setDocumentForm({
        ...documentForm,
        patient_id: patientId,
        recipient_email: patient.parent_email || '',
        recipient_phone: ''
      });
    }
  };

  const handleRoleChange = (role) => {
    if (questionnaireForm.patient_id) {
      const patient = patients.find(p => p.id === questionnaireForm.patient_id);
      if (patient) {
        setQuestionnaireForm({
          ...questionnaireForm,
          recipient_role: role,
          recipient_email: role === 'parent' ? patient.parent_email : 
                           role === 'teacher' ? patient.teacher_email : '',
          recipient_name: role === 'parent' ? patient.parent_name : 
                          role === 'teacher' ? patient.teacher_name : ''
        });
      } else {
        setQuestionnaireForm({
          ...questionnaireForm,
          recipient_role: role
        });
      }
    } else {
      setQuestionnaireForm({
        ...questionnaireForm,
        recipient_role: role
      });
    }
  };

  const handleResendAssessment = async (assessment) => {
    try {
      // If assessment doesn't have public_id, generate and update it
      let publicId = assessment.public_id;
      if (!publicId) {
        publicId = Math.random().toString(36).substring(2, 10);
        await base44.entities.Assessment.update(assessment.id, { public_id: publicId });
      }

      // Map assessment types to their PDF links
      const assessmentLinks = {
        'vanderbilt_teacher': 'https://www.caringpediatrics.org/storage/app/media/forms/cpp-08-vanderbilt-initial-teacherinformant.pdf',
        'vanderbilt_parent': 'https://www.caringpediatrics.org/storage/app/media/forms/cpp-06-vanderbilt-initial-parentinformant.pdf',
        'conners_teacher': 'https://www.denverhealthmedicalplan.org/sites/default/files/2022-11/ATTACHMENT%20D%20conners%20teacher%20scale.pdf',
        'conners_parent': 'https://www.touchpointpediatrics.com/wp-content/uploads/2020/03/Conners_Parent_Rating.pdf',
        'snap_iv': 'https://www.shared-care.ca/files/Scoring_for_SNAP_IV_Guide_26-item.pdf'
      };
      const assessmentUrl = assessmentLinks[assessment.assessment_type] || '';

      const user = await base44.auth.me();
      
      await base44.integrations.Core.SendEmail({
        to: assessment.recipient_email,
        subject: `ADHD Assessment Request for ${assessment.patient_name}`,
        body: `
  Dear ${assessment.recipient_name || 'Guardian'},

  You have been requested to complete an ADHD assessment for ${assessment.patient_name}.

  Assessment Type: ${assessment.assessment_type?.replace(/_/g, ' ').toUpperCase()}

  Please click the link below to complete the assessment:
  ${assessmentUrl}

  Once completed, please return the filled assessment form to: ${user.email}

  This assessment is an important part of the care process. Please complete it at your earliest convenience.

  Thank you,
  ADHD Care Management System
        `
      });

      toast.success('Assessment resent successfully!', {
        description: `Email sent to ${assessment.recipient_email}`
      });

      setShowPendingAssessments(false);
    } catch (error) {
      toast.error('Failed to resend assessment', {
        description: error.message
      });
    }
  };

  const generateAppointmentPrep = (patient) => {
    const metrics = getPatientMetrics(patient.id);
    const recentSymptoms = symptomLogs
      .filter(s => s.patient_id === patient.id)
      .slice(0, 7);
    
    return {
      patient,
      metrics,
      recentSymptoms,
      changes: [
        metrics.avgRating < 5 ? "Symptom ratings declining" : "Symptom ratings stable",
        metrics.adherenceRate < 80 ? "Medication adherence needs attention" : "Good medication adherence",
        metrics.sideEffectsCount > 3 ? "Multiple side effects reported" : "Minimal side effects"
      ]
    };
  };

  const handleExportSummary = (patient) => {
    try {
      const doc = new jsPDF();
      const metrics = getPatientMetrics(patient.id);
      const prepData = generateAppointmentPrep(patient);
      
      // Title
      doc.setFontSize(20);
      doc.text('Appointment Prep Summary', 20, 20);
      
      // Patient Info
      doc.setFontSize(12);
      doc.text(`Patient: ${patient.name}`, 20, 35);
      doc.text(`Age: ${patient.age || 'N/A'}`, 20, 42);
      doc.text(`Date: ${format(new Date(), 'MMM d, yyyy')}`, 20, 49);
      
      // Changes Since Last Visit
      doc.setFontSize(14);
      doc.text('Changes Since Last Visit:', 20, 65);
      doc.setFontSize(11);
      let y = 75;
      prepData.changes.forEach((change) => {
        doc.text(`• ${change}`, 25, y);
        y += 7;
      });
      
      // Metrics
      y += 10;
      doc.setFontSize(14);
      doc.text('Current Metrics:', 20, y);
      y += 10;
      doc.setFontSize(11);
      doc.text(`Average Symptom Rating: ${metrics.avgRating}/10`, 25, y);
      y += 7;
      doc.text(`Medication Adherence: ${metrics.adherenceRate}%`, 25, y);
      y += 7;
      doc.text(`Side Effects Reported: ${metrics.sideEffectsCount}`, 25, y);
      y += 7;
      doc.text(`Homework Completed: ${metrics.completedHomework}/${metrics.totalHomework}`, 25, y);
      y += 7;
      doc.text(`Recent Symptom Logs: ${metrics.recentSymptomLogs}`, 25, y);
      
      // Save the PDF
      const fileName = `${patient.name.replace(/\s+/g, '_')}_Appointment_Prep_${format(new Date(), 'yyyy-MM-dd')}.pdf`;
      doc.save(fileName);
      
      toast.success('Summary exported successfully!');
    } catch (error) {
      toast.error('Failed to export summary', {
        description: error.message
      });
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-slate-800">Clinician Dashboard</h1>
          <p className="text-slate-500 mt-1">Monitor patient progress and manage care</p>
        </div>
        <div className="flex gap-2 items-start">
          <Card className="bg-slate-50 border-slate-200">
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                {notificationsEnabled ? (
                  <Bell className="w-4 h-4 text-violet-600" />
                ) : (
                  <BellOff className="w-4 h-4 text-slate-400" />
                )}
                <div className="flex flex-col gap-1">
                  <Label htmlFor="notifications" className="text-sm font-medium cursor-pointer">
                    Notifications
                  </Label>
                  <p className="text-xs text-slate-500">
                    {notificationsEnabled ? 'Enabled' : 'Disabled'}
                  </p>
                </div>
                <Switch
                  id="notifications"
                  checked={notificationsEnabled}
                  onCheckedChange={handleNotificationToggle}
                />
              </div>
            </CardContent>
          </Card>
          <Button 
            onClick={() => checkSubscription() && setShowSendQuestionnaire(true)}
            className="bg-violet-600 hover:bg-violet-700"
          >
            <Send className="w-4 h-4 mr-2" />
            Send Assessment
          </Button>
          <Button 
            onClick={() => checkSubscription() && setShowDocumentShare(true)}
            variant="outline"
          >
            <Upload className="w-4 h-4 mr-2" />
            Share Document
          </Button>
          <Button 
            onClick={() => setShowInviteTeacher(true)}
            variant="outline"
          >
            <Users className="w-4 h-4 mr-2" />
            Invite Teacher
          </Button>
        </div>
      </div>

      {/* Stats Overview */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card 
          className="cursor-pointer hover:shadow-lg transition-all"
          onClick={() => checkSubscription() && setShowAddPatient(true)}
        >
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-slate-500">Total Patients</p>
                <p className="text-3xl font-bold text-slate-800">{patients.length}</p>
              </div>
              <div className="w-12 h-12 rounded-xl bg-violet-50 flex items-center justify-center">
                <Users className="w-6 h-6 text-violet-600" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card 
          className="cursor-pointer hover:shadow-lg transition-all"
          onClick={() => checkSubscription() && setFilterType("alerts")}
        >
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-slate-500">Alerts</p>
                <p className="text-3xl font-bold text-slate-800">
                  {alertCount}
                </p>
              </div>
              <div className="w-12 h-12 rounded-xl bg-rose-50 flex items-center justify-center">
                <AlertCircle className="w-6 h-6 text-rose-600" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card 
          className="cursor-pointer hover:shadow-lg transition-all"
          onClick={() => checkSubscription() && setShowPendingAssessments(true)}
        >
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-slate-500">Pending Assessments</p>
                <p className="text-3xl font-bold text-slate-800">
                  {pendingAssessmentCount}
                </p>
              </div>
              <div className="w-12 h-12 rounded-xl bg-amber-50 flex items-center justify-center">
                <FileText className="w-6 h-6 text-amber-600" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card 
          className="cursor-pointer hover:shadow-lg transition-all"
          onClick={() => checkSubscription() && setShowReports(true)}
        >
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-slate-500">Reports</p>
                <p className="text-3xl font-bold text-slate-800">{assessmentResponses.length}</p>
              </div>
              <div className="w-12 h-12 rounded-xl bg-blue-50 flex items-center justify-center">
                <TrendingUp className="w-6 h-6 text-blue-600" />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Search and Filter */}
      <Card>
        <CardContent className="p-4">
          <div className="flex flex-col md:flex-row gap-4">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-slate-400" />
              <Input
                placeholder="Search patients..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10"
              />
            </div>
            <Select value={filterType} onValueChange={setFilterType}>
              <SelectTrigger className="w-full md:w-48">
                <Filter className="w-4 h-4 mr-2" />
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Patients</SelectItem>
                <SelectItem value="alerts">With Alerts</SelectItem>
                <SelectItem value="flagged">Flagged Symptoms</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {/* Patient List/Details View */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Patient List */}
        <div className="lg:col-span-1 space-y-3">
          <h3 className="font-semibold text-slate-800">Patients ({filteredPatients.length})</h3>
          <div className="space-y-2 max-h-[600px] overflow-y-auto">
            {filteredPatients.map((patient) => {
              const metrics = getPatientMetrics(patient.id);
              return (
                <motion.div
                  key={patient.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                >
                  <Card 
                    className={`cursor-pointer transition-all hover:shadow-md ${
                      selectedPatient?.id === patient.id ? 'ring-2 ring-violet-500' : ''
                    }`}
                    onClick={() => {
                      setSelectedPatient(patient);
                      logAudit({
                        action: 'view_patient',
                        patientId: patient.id,
                        patientName: patient.name,
                        details: 'Viewed patient record in clinician dashboard'
                      });
                    }}
                  >
                    <CardContent className="p-4">
                      <div className="flex items-start justify-between">
                        <div>
                          <div className="flex items-center gap-2">
                            <h4 className="font-semibold text-slate-800">{patient.name}</h4>
                            {metrics.hasAlerts && (
                              <Badge className="bg-rose-100 text-rose-700">
                                <AlertCircle className="w-3 h-3 mr-1" />
                                Alert
                              </Badge>
                            )}
                          </div>
                          <p className="text-xs text-slate-500 mt-1">Age: {patient.age || 'N/A'}</p>
                          <div className="flex gap-2 mt-2">
                            <Badge variant="outline" className="text-xs">
                              Rating: {metrics.avgRating}/10
                            </Badge>
                            <Badge variant="outline" className="text-xs">
                              {metrics.adherenceRate}% adherence
                            </Badge>
                          </div>
                        </div>
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelectedPatient(patient);
                            setShowAppointmentPrep(true);
                          }}
                        >
                          <FileText className="w-4 h-4" />
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                </motion.div>
              );
            })}
          </div>
        </div>

        {/* Patient Details */}
        <div className="lg:col-span-2">
          {selectedPatient ? (
            <PatientReportView 
              patient={selectedPatient}
              metrics={getPatientMetrics(selectedPatient.id)}
              symptomLogs={symptomLogs.filter(s => s.patient_id === selectedPatient.id)}
              medications={medications.filter(m => m.patient_id === selectedPatient.id)}
              medicationLogs={medicationLogs.filter(m => m.patient_id === selectedPatient.id)}
              sideEffectLogs={sideEffectLogs.filter(s => s.patient_id === selectedPatient.id)}
              homeworkTasks={homeworkTasks.filter(h => h.patient_id === selectedPatient.id)}
            />
          ) : (
            <Card>
              <CardContent className="p-12 text-center">
                <Users className="w-16 h-16 mx-auto mb-4 text-slate-300" />
                <p className="text-lg text-slate-600">Select a patient to view details</p>
              </CardContent>
            </Card>
          )}
        </div>
      </div>

      {/* Send Questionnaire Dialog */}
      <Dialog open={showSendQuestionnaire} onOpenChange={setShowSendQuestionnaire}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Send Questionnaire</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 mt-4">
            <div className="space-y-2">
              <Label>Patient</Label>
              <Select 
                value={questionnaireForm.patient_id}
                onValueChange={(v) => handlePatientSelect(v, 'questionnaire')}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select patient" />
                </SelectTrigger>
                <SelectContent>
                  {patients.map(p => (
                    <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label>Assessment Type</Label>
              <Select 
                value={questionnaireForm.assessment_type}
                onValueChange={(v) => setQuestionnaireForm({...questionnaireForm, assessment_type: v})}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select type" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="vanderbilt_parent">Vanderbilt Parent</SelectItem>
                  <SelectItem value="vanderbilt_teacher">Vanderbilt Teacher</SelectItem>
                  <SelectItem value="snap_iv">SNAP-IV</SelectItem>
                  <SelectItem value="conners_parent">Conners Parent</SelectItem>
                  <SelectItem value="conners_teacher">Conners Teacher</SelectItem>
                  <SelectItem value="custom">Custom</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label>Recipient Role</Label>
              <Select 
                value={questionnaireForm.recipient_role}
                onValueChange={handleRoleChange}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select role" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="parent">Parent</SelectItem>
                  <SelectItem value="teacher">Teacher</SelectItem>
                  <SelectItem value="clinician">Clinician</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label>Recipient Name</Label>
              <Input
                placeholder="Enter name"
                value={questionnaireForm.recipient_name}
                onChange={(e) => setQuestionnaireForm({...questionnaireForm, recipient_name: e.target.value})}
              />
            </div>

            <div className="space-y-2">
              <Label>Delivery Method</Label>
              <Select 
                value={questionnaireForm.delivery_method}
                onValueChange={(v) => setQuestionnaireForm({...questionnaireForm, delivery_method: v})}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="email">Email</SelectItem>
                  <SelectItem value="sms">Text Message</SelectItem>
                  <SelectItem value="both">Both</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {(questionnaireForm.delivery_method === 'email' || questionnaireForm.delivery_method === 'both') && (
              <div className="space-y-2">
                <Label>Recipient Email</Label>
                <Input
                  type="email"
                  placeholder="email@example.com"
                  value={questionnaireForm.recipient_email}
                  onChange={(e) => setQuestionnaireForm({...questionnaireForm, recipient_email: e.target.value})}
                />
              </div>
            )}

            {(questionnaireForm.delivery_method === 'sms' || questionnaireForm.delivery_method === 'both') && (
              <div className="space-y-2">
                <Label>Recipient Phone</Label>
                <Input
                  type="tel"
                  placeholder="+1 (555) 123-4567"
                  value={questionnaireForm.recipient_phone}
                  onChange={(e) => setQuestionnaireForm({...questionnaireForm, recipient_phone: e.target.value})}
                />
              </div>
            )}

            <Button
              onClick={handleSendQuestionnaire}
              disabled={
                !questionnaireForm.patient_id || 
                !questionnaireForm.assessment_type || 
                ((questionnaireForm.delivery_method === 'email' || questionnaireForm.delivery_method === 'both') && !questionnaireForm.recipient_email) ||
                ((questionnaireForm.delivery_method === 'sms' || questionnaireForm.delivery_method === 'both') && !questionnaireForm.recipient_phone) ||
                sendQuestionnaireMutation.isPending
              }
              className="w-full bg-violet-600 hover:bg-violet-700"
            >
              {sendQuestionnaireMutation.isPending ? "Sending..." : "Send Questionnaire"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Document Share Dialog */}
      <Dialog open={showDocumentShare} onOpenChange={setShowDocumentShare}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Share Document</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 mt-4">
            <div className="space-y-2">
              <Label>Patient</Label>
              <Select 
                value={documentForm.patient_id}
                onValueChange={(v) => handlePatientSelect(v, 'document')}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select patient" />
                </SelectTrigger>
                <SelectContent>
                  {patients.map(p => (
                    <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label>Document Type</Label>
              <Select 
                value={documentForm.document_type}
                onValueChange={(v) => setDocumentForm({...documentForm, document_type: v})}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select type" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="psychoeducation">Psychoeducation</SelectItem>
                  <SelectItem value="handout">Handout</SelectItem>
                  <SelectItem value="worksheet">Worksheet</SelectItem>
                  <SelectItem value="resource">Resource</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label>Upload Document</Label>
              <Input 
                type="file" 
                onChange={(e) => setDocumentFile(e.target.files[0])}
              />
            </div>

            <div className="space-y-2">
              <Label>Delivery Method</Label>
              <Select 
                value={documentForm.delivery_method}
                onValueChange={(v) => setDocumentForm({...documentForm, delivery_method: v})}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="email">Email</SelectItem>
                  <SelectItem value="text">Text Message</SelectItem>
                  <SelectItem value="both">Both</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {(documentForm.delivery_method === 'email' || documentForm.delivery_method === 'both') && (
              <div className="space-y-2">
                <Label>Recipient Email</Label>
                <Input
                  type="email"
                  placeholder="email@example.com"
                  value={documentForm.recipient_email}
                  onChange={(e) => setDocumentForm({...documentForm, recipient_email: e.target.value})}
                />
              </div>
            )}

            {(documentForm.delivery_method === 'text' || documentForm.delivery_method === 'both') && (
              <div className="space-y-2">
                <Label>Recipient Phone</Label>
                <Input
                  type="tel"
                  placeholder="(555) 123-4567"
                  value={documentForm.recipient_phone}
                  onChange={(e) => setDocumentForm({...documentForm, recipient_phone: e.target.value})}
                />
              </div>
            )}

            <div className="space-y-2">
              <Label>Notes (Optional)</Label>
              <Textarea 
                placeholder="Add notes about this document..." 
                value={documentForm.notes}
                onChange={(e) => setDocumentForm({...documentForm, notes: e.target.value})}
              />
            </div>

            <Button 
              className="w-full bg-violet-600 hover:bg-violet-700"
              onClick={() => {
                const patient = patients.find(p => p.id === documentForm.patient_id);
                if (!documentFile) {
                  toast.error('Please select a document to upload');
                  return;
                }
                shareDocumentMutation.mutate({
                  ...documentForm,
                  patient_name: patient?.name,
                  file: documentFile
                });
              }}
              disabled={!documentForm.patient_id || !documentForm.document_type || !documentFile || shareDocumentMutation.isPending}
            >
              {shareDocumentMutation.isPending ? "Sharing..." : "Share Document"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Pending Assessments Dialog */}
      <Dialog open={showPendingAssessments} onOpenChange={setShowPendingAssessments}>
        <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Pending Assessments</DialogTitle>
          </DialogHeader>
          <div className="space-y-3 mt-4">
            {assessments
              .filter(a => a.status === 'sent' || a.status === 'pending')
              .length === 0 ? (
              <div className="text-center py-8">
                <FileText className="w-12 h-12 mx-auto mb-3 text-slate-300" />
                <p className="text-slate-500">No pending assessments</p>
              </div>
            ) : (
              assessments
                .filter(a => a.status === 'sent' || a.status === 'pending')
                .map((assessment) => (
                  <Card key={assessment.id} className="border-slate-200">
                    <CardContent className="p-4">
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-2">
                            <h4 className="font-semibold text-slate-800">
                              {assessment.patient_name || 'Unknown Patient'}
                            </h4>
                            <Badge className="bg-amber-100 text-amber-700">
                              {assessment.status}
                            </Badge>
                          </div>
                          <div className="space-y-1 text-sm">
                            <div className="flex items-center gap-2 text-slate-600">
                              <FileText className="w-4 h-4" />
                              <span className="capitalize">
                                {assessment.assessment_type?.replace(/_/g, ' ') || 'N/A'}
                              </span>
                            </div>
                            <div className="flex items-center gap-2 text-slate-600">
                              <User className="w-4 h-4" />
                              <span>
                                Sent to: {assessment.recipient_name || assessment.recipient_email || 'N/A'}
                              </span>
                            </div>
                            <div className="flex items-center gap-2 text-slate-600">
                              <span className="capitalize">Role: {assessment.recipient_role || 'N/A'}</span>
                            </div>
                            {assessment.sent_date && (
                              <div className="flex items-center gap-2 text-slate-500">
                                <Clock className="w-4 h-4" />
                                <span>
                                  Sent: {format(parseISO(assessment.sent_date), 'MMM d, yyyy')}
                                </span>
                              </div>
                            )}
                            {assessment.due_date && (
                              <div className="flex items-center gap-2 text-slate-500">
                                <Calendar className="w-4 h-4" />
                                <span>
                                  Due: {format(parseISO(assessment.due_date), 'MMM d, yyyy')}
                                </span>
                              </div>
                            )}
                          </div>
                        </div>
                        <div className="flex flex-col gap-2">
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => handleResendAssessment(assessment)}
                            className="text-violet-600 hover:text-violet-700"
                          >
                            <Send className="w-4 h-4 mr-1" />
                            Resend
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => {
                              if (confirm('Are you sure you want to delete this assessment?')) {
                                deleteAssessmentMutation.mutate(assessment.id);
                              }
                            }}
                            className="text-rose-600 hover:text-rose-700"
                          >
                            <AlertCircle className="w-4 h-4 mr-1" />
                            Delete
                          </Button>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))
            )}
          </div>
        </DialogContent>
      </Dialog>

      {/* Reports Dialog */}
      <Dialog open={showReports} onOpenChange={setShowReports}>
        <DialogContent className="max-w-4xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Assessment Reports</DialogTitle>
          </DialogHeader>
          <div className="space-y-3 mt-4">
            {assessmentResponses.length === 0 ? (
              <div className="text-center py-8">
                <FileText className="w-12 h-12 mx-auto mb-3 text-slate-300" />
                <p className="text-slate-500">No assessment reports available</p>
              </div>
            ) : (
              assessmentResponses.map((response) => (
                <Card key={response.id} className="border-slate-200">
                  <CardContent className="p-4">
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-2">
                          <h4 className="font-semibold text-slate-800">
                            {response.patient_name || 'Unknown Patient'}
                          </h4>
                          <Badge className="bg-emerald-100 text-emerald-700">
                            Completed
                          </Badge>
                        </div>
                        <div className="space-y-1 text-sm">
                          <div className="flex items-center gap-2 text-slate-600">
                            <FileText className="w-4 h-4" />
                            <span className="capitalize">
                              {response.assessment_type?.replace(/_/g, ' ') || 'N/A'}
                            </span>
                          </div>
                          <div className="flex items-center gap-2 text-slate-600">
                            <User className="w-4 h-4" />
                            <span>
                              Completed by: {response.respondent_name || 'Anonymous'} ({response.respondent_role || 'N/A'})
                            </span>
                          </div>
                          {response.completion_date && (
                            <div className="flex items-center gap-2 text-slate-500">
                              <Clock className="w-4 h-4" />
                              <span>
                                Completed: {format(parseISO(response.completion_date), 'MMM d, yyyy h:mm a')}
                              </span>
                            </div>
                          )}
                          {response.total_score !== undefined && (
                            <div className="flex items-center gap-2 text-slate-600 font-medium mt-2">
                              <Activity className="w-4 h-4" />
                              <span>Total Score: {response.total_score}</span>
                            </div>
                          )}
                        </div>
                        {response.subscale_scores && (
                          <div className="mt-3 grid grid-cols-2 md:grid-cols-3 gap-2">
                            {Object.entries(response.subscale_scores).map(([key, value]) => (
                              <div key={key} className="bg-slate-50 rounded-lg p-2">
                                <p className="text-xs text-slate-500 capitalize">
                                  {key.replace(/_/g, ' ')}
                                </p>
                                <p className="text-sm font-semibold text-slate-700">{value}</p>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => setSelectedReport(response)}
                        className="text-violet-600 hover:text-violet-700"
                      >
                        <FileText className="w-4 h-4 mr-1" />
                        View Details
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))
            )}
          </div>
        </DialogContent>
      </Dialog>

      {/* Report Details Dialog */}
      <Dialog open={!!selectedReport} onOpenChange={() => setSelectedReport(null)}>
        <DialogContent className="max-w-4xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Assessment Details</DialogTitle>
          </DialogHeader>
          {selectedReport && (
            <div className="space-y-4 mt-4">
              <div className="bg-violet-50 rounded-xl p-4">
                <h3 className="font-semibold text-violet-900 mb-2">
                  {selectedReport.patient_name} - {selectedReport.assessment_type?.replace(/_/g, ' ').toUpperCase()}
                </h3>
                <div className="grid grid-cols-2 gap-2 text-sm">
                  <div>
                    <span className="text-violet-700">Respondent:</span>{' '}
                    <span className="text-violet-900">{selectedReport.respondent_name || 'Anonymous'}</span>
                  </div>
                  <div>
                    <span className="text-violet-700">Role:</span>{' '}
                    <span className="text-violet-900">{selectedReport.respondent_role || 'N/A'}</span>
                  </div>
                  <div>
                    <span className="text-violet-700">Completed:</span>{' '}
                    <span className="text-violet-900">
                      {selectedReport.completion_date && format(parseISO(selectedReport.completion_date), 'MMM d, yyyy h:mm a')}
                    </span>
                  </div>
                  <div>
                    <span className="text-violet-700">Total Score:</span>{' '}
                    <span className="text-violet-900 font-semibold">{selectedReport.total_score}</span>
                  </div>
                </div>
              </div>

              {selectedReport.subscale_scores && (
                <div>
                  <h4 className="font-medium text-slate-800 mb-3">Subscale Scores</h4>
                  <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                    {Object.entries(selectedReport.subscale_scores).map(([key, value]) => (
                      <div key={key} className="bg-slate-50 rounded-lg p-3 border border-slate-200">
                        <p className="text-xs text-slate-500 capitalize mb-1">
                          {key.replace(/_/g, ' ')}
                        </p>
                        <p className="text-xl font-bold text-slate-800">{value}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {selectedReport.responses && selectedReport.responses.length > 0 && (
                <div>
                  <h4 className="font-medium text-slate-800 mb-3">Individual Responses</h4>
                  <div className="space-y-2 max-h-96 overflow-y-auto">
                    {selectedReport.responses.map((resp, idx) => (
                      <div key={idx} className="bg-white border border-slate-200 rounded-lg p-3">
                        <p className="text-sm text-slate-700 mb-1">{resp.question_text}</p>
                        <div className="flex items-center gap-2">
                          <Badge variant="outline" className="text-xs">
                            Score: {resp.answer}
                          </Badge>
                          {resp.answer_text && (
                            <span className="text-xs text-slate-500">({resp.answer_text})</span>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {selectedReport.notes && (
                <div>
                  <h4 className="font-medium text-slate-800 mb-2">Notes</h4>
                  <div className="bg-slate-50 rounded-lg p-3 text-sm text-slate-700">
                    {selectedReport.notes}
                  </div>
                </div>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Add Patient Modal */}
      <AddPatientModal
        open={showAddPatient}
        onOpenChange={setShowAddPatient}
        onPatientAdded={(data) => addPatientMutation.mutate(data)}
      />

      {/* Appointment Prep Dialog */}
      <Dialog open={showAppointmentPrep} onOpenChange={setShowAppointmentPrep}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Appointment Prep Summary</DialogTitle>
          </DialogHeader>
          {selectedPatient && (
            <div className="space-y-4 mt-4">
              <div>
                <h3 className="font-semibold text-lg">{selectedPatient.name}</h3>
                <p className="text-sm text-slate-500">Age: {selectedPatient.age || 'N/A'}</p>
              </div>

              <div className="space-y-3">
                <h4 className="font-medium text-slate-700">Changes Since Last Visit</h4>
                {generateAppointmentPrep(selectedPatient).changes.map((change, idx) => (
                  <div key={idx} className="flex items-start gap-2 text-sm">
                    <div className="w-1.5 h-1.5 rounded-full bg-violet-500 mt-1.5" />
                    <p className="text-slate-600">{change}</p>
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="p-4 bg-slate-50 rounded-lg">
                  <p className="text-xs text-slate-500">Avg Symptom Rating</p>
                  <p className="text-2xl font-bold text-slate-800">
                    {getPatientMetrics(selectedPatient.id).avgRating}/10
                  </p>
                </div>
                <div className="p-4 bg-slate-50 rounded-lg">
                  <p className="text-xs text-slate-500">Med Adherence</p>
                  <p className="text-2xl font-bold text-slate-800">
                    {getPatientMetrics(selectedPatient.id).adherenceRate}%
                  </p>
                </div>
                <div className="p-4 bg-slate-50 rounded-lg">
                  <p className="text-xs text-slate-500">Side Effects</p>
                  <p className="text-2xl font-bold text-slate-800">
                    {getPatientMetrics(selectedPatient.id).sideEffectsCount}
                  </p>
                </div>
                <div className="p-4 bg-slate-50 rounded-lg">
                  <p className="text-xs text-slate-500">Homework Done</p>
                  <p className="text-2xl font-bold text-slate-800">
                    {getPatientMetrics(selectedPatient.id).completedHomework}/{getPatientMetrics(selectedPatient.id).totalHomework}
                  </p>
                </div>
              </div>

              <Button 
                className="w-full" 
                variant="outline"
                onClick={() => handleExportSummary(selectedPatient)}
              >
                <Download className="w-4 h-4 mr-2" />
                Export Summary
              </Button>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Invite Teacher Dialog */}
      <Dialog open={showInviteTeacher} onOpenChange={setShowInviteTeacher}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Invite Teacher</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 mt-4">
            <p className="text-sm text-slate-600">
              Send a free invitation to a teacher. They'll get full access to the teacher dashboard at no cost.
            </p>
            <div className="space-y-2">
              <Label>Teacher's Email</Label>
              <Input
                type="email"
                placeholder="teacher@school.com"
                value={teacherEmail}
                onChange={(e) => setTeacherEmail(e.target.value)}
              />
            </div>
            <Button
              onClick={() => inviteTeacherMutation.mutate(teacherEmail)}
              disabled={!teacherEmail || inviteTeacherMutation.isPending}
              className="w-full bg-violet-600 hover:bg-violet-700"
            >
              {inviteTeacherMutation.isPending ? "Sending..." : "Send Invitation"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}