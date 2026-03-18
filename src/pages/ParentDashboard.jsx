import { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Link, useNavigate } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { motion } from "framer-motion";
import SubscriptionGuard from "@/components/utils/SubscriptionGuard";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import StatsCard from "@/components/ui/StatsCard";
import QuickLogModal from "@/components/parent-dashboard/QuickLogModal";
import StrategyLibrary from "@/components/parent-dashboard/StrategyLibrary";
import ReportGenerator from "@/components/parent-dashboard/ReportGenerator";
import RewardsManager from "@/components/parent-dashboard/RewardsManager";
import { logAudit } from "@/components/utils/auditLog";
import { toast } from "sonner";
import { 
  Activity, 
  Pill, 
  AlertTriangle, 
  ClipboardList,
  TrendingUp,
  Users,
  BookOpen,
  FileText,
  Plus,
  Minus,
  Calendar,
  Clock,
  ArrowRight,
  Trash2,
  Eye,
  Trophy,
  ChevronDown,
  Send,
  CheckSquare
} from "lucide-react";
import { format, isToday, parseISO } from "date-fns";
import NotificationBell from "@/components/parent-dashboard/NotificationBell";

export default function ParentDashboard() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [user, setUser] = useState(null);
  const [showQuickLog, setShowQuickLog] = useState(false);
  const [showStrategies, setShowStrategies] = useState(false);
  const [showReports, setShowReports] = useState(false);
  const [showAddChild, setShowAddChild] = useState(false);
  const [showDeleteChild, setShowDeleteChild] = useState(false);
  const [showRewards, setShowRewards] = useState(false);
  const [selectedAssessment, setSelectedAssessment] = useState(null);
  const [selectedSideEffect, setSelectedSideEffect] = useState(null);
  const [expandedDates, setExpandedDates] = useState({});
  const [childName, setChildName] = useState("");
  const [medicationName, setMedicationName] = useState("");
  const [medicationDosage, setMedicationDosage] = useState("");
  const [medicationFrequency, setMedicationFrequency] = useState("once_daily");
  const [medicationTime, setMedicationTime] = useState("08:00");
  const [medicationTime2, setMedicationTime2] = useState("14:00");
  const [medicationStatus, setMedicationStatus] = useState("");
  const [showInviteTeacher, setShowInviteTeacher] = useState(false);
  const [teacherEmail, setTeacherEmail] = useState("");
  const [selectedChildForTeacher, setSelectedChildForTeacher] = useState("");
  const [showSendAssessment, setShowSendAssessment] = useState(false);
  const [assessmentType, setAssessmentType] = useState("");
  const [assessmentEmail, setAssessmentEmail] = useState("");
  const [assessmentPhone, setAssessmentPhone] = useState("");
  const [childUserEmail, setChildUserEmail] = useState("");
  const [showInviteChild, setShowInviteChild] = useState(false);
  const [inviteChildEmail, setInviteChildEmail] = useState("");
  const [childUsername, setChildUsername] = useState("");
  const [childPassword, setChildPassword] = useState("");
  const [useUsername, setUseUsername] = useState(false);
  const [resendConfirmation, setResendConfirmation] = useState(null);

  const commonMedications = {
    "Adderall": ["5mg", "10mg", "15mg", "20mg", "25mg", "30mg"],
    "Ritalin": ["5mg", "10mg", "20mg"],
    "Concerta": ["18mg", "27mg", "36mg", "54mg"],
    "Vyvanse": ["10mg", "20mg", "30mg", "40mg", "50mg", "60mg", "70mg"],
    "Strattera": ["10mg", "18mg", "25mg", "40mg", "60mg", "80mg", "100mg"],
    "Focalin": ["2.5mg", "5mg", "10mg", "15mg", "20mg", "30mg"],
    "Intuniv": ["1mg", "2mg", "3mg", "4mg"],
    "Quillivant XR": ["5mg/mL"],
    "Other": []
  };

  const availableDosages = medicationName && medicationName !== "Other" 
    ? commonMedications[medicationName] || [] 
    : [];

  useEffect(() => {
    base44.auth.me().then(setUser).catch(() => {});
  }, []);

  const { data: patients = [] } = useQuery({
    queryKey: ['patients'],
    queryFn: () => base44.entities.Patient.list()
  });

  const { data: symptomLogs = [] } = useQuery({
    queryKey: ['symptomLogs'],
    queryFn: () => base44.entities.SymptomLog.list('-created_date', 30)
  });

  const { data: medications = [] } = useQuery({
    queryKey: ['medications', patients.map(p => p.id).sort().join(',')],
    queryFn: async () => {
      if (patients.length === 0) return [];
      const allMedications = await base44.entities.Medication.filter({ is_active: true });
      const patientIds = patients.map(p => p.id);
      return allMedications.filter(med => patientIds.includes(med.patient_id));
    }
  });

  const { data: medicationLogs = [] } = useQuery({
    queryKey: ['medicationLogs', format(new Date(), 'yyyy-MM-dd')],
    queryFn: () => base44.entities.MedicationLog.filter({ date: format(new Date(), 'yyyy-MM-dd') })
  });

  const { data: sideEffectLogs = [] } = useQuery({
    queryKey: ['sideEffectLogs'],
    queryFn: () => base44.entities.SideEffectLog.list('-created_date', 10)
  });

  const { data: assessments = [] } = useQuery({
    queryKey: ['assessments'],
    queryFn: () => base44.entities.Assessment.list('-created_date', 10)
  });

  const { data: homeworkTasks = [] } = useQuery({
    queryKey: ['homeworkTasks'],
    queryFn: async () => {
      if (patients.length === 0) return [];
      const allTasks = await base44.entities.HomeworkTask.list('-created_date', 20);
      const patientIds = patients.map(p => p.id);
      return allTasks.filter(task => patientIds.includes(task.patient_id));
    },
    enabled: patients.length > 0,
    refetchInterval: 10000
  });

  const { data: subscriptions = [] } = useQuery({
    queryKey: ['subscriptions', user?.email],
    queryFn: async () => {
      if (!user) return [];
      const subs = await base44.entities.Subscription.filter({ user_email: user.email });
      console.log('Subscriptions found:', subs);
      return subs;
    },
    enabled: !!user
  });

  // Calculate total scheduled doses for today
  const totalScheduledDoses = medications.reduce((total, med) => {
    // Only count fixed-schedule medications (not as_needed)
    if (med.frequency === 'as_needed') return total;
    return total + (med.scheduled_times?.length || 1);
  }, 0);

  // Count doses actually taken today
  const dosesTaken = medicationLogs.filter(l => l.status === 'taken').length;

  const adherenceRate = totalScheduledDoses > 0
    ? Math.min(100, Math.round((dosesTaken / totalScheduledDoses) * 100))
    : 0;

  const recentSymptomLogs = symptomLogs.slice(0, 5);
  const pendingAssessments = assessments.filter(a => a.status === 'pending' || a.status === 'sent');

  const checkSubscriptionLimit = () => {
    const activeSub = subscriptions.find(s => {
      const isActiveStatus = s.status === 'active' || s.status === 'trialing';
      const isNotExpired = !s.current_period_end || new Date(s.current_period_end) > new Date();
      return isActiveStatus && isNotExpired;
    });
    
    if (!activeSub) {
      toast.error("No active subscription found. Please subscribe to add children.");
      navigate(createPageUrl("Pricing"));
      return false;
    }

    // Check if parent_plus_one plan (limited to 1 child)
    if (activeSub.plan_name === 'parent_plus_one') {
      if (patients.length >= 1) {
        toast.error("Your current plan allows only 1 child. Please upgrade to add more children.");
        navigate(createPageUrl("SubscriptionManagement"));
        return false;
      }
    }
    
    // All other plans (family, family_yearly, clinician) allow unlimited
    return true;
  };

  const addChildMutation = useMutation({
    mutationFn: async (data) => {
      const currentUser = await base44.auth.me();
      
      // Look up user by email if provided
      let userId = null;
      if (data.childUserEmail) {
        try {
          const users = await base44.entities.User.list();
          const foundUser = users.find(u => u.email === data.childUserEmail);
          if (foundUser) {
            userId = foundUser.id;
            // Update user data to link this patient
            await base44.asServiceRole.entities.User.update(foundUser.id, {
              data: {
                ...foundUser.data,
                childPatientIds: [...(foundUser.data?.childPatientIds || []), 'pending']
              }
            });
          }
        } catch (error) {
          console.error("Error finding user:", error);
        }
      }

      const patient = await base44.entities.Patient.create({ 
        name: data.childName,
        parent_email: currentUser.email,
        parent_name: currentUser.full_name || currentUser.email,
        teacher_name: data.teacherName || "",
        teacher_email: data.teacherEmail ? data.teacherEmail.toLowerCase() : "",
        user_id: userId
      });
      
      logAudit({
        action: 'update_patient',
        patientId: patient.id,
        patientName: patient.name,
        details: 'Parent added new child profile'
      });
      
      if (data.medicationName && data.medicationDosage) {
        const scheduledTimes = data.medicationFrequency === "twice_daily"
          ? [data.medicationTime, data.medicationTime2]
          : [data.medicationTime];

        const medication = await base44.entities.Medication.create({
          patient_id: patient.id,
          name: data.medicationName,
          dosage: data.medicationDosage,
          frequency: data.medicationFrequency,
          scheduled_times: scheduledTimes,
          is_active: true
        });
        
        // Create medication log if status is selected
        if (data.medicationStatus && data.medicationStatus !== "not applicable") {
          const log = await base44.entities.MedicationLog.create({
            medication_id: medication.id,
            patient_id: patient.id,
            medication_name: data.medicationName,
            date: format(new Date(), 'yyyy-MM-dd'),
            status: data.medicationStatus === "given" ? "taken" : "missed",
            taken_time: data.medicationStatus === "given" ? new Date().toISOString() : null,
            logged_by: 'parent'
          });
          
          // Notify child if they have a linked account
          if (data.medicationStatus === "given" && patient.child_user_email) {
            try {
              await base44.entities.Notification.create({
                parent_email: patient.child_user_email,
                patient_id: patient.id,
                patient_name: patient.name,
                type: 'general',
                title: 'Medication Logged',
                message: `Your parent logged that you took ${data.medicationName} (${data.medicationDosage})`,
                is_read: false
              });
            } catch (error) {
              console.error('Failed to notify child:', error);
            }
          }
        }
      }
      // Update user with actual patient ID
      if (userId) {
        try {
          const users = await base44.entities.User.list();
          const foundUser = users.find(u => u.id === userId);
          if (foundUser) {
            const patientIds = (foundUser.data?.childPatientIds || []).filter(id => id !== 'pending');
            patientIds.push(patient.id);
            await base44.asServiceRole.entities.User.update(userId, {
              data: {
                ...foundUser.data,
                childPatientIds: patientIds
              }
            });
          }
        } catch (error) {
          console.error("Error updating user with patient ID:", error);
        }
      }

      return patient;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['patients'] });
      queryClient.invalidateQueries({ queryKey: ['medications'] });
      queryClient.invalidateQueries({ queryKey: ['medicationLogs'] });
      setShowAddChild(false);
      setChildName("");
      setMedicationName("");
      setMedicationDosage("");
      setMedicationFrequency("once_daily");
      setMedicationTime("08:00");
      setMedicationTime2("14:00");
      setMedicationStatus("");
      setChildUserEmail("");
    },
    onError: (error) => {
      console.error("Failed to add child:", error);
      alert("Failed to add child: " + error.message);
    }
  });

  const handleAddChild = () => {
    if (childName) {
      if (!checkSubscriptionLimit()) {
        return;
      }
      addChildMutation.mutate({ 
        childName, 
        medicationName, 
        medicationDosage,
        medicationFrequency,
        medicationTime,
        medicationTime2,
        medicationStatus,
        teacherName: user?.data?.teacherName || "",
        teacherEmail: user?.data?.teacherEmail || "",
        childUserEmail
      });
    }
  };

  const inviteChildMutation = useMutation({
    mutationFn: async (email) => {
      await base44.users.inviteUser(email, "user");
      return { email };
    },
    onSuccess: () => {
      toast.success("Invitation sent! The child can now create an account and access the child dashboard.");
      setShowInviteChild(false);
      setInviteChildEmail("");
    },
    onError: (error) => {
      toast.error("Failed to send invitation: " + error.message);
    }
  });

  const createChildUserMutation = useMutation({
    mutationFn: async ({ username, password }) => {
      const response = await base44.functions.invoke('createChildUser', { 
        username, 
        password 
      });
      return response.data;
    },
    onSuccess: (data) => {
      toast.success(`User account created! Username: ${data.username}`);
      setShowInviteChild(false);
      setChildUsername("");
      setChildPassword("");
      setUseUsername(false);
    },
    onError: (error) => {
      toast.error("Failed to create user: " + (error.response?.data?.error || error.message));
    }
  });

  const deleteAssessmentMutation = useMutation({
    mutationFn: (id) => base44.entities.Assessment.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['assessments'] });
    }
  });

  const deletePatientMutation = useMutation({
    mutationFn: (id) => base44.entities.Patient.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['patients'] });
      queryClient.invalidateQueries({ queryKey: ['medications'] });
    }
  });

  const inviteTeacherMutation = useMutation({
    mutationFn: async ({ email, childName }) => {
      const response = await base44.functions.invoke('inviteTeacher', {
        teacherEmail: email,
        childName: childName
      });
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['patients'] });
      toast.success("Teacher invitation sent successfully");
      setShowInviteTeacher(false);
      setTeacherEmail("");
      setSelectedChildForTeacher("");
    },
    onError: (error) => {
      const errorMsg = error.response?.data?.error || error.message || "Failed to send invitation";
      toast.error(errorMsg);
    }
  });

  const sendAssessmentMutation = useMutation({
    mutationFn: async ({ assessmentType, email, phone, patientName }) => {
      const currentUser = await base44.auth.me();
      
      const assessment = await base44.entities.Assessment.create({
        patient_name: patientName,
        assessment_type: assessmentType,
        recipient_email: email,
        recipient_phone: phone,
        recipient_role: "teacher",
        status: "sent",
        sent_date: new Date().toISOString()
      });

      // Map assessment types to their PDF links
      const assessmentLinks = {
        'vanderbilt_teacher': 'https://www.caringpediatrics.org/storage/app/media/forms/cpp-08-vanderbilt-initial-teacherinformant.pdf',
        'vanderbilt_parent': 'https://www.caringpediatrics.org/storage/app/media/forms/cpp-06-vanderbilt-initial-parentinformant.pdf',
        'vanderbilt_parent_followup': 'https://www.caringpediatrics.org/storage/app/media/forms/cpp-07-vanderbilt-followup-parentinformant.pdf',
        'vanderbilt_teacher_followup': 'https://www.caringpediatrics.org/storage/app/media/forms/cpp-09-vanderbilt-followup-teacherinformant.pdf',
        'conners_teacher': 'https://www.denverhealthmedicalplan.org/sites/default/files/2022-11/ATTACHMENT%20D%20conners%20teacher%20scale.pdf',
        'conners_parent': 'https://www.denverhealthmedicalplan.org/sites/default/files/2022-11/ATTACHMENT%20C%20conners%20parent%20scale.pdf',
        'snap_iv': 'https://www.shared-care.ca/files/Scoring_for_SNAP_IV_Guide_26-item.pdf'
      };

      const assessmentTypeFormatted = assessmentType.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase());
      const assessmentLink = assessmentLinks[assessmentType] || '';
      
      const messageBody = `Hello,

You have been requested to complete a ${assessmentTypeFormatted} assessment for ${patientName}.

Click the link below to access the assessment form:
${assessmentLink}

This assessment typically takes no more than 5-7 minutes to complete. Your input is valuable in helping us understand ${patientName}'s needs.

📧 TO RETURN YOUR COMPLETED ASSESSMENT:
Please email the completed form to: ${currentUser.email}
(Click here to email: mailto:${currentUser.email}?subject=Completed Assessment for ${patientName})

Thank you for your time and participation.

Best regards,
${currentUser.full_name || 'ADHD Care Team'}
${currentUser.email}`;

      let emailSent = false;
      let smsSent = false;
      
      // Send email if provided
      if (email) {
        try {
          await base44.functions.invoke('sendAssessmentEmail', {
            to: email,
            subject: `Assessment Request: ${assessmentTypeFormatted} for ${patientName}`,
            body: messageBody.trim(),
            replyTo: currentUser.email,
            patientName: patientName
          });
          emailSent = true;
        } catch (error) {
          console.error('Failed to send email:', error);
        }
      }
      
      // Send SMS if phone provided
      if (phone) {
        try {
          let formattedPhone = phone.replace(/\D/g, '');
          if (formattedPhone.length === 10) {
            formattedPhone = '+1' + formattedPhone;
          } else if (formattedPhone.length === 11 && formattedPhone.startsWith('1')) {
            formattedPhone = '+' + formattedPhone;
          } else if (!formattedPhone.startsWith('+')) {
            formattedPhone = '+' + formattedPhone;
          }
          
          const smsMessage = `ADHD Assessment Request for ${patientName}.\n\nPlease complete the ${assessmentTypeFormatted} assessment. It takes 5-7 minutes.\n\nLink: ${assessmentLink}`;
          
          await base44.functions.invoke('sendSMS', {
            to: formattedPhone,
            message: smsMessage
          });
          smsSent = true;
        } catch (error) {
          console.error('Failed to send SMS:', error);
        }
      }

      return { assessment, emailSent, smsSent };
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['assessments'] });
      const sentVia = [data.emailSent && 'email', data.smsSent && 'SMS'].filter(Boolean).join(' and ');
      toast.success(`Assessment sent successfully via ${sentVia || 'link'}`);
      setShowSendAssessment(false);
      setAssessmentType("");
      setAssessmentEmail("");
      setAssessmentPhone("");
    },
    onError: (error) => {
      toast.error("Failed to send assessment: " + error.message);
    }
  });

  const resendAssessmentMutation = useMutation({
    mutationFn: async (assessment) => {
      const currentUser = await base44.auth.me();
      
      // Update assessment with new sent date
      await base44.entities.Assessment.update(assessment.id, {
        sent_date: new Date().toISOString(),
        status: "sent"
      });

      // Map assessment types to their PDF links
      const assessmentLinks = {
        'vanderbilt_teacher': 'https://www.caringpediatrics.org/storage/app/media/forms/cpp-08-vanderbilt-initial-teacherinformant.pdf',
        'vanderbilt_parent': 'https://www.caringpediatrics.org/storage/app/media/forms/cpp-06-vanderbilt-initial-parentinformant.pdf',
        'vanderbilt_parent_followup': 'https://www.caringpediatrics.org/storage/app/media/forms/cpp-07-vanderbilt-followup-parentinformant.pdf',
        'vanderbilt_teacher_followup': 'https://www.caringpediatrics.org/storage/app/media/forms/cpp-09-vanderbilt-followup-teacherinformant.pdf',
        'conners_teacher': 'https://www.denverhealthmedicalplan.org/sites/default/files/2022-11/ATTACHMENT%20D%20conners%20teacher%20scale.pdf',
        'conners_parent': 'https://www.denverhealthmedicalplan.org/sites/default/files/2022-11/ATTACHMENT%20C%20conners%20parent%20scale.pdf',
        'snap_iv': 'https://www.shared-care.ca/files/Scoring_for_SNAP_IV_Guide_26-item.pdf'
      };

      const assessmentTypeFormatted = assessment.assessment_type.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase());
      const assessmentLink = assessmentLinks[assessment.assessment_type] || '';
      
      const messageBody = `Hello,

This is a reminder to complete the ${assessmentTypeFormatted} assessment for ${assessment.patient_name}.

Click the link below to access the assessment form:
${assessmentLink}

This assessment typically takes no more than 5-7 minutes to complete. Your input is valuable in helping us understand ${assessment.patient_name}'s needs.

📧 TO RETURN YOUR COMPLETED ASSESSMENT:
Please email the completed form to: ${currentUser.email}
(Click here to email: mailto:${currentUser.email}?subject=Completed Assessment for ${assessment.patient_name})

Thank you for your time and participation.

Best regards,
${currentUser.full_name || 'ADHD Care Team'}
${currentUser.email}`;

      // Use the custom email function with HTML formatting
      await base44.functions.invoke('sendAssessmentEmail', {
        to: assessment.recipient_email,
        subject: `Reminder: Assessment Request - ${assessmentTypeFormatted} for ${assessment.patient_name}`,
        body: messageBody.trim(),
        replyTo: currentUser.email,
        patientName: assessment.patient_name
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['assessments'] });
      toast.success("Assessment reminder sent successfully");
    },
    onError: (error) => {
      toast.error("Failed to resend assessment: " + error.message);
    }
  });

  return (
      <div className="space-y-8">
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex items-center justify-between"
      >
        <div>
          <h1 className="text-3xl font-bold text-slate-800">
            Parent Dashboard
          </h1>
          <p className="text-slate-500 mt-1">Monitor and support your child's ADHD care</p>
        </div>
        <div className="flex items-center gap-2">
          <NotificationBell userEmail={user?.email} />
          <Button 
            onClick={() => setShowQuickLog(true)}
            className="bg-violet-600 hover:bg-violet-700"
          >
            <Plus className="w-4 h-4 mr-2" />
            Quick Log
          </Button>
        </div>
      </motion.div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="relative">
          <div 
            className="cursor-pointer"
            onClick={() => navigate(createPageUrl("Patients"))}
          >
            <StatsCard
              title="Children"
              value={patients.length}
              icon={Users}
              iconClassName="bg-violet-50 text-violet-600"
            />
          </div>
          <div className="absolute top-6 right-6 flex gap-2 pointer-events-none" style={{ zIndex: 50 }}>
            {patients.length > 0 && (
              <Button
                onClick={(e) => {
                  e.stopPropagation();
                  setShowDeleteChild(true);
                }}
                size="icon"
                className="h-8 w-8 bg-violet-600 hover:bg-violet-700 rounded-full pointer-events-auto"
              >
                <Minus className="w-4 h-4" />
              </Button>
            )}
            <Button
              onClick={(e) => {
                e.stopPropagation();
                if (!checkSubscriptionLimit()) {
                  return;
                }
                setShowAddChild(true);
              }}
              size="icon"
              className="h-8 w-8 bg-violet-600 hover:bg-violet-700 rounded-full pointer-events-auto"
            >
              <Plus className="w-4 h-4" />
            </Button>
          </div>
        </div>
        <StatsCard
          title="Med Adherence"
          value={`${adherenceRate}%`}
          subtitle="Today"
          icon={Pill}
          iconClassName="bg-emerald-50 text-emerald-600"
          trend={adherenceRate >= 80 ? "On track" : "Needs attention"}
          trendUp={adherenceRate >= 80}
          onClick={() => navigate(createPageUrl("Medications"))}
        />
        <StatsCard
          title="Symptom Logs"
          value={symptomLogs.filter(l => {
            try {
              return isToday(parseISO(l.date));
            } catch {
              return false;
            }
          }).length}
          subtitle="Today"
          icon={Activity}
          iconClassName="bg-blue-50 text-blue-600"
          onClick={() => navigate(createPageUrl("SymptomTracker"))}
        />
        <StatsCard
          title="Side Effects"
          value={sideEffectLogs.length}
          subtitle="This month"
          icon={AlertTriangle}
          iconClassName="bg-amber-50 text-amber-600"
          onClick={() => navigate(createPageUrl("SideEffects"))}
        />
      </div>

      {/* Quick Actions */}
      <Card className="shadow-sm border-slate-100 bg-gradient-to-r from-violet-500 to-purple-600 text-white">
        <CardContent className="p-6">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <h3 className="text-xl font-semibold">Quick Actions</h3>
              <p className="text-violet-200 mt-1">Log symptoms, track progress, or access strategies</p>
            </div>
            <div className="flex flex-wrap gap-3">
              <Button 
                onClick={() => navigate(createPageUrl("SymptomTracker"))}
                className="bg-white text-violet-600 hover:bg-violet-50"
              >
                <Activity className="w-4 h-4 mr-2" />
                Log Symptoms
              </Button>
              <Button 
                onClick={() => setShowStrategies(true)}
                className="bg-white text-violet-600 hover:bg-violet-50"
              >
                <BookOpen className="w-4 h-4 mr-2" />
                Strategies
              </Button>
              <Button 
                onClick={() => setShowReports(true)}
                className="bg-white text-violet-600 hover:bg-violet-50"
              >
                <FileText className="w-4 h-4 mr-2" />
                Generate Report
              </Button>
              <Button 
                onClick={() => setShowRewards(true)}
                className="bg-white text-amber-600 hover:bg-amber-50"
              >
                <Trophy className="w-4 h-4 mr-2" />
                Rewards
              </Button>
              <Button 
                onClick={() => setShowInviteTeacher(true)}
                className="bg-white text-violet-600 hover:bg-violet-50"
              >
                <Users className="w-4 h-4 mr-2" />
                Invite Teacher
              </Button>
              <Button 
                onClick={() => setShowInviteChild(true)}
                className="bg-white text-emerald-600 hover:bg-emerald-50"
              >
                <Plus className="w-4 h-4 mr-2" />
                Invite Child
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Main Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Recent Activity */}
        <div className="lg:col-span-2 space-y-6">
          {/* Homework/Tasks Card */}
          <Card className="shadow-sm border-slate-100">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-lg font-semibold">Homework & Tasks</CardTitle>
              <Link to={createPageUrl("Homework")}>
                <Button variant="ghost" size="sm" className="text-violet-600">
                  View all <ArrowRight className="ml-1 w-4 h-4" />
                </Button>
              </Link>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {homeworkTasks.slice(0, 5).map((task) => {
                  const patient = patients.find(p => p.id === task.patient_id);
                  const isPending = task.status !== 'completed';
                  return (
                    <div 
                      key={task.id}
                      className="flex items-center justify-between p-4 bg-slate-50 rounded-xl"
                    >
                      <div className="flex items-center gap-3">
                        <CheckSquare className={`w-5 h-5 ${task.status === 'completed' ? 'text-emerald-600' : 'text-slate-400'}`} />
                        <div>
                          <p className="font-medium text-slate-800">{task.title}</p>
                          <p className="text-sm text-slate-500">
                            {patient?.name} • {task.subject}
                            {task.due_date && ` • Due ${format(parseISO(task.due_date), 'MMM d')}`}
                          </p>
                        </div>
                      </div>
                      <Badge variant="outline" className={
                        task.status === 'completed' ? "bg-emerald-50 text-emerald-700" :
                        task.priority === 'high' ? "bg-rose-50 text-rose-700" :
                        task.priority === 'medium' ? "bg-amber-50 text-amber-700" :
                        "bg-blue-50 text-blue-700"
                      }>
                        {task.status === 'completed' ? 'Done' : task.priority || 'pending'}
                      </Badge>
                    </div>
                  );
                })}
                {homeworkTasks.length === 0 && (
                  <div className="text-center py-8 text-slate-500">
                    <CheckSquare className="w-12 h-12 mx-auto mb-3 text-slate-300" />
                    <p>No homework tasks yet</p>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
          <Card className="shadow-sm border-slate-100">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-lg font-semibold">Recent Symptom Logs</CardTitle>
              <Link to={createPageUrl("SymptomTracker")}>
                <Button variant="ghost" size="sm" className="text-violet-600">
                  View all <ArrowRight className="ml-1 w-4 h-4" />
                </Button>
              </Link>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {Object.entries(
                  recentSymptomLogs.reduce((acc, log) => {
                    const dateKey = log.date || '';
                    if (!acc[dateKey]) acc[dateKey] = [];
                    acc[dateKey].push(log);
                    return acc;
                  }, {})
                ).map(([date, logs]) => {
                  const hasMultiple = logs.length > 1;
                  const avgRating = logs.reduce((sum, l) => sum + (l.overall_rating || 0), 0) / logs.length;
                  const isExpanded = expandedDates[date];
                  
                  return (
                    <div key={date} className="bg-slate-50 rounded-xl overflow-hidden">
                      {!hasMultiple ? (
                        <Link
                          to={`${createPageUrl("SymptomTracker")}?logId=${logs[0].id}`}
                          className="flex items-center justify-between p-4 hover:bg-slate-100 transition-colors"
                        >
                          <div className="flex items-center gap-4">
                            <div className="w-10 h-10 rounded-full bg-violet-100 flex items-center justify-center">
                              <Activity className="w-5 h-5 text-violet-600" />
                            </div>
                            <div>
                              <p className="font-medium text-slate-800">
                                {logs[0].reporter_role?.charAt(0).toUpperCase() + logs[0].reporter_role?.slice(1)} Report
                              </p>
                              <p className="text-sm text-slate-500">
                                {date && format(parseISO(date), 'MMM d, yyyy')} • {logs[0].time_of_day}
                              </p>
                            </div>
                          </div>
                          <Badge variant="outline" className={
                            logs[0].overall_rating >= 7 ? "bg-emerald-50 text-emerald-700 border-emerald-200" :
                            logs[0].overall_rating >= 4 ? "bg-amber-50 text-amber-700 border-amber-200" :
                            "bg-rose-50 text-rose-700 border-rose-200"
                          }>
                            Rating: {logs[0].overall_rating || "N/A"}/10
                          </Badge>
                        </Link>
                      ) : (
                        <>
                          <div 
                            className="flex items-center justify-between p-4 cursor-pointer hover:bg-slate-100 transition-colors"
                            onClick={() => setExpandedDates(prev => ({ ...prev, [date]: !prev[date] }))}
                          >
                            <div className="flex items-center gap-4">
                              <div className="w-10 h-10 rounded-full bg-violet-100 flex items-center justify-center">
                                <Activity className="w-5 h-5 text-violet-600" />
                              </div>
                              <div>
                                <p className="font-medium text-slate-800">Parent Report</p>
                                <p className="text-sm text-slate-500">
                                  {date && format(parseISO(date), 'MMM d, yyyy')}
                                </p>
                              </div>
                            </div>
                            <div className="flex items-center gap-2">
                              <Badge variant="outline" className={
                                avgRating >= 7 ? "bg-emerald-50 text-emerald-700 border-emerald-200" :
                                avgRating >= 4 ? "bg-amber-50 text-amber-700 border-amber-200" :
                                "bg-rose-50 text-rose-700 border-rose-200"
                              }>
                                Rating: {avgRating.toFixed(0)}/10
                              </Badge>
                              <ChevronDown className={`w-4 h-4 text-slate-400 transition-transform ${isExpanded ? 'rotate-180' : ''}`} />
                            </div>
                          </div>
                          
                          {isExpanded && (
                            <div className="px-4 pb-4 space-y-2 border-t border-slate-200 pt-2">
                              {logs.map(log => (
                                <Link
                                  key={log.id}
                                  to={`${createPageUrl("SymptomTracker")}?logId=${log.id}`}
                                  className="flex items-center justify-between p-3 bg-white rounded-lg border border-slate-200 hover:border-violet-400 hover:bg-violet-50 transition-colors"
                                >
                                  <div>
                                    <p className="text-sm font-medium text-slate-800 capitalize">
                                      {log.time_of_day}
                                    </p>
                                  </div>
                                  <Badge variant="outline" className={
                                    log.overall_rating >= 7 ? "bg-emerald-50 text-emerald-700 border-emerald-200" :
                                    log.overall_rating >= 4 ? "bg-amber-50 text-amber-700 border-amber-200" :
                                    "bg-rose-50 text-rose-700 border-rose-200"
                                  }>
                                    Rating: {log.overall_rating || "N/A"}/10
                                  </Badge>
                                </Link>
                              ))}
                            </div>
                          )}
                        </>
                      )}
                    </div>
                  );
                })}
                {recentSymptomLogs.length === 0 && (
                  <div className="text-center py-8 text-slate-500">
                    <Activity className="w-12 h-12 mx-auto mb-3 text-slate-300" />
                    <p>No symptom logs yet</p>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>

          <Card className="shadow-sm border-slate-100">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-lg font-semibold">Today's Medications</CardTitle>
              <Link to={createPageUrl("Medications")}>
                <Button variant="ghost" size="sm" className="text-violet-600">
                  View all <ArrowRight className="ml-1 w-4 h-4" />
                </Button>
              </Link>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {medications.map((med) => {
                  const log = medicationLogs.find(l => l.medication_id === med.id);
                  return (
                    <div 
                      key={med.id}
                      className="flex items-center justify-between p-4 bg-slate-50 rounded-xl"
                    >
                      <div className="flex items-center gap-3">
                        <Pill className="w-5 h-5 text-violet-600" />
                        <div>
                          <p className="font-medium text-slate-800">{med.name}</p>
                          <p className="text-sm text-slate-500">{med.dosage}</p>
                        </div>
                      </div>
                      <Badge variant="outline" className={
                        log?.status === 'taken' ? "bg-emerald-50 text-emerald-700" :
                        log?.status === 'missed' ? "bg-rose-50 text-rose-700" :
                        "bg-amber-50 text-amber-700"
                      }>
                        {log?.status || 'Pending'}
                      </Badge>
                    </div>
                  );
                })}
                {medications.length === 0 && (
                  <div className="text-center py-6 text-slate-500">
                    <Pill className="w-10 h-10 mx-auto mb-2 text-slate-300" />
                    <p className="text-sm">No active medications</p>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Sidebar */}
        <div className="space-y-6">
          <Card className="shadow-sm border-slate-100">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-lg">Pending Assessments</CardTitle>
              <Button
                size="icon"
                variant="ghost"
                className="h-8 w-8 text-violet-600 hover:text-violet-700 hover:bg-violet-50"
                onClick={() => setShowSendAssessment(true)}
              >
                <Plus className="w-4 h-4" />
              </Button>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {pendingAssessments.slice(0, 4).map((assessment) => (
                  <div 
                    key={assessment.id}
                    className="p-3 bg-amber-50 rounded-xl border border-amber-100"
                  >
                    <div className="flex items-start gap-3">
                      <Clock className="w-4 h-4 text-amber-600 mt-0.5" />
                      <div className="flex-1 min-w-0">
                        <p className="font-medium text-slate-800 text-sm truncate">
                          {assessment.assessment_type?.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase())}
                        </p>
                        <p className="text-xs text-slate-500 truncate">
                          {assessment.recipient_name}
                        </p>
                      </div>
                      <div className="flex gap-1">
                        <Button
                          size="icon"
                          variant="ghost"
                          className="h-7 w-7 text-slate-600 hover:text-blue-600 hover:bg-blue-50"
                          onClick={() => setResendConfirmation(assessment)}
                          title="Resend assessment email"
                        >
                          <Send className="w-3.5 h-3.5" />
                        </Button>
                        <Button
                          size="icon"
                          variant="ghost"
                          className="h-7 w-7 text-slate-600 hover:text-violet-600 hover:bg-violet-50"
                          onClick={() => setSelectedAssessment(assessment)}
                        >
                          <Eye className="w-3.5 h-3.5" />
                        </Button>
                        <Button
                          size="icon"
                          variant="ghost"
                          className="h-7 w-7 text-slate-600 hover:text-rose-600 hover:bg-rose-50"
                          onClick={() => {
                            if (confirm('Delete this pending assessment?')) {
                              deleteAssessmentMutation.mutate(assessment.id);
                            }
                          }}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </Button>
                      </div>
                    </div>
                  </div>
                ))}
                {pendingAssessments.length === 0 && (
                  <div className="text-center py-6 text-slate-500">
                    <ClipboardList className="w-10 h-10 mx-auto mb-2 text-slate-300" />
                    <p className="text-sm">No pending assessments</p>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>

          <Card className="shadow-sm border-slate-100">
            <CardHeader>
              <CardTitle className="text-lg">Recent Side Effects</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {sideEffectLogs.slice(0, 3).map((log) => (
                  <div 
                    key={log.id}
                    className="p-3 bg-slate-50 rounded-lg hover:bg-slate-100 transition-colors cursor-pointer"
                    onClick={() => setSelectedSideEffect(log)}
                  >
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-sm font-medium text-slate-800">
                        {log.date && format(parseISO(log.date), 'MMM d')}
                      </span>
                      <div className="flex items-center gap-2">
                        <AlertTriangle className="w-4 h-4 text-amber-500" />
                        <Button
                          size="icon"
                          variant="ghost"
                          className="h-6 w-6 text-slate-600 hover:text-violet-600 hover:bg-violet-50"
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelectedSideEffect(log);
                          }}
                        >
                          <Eye className="w-3.5 h-3.5" />
                        </Button>
                      </div>
                    </div>
                    {log.side_effects?.length > 0 && (
                      <p className="text-xs text-slate-600">
                        {log.side_effects.slice(0, 2).map(se => se.name).join(", ")}
                        {log.side_effects.length > 2 && " +more"}
                      </p>
                    )}
                  </div>
                ))}
                {sideEffectLogs.length === 0 && (
                  <div className="text-center py-6 text-slate-500">
                    <p className="text-sm">No side effects logged</p>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Modals */}
      <QuickLogModal 
        open={showQuickLog} 
        onOpenChange={setShowQuickLog}
        patients={patients}
      />
      <StrategyLibrary 
        open={showStrategies} 
        onOpenChange={setShowStrategies} 
      />
      <ReportGenerator 
        open={showReports} 
        onOpenChange={setShowReports}
        patients={patients}
      />

      <RewardsManager 
        open={showRewards} 
        onClose={() => setShowRewards(false)} 
        patients={patients}
      />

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
                          Severity: {se.severity}/3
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

      {/* Assessment Details Dialog */}
      <Dialog open={!!selectedAssessment} onOpenChange={() => setSelectedAssessment(null)}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Assessment Details</DialogTitle>
          </DialogHeader>
          {selectedAssessment && (
            <div className="space-y-4 mt-4">
              <div className="bg-violet-50 rounded-lg p-4">
                <h3 className="font-semibold text-violet-900 mb-2">
                  {selectedAssessment.assessment_type?.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase())}
                </h3>
                <div className="space-y-2 text-sm">
                  <div>
                    <span className="text-violet-700">Patient:</span>{' '}
                    <span className="text-violet-900">{selectedAssessment.patient_name || 'N/A'}</span>
                  </div>
                  <div>
                    <span className="text-violet-700">Recipient:</span>{' '}
                    <span className="text-violet-900">{selectedAssessment.recipient_name || 'N/A'}</span>
                  </div>
                  <div>
                    <span className="text-violet-700">Role:</span>{' '}
                    <span className="text-violet-900 capitalize">{selectedAssessment.recipient_role || 'N/A'}</span>
                  </div>
                  <div>
                    <span className="text-violet-700">Email:</span>{' '}
                    <span className="text-violet-900">{selectedAssessment.recipient_email || 'N/A'}</span>
                  </div>
                  {selectedAssessment.sent_date && (
                    <div>
                      <span className="text-violet-700">Sent:</span>{' '}
                      <span className="text-violet-900">
                        {format(parseISO(selectedAssessment.sent_date), 'MMM d, yyyy')}
                      </span>
                    </div>
                  )}
                  {selectedAssessment.due_date && (
                    <div>
                      <span className="text-violet-700">Due:</span>{' '}
                      <span className="text-violet-900">
                        {format(parseISO(selectedAssessment.due_date), 'MMM d, yyyy')}
                      </span>
                    </div>
                  )}
                  <div>
                    <span className="text-violet-700">Status:</span>{' '}
                    <Badge className="ml-2 bg-amber-100 text-amber-700">
                      {selectedAssessment.status}
                    </Badge>
                  </div>
                </div>
              </div>

              <div className="flex gap-3">
                <Button
                  variant="outline"
                  className="flex-1"
                  onClick={() => setSelectedAssessment(null)}
                >
                  Close
                </Button>
                <Button
                  variant="outline"
                  className="flex-1 text-rose-600 border-rose-200 hover:bg-rose-50"
                  onClick={() => {
                    if (confirm('Delete this pending assessment?')) {
                      deleteAssessmentMutation.mutate(selectedAssessment.id);
                      setSelectedAssessment(null);
                    }
                  }}
                >
                  <Trash2 className="w-4 h-4 mr-2" />
                  Delete
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Delete Child Dialog */}
      <Dialog open={showDeleteChild} onOpenChange={setShowDeleteChild}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete a Child</DialogTitle>
          </DialogHeader>
          <div className="space-y-3 mt-4">
            <p className="text-sm text-slate-600">Select a child to remove from your account:</p>
            {patients.map(patient => (
              <Button
                key={patient.id}
                variant="outline"
                className="w-full justify-start text-left hover:bg-red-50 hover:border-red-300"
                onClick={() => {
                  if (confirm(`Are you sure you want to delete ${patient.name}? This will permanently remove all their data including medications, symptoms, and assessments.`)) {
                    deletePatientMutation.mutate(patient.id);
                    setShowDeleteChild(false);
                  }
                }}
              >
                <Trash2 className="w-4 h-4 mr-2 text-red-500" />
                <div>
                  <div className="font-medium">{patient.name}</div>
                  {patient.age && <div className="text-xs text-slate-500">Age: {patient.age}</div>}
                </div>
              </Button>
            ))}
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={showAddChild} onOpenChange={setShowAddChild}>
        <DialogContent className="max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Add Child</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 mt-4">
            <div className="space-y-2">
              <Label>Child's Name</Label>
              <Input
                placeholder="Enter child's name"
                value={childName}
                onChange={(e) => setChildName(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label>Teacher Name (Optional)</Label>
              <Input
                placeholder="e.g., Ms. Jones"
                value={user?.data?.teacherName || ""}
                onChange={(e) => {
                  // Store in temporary state for this form
                  setUser({...user, data: {...user?.data, teacherName: e.target.value}});
                }}
              />
            </div>
            <div className="space-y-2">
              <Label>Teacher Email (Optional)</Label>
              <Input
                type="email"
                placeholder="teacher@school.com"
                value={user?.data?.teacherEmail || ""}
                onChange={(e) => {
                  setUser({...user, data: {...user?.data, teacherEmail: e.target.value}});
                }}
              />
            </div>
            <div className="border-t border-slate-100 pt-4 space-y-3">
              <div className="flex items-center justify-between">
                <Label>Link to Child User Account (Optional)</Label>
                <Button
                  type="button"
                  variant="link"
                  size="sm"
                  onClick={() => setShowInviteChild(true)}
                  className="text-violet-600 h-auto p-0"
                >
                  Need to invite child?
                </Button>
              </div>
              <Input
                type="email"
                placeholder="child@example.com"
                value={childUserEmail}
                onChange={(e) => setChildUserEmail(e.target.value)}
              />
              <p className="text-xs text-slate-500">
                If your child has a user account, enter their email to link this patient profile. This allows them to access the child dashboard, track their progress, and earn rewards.
              </p>
            </div>
            <div className="space-y-2">
              <Label>Medication (Optional)</Label>
              <Select 
                value={medicationName}
                onValueChange={(v) => {
                  setMedicationName(v);
                  setMedicationDosage(""); // Reset dosage when medication changes
                }}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select medication" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Adderall">Adderall</SelectItem>
                  <SelectItem value="Ritalin">Ritalin</SelectItem>
                  <SelectItem value="Concerta">Concerta</SelectItem>
                  <SelectItem value="Vyvanse">Vyvanse</SelectItem>
                  <SelectItem value="Strattera">Strattera</SelectItem>
                  <SelectItem value="Focalin">Focalin</SelectItem>
                  <SelectItem value="Intuniv">Intuniv</SelectItem>
                  <SelectItem value="Quillivant XR">Quillivant XR</SelectItem>
                  <SelectItem value="Other">Other</SelectItem>
                </SelectContent>
              </Select>
            </div>
            {medicationName && (
              <>
                <div className="space-y-2">
                  <Label>Dosage (Optional)</Label>
                  {availableDosages.length > 0 ? (
                    <Select 
                      value={medicationDosage}
                      onValueChange={setMedicationDosage}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Select dosage" />
                      </SelectTrigger>
                      <SelectContent>
                        {availableDosages.map(dose => (
                          <SelectItem key={dose} value={dose}>{dose}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  ) : (
                    <Input
                      placeholder="e.g., 10mg"
                      value={medicationDosage}
                      onChange={(e) => setMedicationDosage(e.target.value)}
                    />
                  )}
                </div>
                <div className="space-y-2">
                  <Label>Frequency</Label>
                  <Select 
                    value={medicationFrequency}
                    onValueChange={setMedicationFrequency}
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
                <div className="space-y-2">
                  <Label>{medicationFrequency === "twice_daily" ? "First Dose Time" : "Time Taken"}</Label>
                  <Input
                    type="time"
                    value={medicationTime}
                    onChange={(e) => setMedicationTime(e.target.value)}
                  />
                </div>
                {medicationFrequency === "twice_daily" && (
                  <div className="space-y-2">
                    <Label>Second Dose Time</Label>
                    <Input
                      type="time"
                      value={medicationTime2}
                      onChange={(e) => setMedicationTime2(e.target.value)}
                    />
                  </div>
                )}
              </>
            )}
            {medicationName && medicationDosage && (
              <div className="space-y-2">
                <Label>Medication Status (Today)</Label>
                <Select value={medicationStatus} onValueChange={setMedicationStatus}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select status" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="given">Given</SelectItem>
                    <SelectItem value="not given">Not Given</SelectItem>
                    <SelectItem value="not applicable">Not Applicable</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            )}
            <Button
              onClick={handleAddChild}
              disabled={!childName || addChildMutation.isPending}
              className="w-full bg-violet-600 hover:bg-violet-700"
            >
              {addChildMutation.isPending ? "Adding..." : "Add Child"}
            </Button>
          </div>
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
              <Label>Child's Name</Label>
              <Select 
                value={selectedChildForTeacher}
                onValueChange={setSelectedChildForTeacher}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select child" />
                </SelectTrigger>
                <SelectContent>
                  {patients.map(patient => (
                    <SelectItem key={patient.id} value={patient.name}>
                      {patient.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Teacher's Email</Label>
              <Input
                type="email"
                placeholder="teacher@school.com"
                value={teacherEmail}
                onChange={(e) => setTeacherEmail(e.target.value)}
                autoComplete="email"
              />
            </div>
            <Button
              onClick={() => inviteTeacherMutation.mutate({ 
                email: teacherEmail, 
                childName: selectedChildForTeacher 
              })}
              disabled={!teacherEmail || !selectedChildForTeacher || inviteTeacherMutation.isPending}
              className="w-full bg-violet-600 hover:bg-violet-700"
            >
              {inviteTeacherMutation.isPending ? "Sending..." : "Send Invitation"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Invite Child Dialog */}
      <Dialog open={showInviteChild} onOpenChange={(open) => {
        setShowInviteChild(open);
        if (!open) {
          setUseUsername(false);
          setInviteChildEmail("");
          setChildUsername("");
          setChildPassword("");
        }
      }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Create Child Account</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 mt-4">
            <p className="text-sm text-slate-600">
              Your child will get access to:
            </p>
            <ul className="text-sm text-slate-600 list-disc list-inside space-y-1 bg-violet-50 p-3 rounded-lg">
              <li>The child dashboard with games and activities</li>
              <li>Mood tracking and calming tools</li>
              <li>Medication reminders</li>
              <li>A reward system to earn points</li>
            </ul>

            {!useUsername ? (
              <>
                <div className="space-y-2">
                  <Label>Child's Email</Label>
                  <Input
                    type="email"
                    placeholder="child@example.com"
                    value={inviteChildEmail}
                    onChange={(e) => setInviteChildEmail(e.target.value)}
                    autoComplete="email"
                  />
                  <p className="text-xs text-slate-500">
                    They'll receive a link to create their account. After they create it, you can link it to their patient profile.
                  </p>
                </div>
                <div className="text-center">
                  <Button
                    type="button"
                    variant="link"
                    onClick={() => setUseUsername(true)}
                    className="text-violet-600"
                  >
                    No email? Create with username instead
                  </Button>
                </div>
                <Button
                  onClick={() => inviteChildMutation.mutate(inviteChildEmail)}
                  disabled={!inviteChildEmail || inviteChildMutation.isPending}
                  className="w-full bg-violet-600 hover:bg-violet-700"
                >
                  {inviteChildMutation.isPending ? "Sending..." : "Send Invitation"}
                </Button>
              </>
            ) : (
              <>
                <div className="space-y-2">
                  <Label>Username</Label>
                  <Input
                    type="text"
                    placeholder="Enter username"
                    value={childUsername}
                    onChange={(e) => setChildUsername(e.target.value)}
                  />
                </div>
                <div className="space-y-2">
                  <Label>Password</Label>
                  <Input
                    type="password"
                    placeholder="Create a password"
                    value={childPassword}
                    onChange={(e) => setChildPassword(e.target.value)}
                  />
                  <p className="text-xs text-slate-500">
                    Your child will use this username and password to log in.
                  </p>
                </div>
                <div className="text-center">
                  <Button
                    type="button"
                    variant="link"
                    onClick={() => setUseUsername(false)}
                    className="text-violet-600"
                  >
                    Use email instead
                  </Button>
                </div>
                <Button
                  onClick={() => createChildUserMutation.mutate({ username: childUsername, password: childPassword })}
                  disabled={!childUsername || !childPassword || createChildUserMutation.isPending}
                  className="w-full bg-violet-600 hover:bg-violet-700"
                >
                  {createChildUserMutation.isPending ? "Creating..." : "Create Account"}
                </Button>
              </>
            )}
          </div>
        </DialogContent>
      </Dialog>

      {/* Resend Confirmation Dialog */}
      <Dialog open={!!resendConfirmation} onOpenChange={() => setResendConfirmation(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Resend Assessment</DialogTitle>
          </DialogHeader>
          {resendConfirmation && (
            <div className="space-y-4 mt-4">
              <p className="text-sm text-slate-600">
                Are you sure you want to resend this assessment?
              </p>
              <div className="bg-violet-50 rounded-lg p-4 space-y-2">
                <div>
                  <span className="text-sm text-slate-600">Assessment:</span>{' '}
                  <span className="text-sm font-medium text-slate-800">
                    {resendConfirmation.assessment_type?.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase())}
                  </span>
                </div>
                <div>
                  <span className="text-sm text-slate-600">Patient:</span>{' '}
                  <span className="text-sm font-medium text-slate-800">
                    {resendConfirmation.patient_name}
                  </span>
                </div>
                <div>
                  <span className="text-sm text-slate-600">Recipient:</span>{' '}
                  <span className="text-sm font-medium text-slate-800">
                    {resendConfirmation.recipient_name}
                  </span>
                </div>
                <div>
                  <span className="text-sm text-slate-600">Email:</span>{' '}
                  <span className="text-sm font-medium text-slate-800">
                    {resendConfirmation.recipient_email}
                  </span>
                </div>
              </div>
              <div className="flex gap-3">
                <Button
                  variant="outline"
                  className="flex-1"
                  onClick={() => setResendConfirmation(null)}
                >
                  Cancel
                </Button>
                <Button
                  className="flex-1 bg-violet-600 hover:bg-violet-700"
                  onClick={() => {
                    resendAssessmentMutation.mutate(resendConfirmation);
                    setResendConfirmation(null);
                  }}
                  disabled={resendAssessmentMutation.isPending}
                >
                  <Send className="w-4 h-4 mr-2" />
                  {resendAssessmentMutation.isPending ? "Sending..." : "Resend"}
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Send Assessment Dialog */}
      <Dialog open={showSendAssessment} onOpenChange={setShowSendAssessment}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Send Assessment</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 mt-4">
            <p className="text-sm text-slate-600">
              Send an assessment to a teacher for completion.
            </p>
            <div className="space-y-2">
              <Label>Child's Name</Label>
              <Select 
                value={selectedChildForTeacher}
                onValueChange={setSelectedChildForTeacher}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select child" />
                </SelectTrigger>
                <SelectContent>
                  {patients.map(patient => (
                    <SelectItem key={patient.id} value={patient.name}>
                      {patient.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Assessment Type</Label>
              <Select 
                value={assessmentType}
                onValueChange={setAssessmentType}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select assessment" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="vanderbilt_teacher">Vanderbilt Teacher</SelectItem>
                  <SelectItem value="vanderbilt_parent">Vanderbilt Parent</SelectItem>
                  <SelectItem value="vanderbilt_teacher_followup">Vanderbilt Teacher Follow-up</SelectItem>
                  <SelectItem value="vanderbilt_parent_followup">Vanderbilt Parent Follow-up</SelectItem>
                  <SelectItem value="conners_teacher">Conners Teacher</SelectItem>
                  <SelectItem value="conners_parent">Conners Parent</SelectItem>
                  <SelectItem value="snap_iv">SNAP-IV</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Email</Label>
              <Input
                type="email"
                placeholder="teacher@school.com"
                value={assessmentEmail}
                onChange={(e) => setAssessmentEmail(e.target.value)}
                autoComplete="email"
              />
            </div>
            <div className="space-y-2">
              <Label>Cellphone (optional)</Label>
              <Input
                type="tel"
                placeholder="+1 (555) 123-4567"
                value={assessmentPhone}
                onChange={(e) => setAssessmentPhone(e.target.value)}
              />
              <p className="text-xs text-slate-500">Assessment link will be sent via SMS</p>
            </div>
            <Button
              onClick={() => sendAssessmentMutation.mutate({ 
                assessmentType: assessmentType,
                email: assessmentEmail,
                phone: assessmentPhone,
                patientName: selectedChildForTeacher
              })}
              disabled={!assessmentType || (!assessmentEmail && !assessmentPhone) || !selectedChildForTeacher || sendAssessmentMutation.isPending}
              className="w-full bg-violet-600 hover:bg-violet-700"
            >
              {sendAssessmentMutation.isPending ? "Sending..." : "Send Assessment"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
      </div>
  );
}