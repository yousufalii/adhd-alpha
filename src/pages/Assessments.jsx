import { useState } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import SubscriptionGuard from "@/components/utils/SubscriptionGuard";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { format, parseISO, addDays } from "date-fns";
import { 
  ClipboardList, 
  Send, 
  Plus,
  Clock,
  CheckCircle,
  AlertCircle,
  Mail,
  User,
  Calendar,
  ExternalLink,
  Loader2,
  FileText,
  Eye,
  Copy,
  MessageSquare,
  Phone,
  Trash2,
  GitCompare,
  Download
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { cn } from "@/lib/utils";
import { createPageUrl } from "../utils";
import { scoreVanderbilt } from "../components/vanderbilt/scoring/scoreVanderbilt";
import { compareVanderbilt } from "../components/vanderbilt/comparison/compareVanderbilt";
import { compareParentTeacher } from "../components/vanderbilt/comparison/compareParentTeacher";
import { ParentInitialVanderbilt } from "../components/vanderbilt/schemas/parent-initial";
import { ParentFollowupVanderbilt } from "../components/vanderbilt/schemas/parent-followup";
import { TeacherInitialVanderbilt } from "../components/vanderbilt/schemas/teacher-initial";
import { TeacherFollowupVanderbilt } from "../components/vanderbilt/schemas/teacher-followup";
import AssessmentComparison from "../components/assessment/AssessmentComparison";
import ParentTeacherComparison from "../components/assessment/ParentTeacherComparison";
import ClinicianSummaryView from "../components/vanderbilt/views/ClinicianSummaryView";
import { exportClinicianSummaryPDF } from "../components/vanderbilt/export/exportClinicianSummaryPDF";
import { exportParentTeacherPDF } from "../components/vanderbilt/export/exportParentTeacherPDF";
import { exportBaselineFollowupPDF } from "../components/vanderbilt/export/exportBaselineFollowupPDF";

const ASSESSMENT_TYPES = [
  { value: "vanderbilt_parent", label: "Vanderbilt Parent Assessment", description: "47 questions for parents" },
  { value: "vanderbilt_teacher", label: "Vanderbilt Teacher Assessment", description: "35 questions for teachers" },
  { value: "vanderbilt_parent_followup", label: "Vanderbilt Parent Follow-up", description: "Follow-up assessment for parents" },
  { value: "vanderbilt_teacher_followup", label: "Vanderbilt Teacher Follow-up", description: "Follow-up assessment for teachers" },
  { value: "conners_parent", label: "Conners Parent Rating Scale", description: "Behavior rating scale for parents" },
  { value: "conners_teacher", label: "Conners Teacher Rating Scale", description: "Behavior rating scale for teachers" },
  { value: "snap_iv", label: "SNAP-IV Rating Scale", description: "26-item screening tool" }
];

export default function Assessments() {
  const queryClient = useQueryClient();
  const [showSendDialog, setShowSendDialog] = useState(false);
  const [selectedResponse, setSelectedResponse] = useState(null);
  const [showLinkDialog, setShowLinkDialog] = useState(null);
  const [showComparison, setShowComparison] = useState(false);
  const [baselineResponse, setBaselineResponse] = useState(null);
  const [followUpResponse, setFollowUpResponse] = useState(null);
  const [comparisonResult, setComparisonResult] = useState(null);
  const [parentResponse, setParentResponse] = useState(null);
  const [teacherResponse, setTeacherResponse] = useState(null);
  const [parentTeacherResult, setParentTeacherResult] = useState(null);
  
  const [formData, setFormData] = useState({
    patient_name: "",
    assessment_type: "vanderbilt_parent",
    recipient_email: "",
    recipient_phone: "",
    recipient_name: "",
    recipient_role: "parent",
    due_date: format(addDays(new Date(), 7), 'yyyy-MM-dd')
  });

  const { data: assessments = [], isLoading } = useQuery({
    queryKey: ['assessments'],
    queryFn: () => base44.entities.Assessment.list('-created_date')
  });

  const { data: responses = [] } = useQuery({
    queryKey: ['assessmentResponses'],
    queryFn: () => base44.entities.AssessmentResponse.list('-created_date')
  });

  const { data: patients = [] } = useQuery({
    queryKey: ['patients'],
    queryFn: () => base44.entities.Patient.list()
  });

  const createAssessmentMutation = useMutation({
    mutationFn: async (data) => {
      // Generate a short, secure token (8 characters)
      const token = Math.random().toString(36).substring(2, 10);
      const assessment = await base44.entities.Assessment.create({
        ...data,
        status: 'pending',
        access_token: token
      });
      return assessment;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['assessments'] });
      setShowSendDialog(false);
      setFormData({
        patient_name: "",
        assessment_type: "vanderbilt_parent",
        recipient_email: "",
        recipient_phone: "",
        recipient_name: "",
        recipient_role: "parent",
        due_date: format(addDays(new Date(), 7), 'yyyy-MM-dd')
      });
    }
  });

  const deleteAssessmentMutation = useMutation({
    mutationFn: (id) => base44.entities.Assessment.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['assessments'] });
    }
  });

  const deleteResponseMutation = useMutation({
    mutationFn: (id) => base44.entities.AssessmentResponse.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['assessmentResponses'] });
    }
  });

  const resendAssessmentMutation = useMutation({
    mutationFn: async (assessment) => {
      // Get current user for reply-to information
      const currentUser = await base44.auth.me();
      
      // Generate public form URL using the assessment's ID and access token
      const formUrl = `${window.location.origin}${createPageUrl('FillAssessment')}?pid=${assessment.id}&token=${assessment.access_token}`;
      
      const unsubscribeUrl = `${window.location.origin}${createPageUrl('EmailPreferences')}?email=${encodeURIComponent(assessment.recipient_email)}&action=unsubscribe`;
      
      const messageBody = `Hello ${assessment.recipient_name || 'there'},

You have been asked to complete an ADHD assessment for ${assessment.patient_name}.

Assessment Type: ${ASSESSMENT_TYPES.find(t => t.value === assessment.assessment_type)?.label}
Due Date: ${assessment.due_date ? format(parseISO(assessment.due_date), 'MMMM d, yyyy') : 'N/A'}

Please click the link below to complete the assessment:
${formUrl}

This assessment typically takes no more than 5-7 minutes to complete. Your input is valuable in helping us understand ${assessment.patient_name}'s needs.

📧 TO RETURN YOUR COMPLETED ASSESSMENT:
Please email the completed form to: ${currentUser.email}
(Click here to email: mailto:${currentUser.email}?subject=Completed Assessment for ${assessment.patient_name})

Thank you for your time and participation.

Best regards,
${currentUser.full_name || 'ADHD Care Team'}
${currentUser.email}

---
To unsubscribe from these emails, click here: ${unsubscribeUrl}`;

      let emailSent = false;
      let smsSent = false;
      
      // Resend via email
      if (assessment.recipient_email) {
        try {
          const emailResult = await base44.functions.invoke('sendAssessmentEmail', {
            to: assessment.recipient_email,
            subject: `ADHD Assessment Request for ${assessment.patient_name}`,
            body: messageBody.trim(),
            replyTo: currentUser.email,
            patientName: assessment.patient_name
          });
          emailSent = true;
          console.log('Email resent successfully to:', assessment.recipient_email, emailResult);
        } catch (error) {
          console.error('Failed to resend email:', error);
          console.error('Full error details:', JSON.stringify(error));
          throw new Error('Failed to resend email to ' + assessment.recipient_email + ': ' + error.message);
        }
      }
      
      // Resend via SMS
      if (assessment.recipient_phone) {
        try {
          // Format phone number to E.164 format (add +1 if missing for US numbers)
          let formattedPhone = assessment.recipient_phone.replace(/\D/g, ''); // Remove non-digits
          if (formattedPhone.length === 10) {
            formattedPhone = '+1' + formattedPhone;
          } else if (formattedPhone.length === 11 && formattedPhone.startsWith('1')) {
            formattedPhone = '+' + formattedPhone;
          } else if (!formattedPhone.startsWith('+')) {
            formattedPhone = '+' + formattedPhone;
          }
          
          const smsMessage = `ADHD Assessment Request for ${assessment.patient_name}.\n\nPlease complete the ${ASSESSMENT_TYPES.find(t => t.value === assessment.assessment_type)?.label} by ${assessment.due_date ? format(parseISO(assessment.due_date), 'MMM d') : 'ASAP'}.\n\nLink: ${formUrl}`;
          
          await base44.functions.invoke('sendSMS', {
            to: formattedPhone,
            message: smsMessage
          });
          smsSent = true;
        } catch (error) {
          console.error('Failed to resend SMS:', error);
        }
      }
      
      if (!emailSent && !smsSent) {
        throw new Error('Failed to resend via email and SMS');
      }
      
      return { emailSent, smsSent };
    },
    onSuccess: (data) => {
      const sentVia = [data.emailSent && 'email', data.smsSent && 'SMS'].filter(Boolean).join(' and ');
      alert(`Assessment link resent successfully via ${sentVia}!`);
    },
    onError: (error) => {
      alert('Failed to resend assessment: ' + error.message);
    }
  });

  const handleCreateAssessment = async () => {
    const assessment = await createAssessmentMutation.mutateAsync(formData);
    
    // Get current user for reply-to information
    const currentUser = await base44.auth.me();
    
    // Generate public form URL using the assessment's ID and access token
    const formUrl = `${window.location.origin}${createPageUrl('FillAssessment')}?pid=${assessment.id}&token=${assessment.access_token}`;
    
    const unsubscribeUrl = `${window.location.origin}${createPageUrl('EmailPreferences')}?email=${encodeURIComponent(formData.recipient_email)}&action=unsubscribe`;
    
    const messageBody = `Hello ${formData.recipient_name || 'there'},

You have been asked to complete an ADHD assessment for ${formData.patient_name}.

Assessment Type: ${ASSESSMENT_TYPES.find(t => t.value === formData.assessment_type)?.label}
Due Date: ${format(parseISO(formData.due_date), 'MMMM d, yyyy')}

Please click the link below to complete the assessment:
${formUrl}

This assessment typically takes no more than 5-7 minutes to complete. Your input is valuable in helping us understand ${formData.patient_name}'s needs.

📧 TO RETURN YOUR COMPLETED ASSESSMENT:
Please email the completed form to: ${currentUser.email}
(Click here to email: mailto:${currentUser.email}?subject=Completed Assessment for ${formData.patient_name})

Thank you for your time and participation.

Best regards,
${currentUser.full_name || 'ADHD Care Team'}
${currentUser.email}

---
To unsubscribe from these emails, click here: ${unsubscribeUrl}`;

    let emailSent = false;
    let smsSent = false;
    
    // Send email if recipient email is provided
    if (formData.recipient_email) {
      try {
        const emailResult = await base44.functions.invoke('sendAssessmentEmail', {
          to: formData.recipient_email,
          subject: `ADHD Assessment Request for ${formData.patient_name}`,
          body: messageBody.trim(),
          replyTo: currentUser.email,
          patientName: formData.patient_name
        });
        emailSent = true;
        console.log('Email sent successfully to:', formData.recipient_email, emailResult);
      } catch (error) {
        console.error('Failed to send email:', error);
        console.error('Full error details:', JSON.stringify(error));
        alert('Failed to send email to ' + formData.recipient_email + ': ' + error.message);
      }
    }
    
    // Send SMS if recipient phone is provided
    if (formData.recipient_phone) {
      try {
        // Format phone number to E.164 format (add +1 if missing for US numbers)
        let formattedPhone = formData.recipient_phone.replace(/\D/g, ''); // Remove non-digits
        if (formattedPhone.length === 10) {
          formattedPhone = '+1' + formattedPhone;
        } else if (formattedPhone.length === 11 && formattedPhone.startsWith('1')) {
          formattedPhone = '+' + formattedPhone;
        } else if (!formattedPhone.startsWith('+')) {
          formattedPhone = '+' + formattedPhone;
        }
        
        const smsMessage = `ADHD Assessment Request for ${formData.patient_name}.\n\nPlease complete the ${ASSESSMENT_TYPES.find(t => t.value === formData.assessment_type)?.label} by ${format(parseISO(formData.due_date), 'MMM d')}.\n\nLink: ${formUrl}`;
        
        await base44.functions.invoke('sendSMS', {
          to: formattedPhone,
          message: smsMessage
        });
        smsSent = true;
      } catch (error) {
        console.error('Failed to send SMS:', error);
      }
    }
    
    // Update assessment status if email or SMS was sent
    if (emailSent || smsSent) {
      await base44.entities.Assessment.update(assessment.id, { 
        status: 'sent',
        sent_date: new Date().toISOString()
      });
      
      queryClient.invalidateQueries({ queryKey: ['assessments'] });
      
      const sentVia = [emailSent && 'email', smsSent && 'SMS'].filter(Boolean).join(' and ');
      alert(`Assessment link sent successfully via ${sentVia}!`);
    } else if (formData.recipient_email || formData.recipient_phone) {
      alert('Assessment created but failed to send. You can still share the link manually.');
      setShowLinkDialog(assessment);
    } else {
      setShowLinkDialog(assessment);
    }
  };

  const copyLinkToClipboard = (assessment) => {
    const formUrl = `${window.location.origin}${createPageUrl('FillAssessment')}?pid=${assessment.id}&token=${assessment.access_token}`;
    navigator.clipboard.writeText(formUrl);
    alert('Link copied to clipboard!');
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'completed': return 'bg-emerald-50 text-emerald-700 border-emerald-200';
      case 'sent': return 'bg-blue-50 text-blue-700 border-blue-200';
      case 'pending': return 'bg-amber-50 text-amber-700 border-amber-200';
      case 'expired': return 'bg-slate-50 text-slate-700 border-slate-200';
      default: return 'bg-slate-50 text-slate-700 border-slate-200';
    }
  };

  const getStatusIcon = (status) => {
    switch (status) {
      case 'completed': return <CheckCircle className="w-4 h-4" />;
      case 'sent': return <Mail className="w-4 h-4" />;
      case 'pending': return <Clock className="w-4 h-4" />;
      default: return <AlertCircle className="w-4 h-4" />;
    }
  };

  const handleCompareAssessments = () => {
    if (!baselineResponse || !followUpResponse) return;

    // Map assessment type to schema
    const schemaMap = {
      'vanderbilt_parent': ParentInitialVanderbilt,
      'vanderbilt_parent_followup': ParentFollowupVanderbilt,
      'vanderbilt_teacher': TeacherInitialVanderbilt,
      'vanderbilt_teacher_followup': TeacherFollowupVanderbilt
    };

    const baselineSchema = schemaMap[baselineResponse.assessment_type];
    const followUpSchema = schemaMap[followUpResponse.assessment_type];

    if (!baselineSchema || !followUpSchema) {
      alert("Comparison only available for Vanderbilt assessments");
      return;
    }

    // Convert responses to format needed for scoring
    const baselineResponses = {};
    const followUpResponses = {};

    baselineResponse.responses?.forEach(r => {
      let questionId = r.question_id;
      // Map IDs to correct schema format
      if (baselineResponse.assessment_type?.includes('parent')) {
        // Parent form: numeric -> q prefix, performance items keep as-is
        if (/^\d+$/.test(questionId)) {
          questionId = `q${questionId}`;
        }
      } else if (baselineResponse.assessment_type?.includes('teacher')) {
        // Teacher form: numeric -> t prefix, performance p -> tp
        if (/^\d+$/.test(questionId)) {
          questionId = `t${questionId}`;
        } else if (/^p\d+$/.test(questionId)) {
          questionId = `t${questionId}`;
        }
      }
      baselineResponses[questionId] = r.answer;
    });

    followUpResponse.responses?.forEach(r => {
      let questionId = r.question_id;
      // Map IDs to correct schema format
      if (followUpResponse.assessment_type?.includes('parent')) {
        // Parent form: numeric -> q prefix, performance items keep as-is
        if (/^\d+$/.test(questionId)) {
          questionId = `q${questionId}`;
        }
      } else if (followUpResponse.assessment_type?.includes('teacher')) {
        // Teacher form: numeric -> t prefix, performance p -> tp
        if (/^\d+$/.test(questionId)) {
          questionId = `t${questionId}`;
        } else if (/^p\d+$/.test(questionId)) {
          questionId = `t${questionId}`;
        }
      }
      followUpResponses[questionId] = r.answer;
    });

    // Score both assessments
    const baselineScore = scoreVanderbilt(baselineSchema, baselineResponses);
    const followUpScore = scoreVanderbilt(followUpSchema, followUpResponses);

    // Compare them
    const comparison = compareVanderbilt(baselineScore, followUpScore);
    setComparisonResult(comparison);
    setShowComparison(true);
  };

  const handleCompareParentTeacher = () => {
    if (!parentResponse || !teacherResponse) return;

    // Map assessment type to schema
    const schemaMap = {
      'vanderbilt_parent': ParentInitialVanderbilt,
      'vanderbilt_parent_followup': ParentFollowupVanderbilt,
      'vanderbilt_teacher': TeacherInitialVanderbilt,
      'vanderbilt_teacher_followup': TeacherFollowupVanderbilt
    };

    const parentSchema = schemaMap[parentResponse.assessment_type];
    const teacherSchema = schemaMap[teacherResponse.assessment_type];

    if (!parentSchema || !teacherSchema) {
      alert("Comparison only available for Vanderbilt assessments");
      return;
    }

    // Convert responses to format needed for scoring
    const parentResponses = {};
    const teacherResponses = {};

    parentResponse.responses?.forEach(r => {
      // Parent form: if numeric, prefix with 'q' for symptom questions. If starts with 'p', keep as-is for performance.
      let questionId = r.question_id;
      if (/^\d+$/.test(questionId)) {
        questionId = `q${questionId}`;
      }
      parentResponses[questionId] = r.answer;
    });

    teacherResponse.responses?.forEach(r => {
      // Teacher form needs proper ID mapping:
      // - Numeric IDs 1-35 -> symptom questions (t1-t35)
      // - IDs starting with 'p' (performance) -> tp1, tp2, etc.
      // - Already prefixed IDs (t1, tp1) -> keep as-is
      let questionId = r.question_id;
      
      if (/^\d+$/.test(questionId)) {
        // Pure numeric ID - prefix with 't'
        questionId = `t${questionId}`;
      } else if (/^p\d+$/.test(questionId)) {
        // Performance item (p1, p2, etc.) -> convert to tp1, tp2
        questionId = `t${questionId}`;
      }
      // Otherwise keep as-is (already has correct prefix like t1, tp1)
      
      teacherResponses[questionId] = r.answer;
    });

    // Score both assessments
    const parentScore = scoreVanderbilt(parentSchema, parentResponses);
    const teacherScore = scoreVanderbilt(teacherSchema, teacherResponses);

    // Compare them
    const comparison = compareParentTeacher(parentScore, teacherScore);
    setParentTeacherResult(comparison);
  };

  const exportClinicianSummary = async () => {
    try {
      await exportClinicianSummaryPDF(baselineResponse?.patient_name);
    } catch (error) {
      alert(error.message);
    }
  };

  const exportParentTeacherComparison = async () => {
    try {
      await exportParentTeacherPDF(parentResponse?.patient_name);
    } catch (error) {
      alert(error.message);
    }
  };

  const exportBaselineFollowup = async () => {
    try {
      await exportBaselineFollowupPDF(baselineResponse?.patient_name);
    } catch (error) {
      alert(error.message);
    }
  };

  return (
    <SubscriptionGuard>
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-slate-800">Assessments</h1>
          <p className="text-slate-500 mt-1">Send and manage ADHD evaluation forms</p>
        </div>
        <Dialog open={showSendDialog} onOpenChange={setShowSendDialog}>
          <DialogTrigger asChild>
            <Button className="bg-violet-600 hover:bg-violet-700">
              <Send className="w-4 h-4 mr-2" />
              Send Assessment
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle>Send Assessment Form</DialogTitle>
            </DialogHeader>
            <div className="space-y-4 mt-4">
              <div className="space-y-2">
                <Label>Patient Name</Label>
                {patients.length > 0 ? (
                  <Select 
                    value={formData.patient_name}
                    onValueChange={(v) => {
                      const patient = patients.find(p => p.name === v);
                      setFormData({
                        ...formData, 
                        patient_name: v,
                        patient_id: patient?.id
                      });
                    }}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select patient" />
                    </SelectTrigger>
                    <SelectContent>
                      {patients.map(p => (
                        <SelectItem key={p.id} value={p.name}>{p.name}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                ) : (
                  <Input 
                    placeholder="Enter patient name"
                    value={formData.patient_name}
                    onChange={(e) => setFormData({...formData, patient_name: e.target.value})}
                  />
                )}
              </div>

              <div className="space-y-2">
                <Label>Assessment Type</Label>
                <Select 
                  value={formData.assessment_type}
                  onValueChange={(v) => setFormData({...formData, assessment_type: v})}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {ASSESSMENT_TYPES.map(type => (
                      <SelectItem key={type.value} value={type.value}>
                        <div>
                          <p>{type.label}</p>
                          <p className="text-xs text-slate-500">{type.description}</p>
                        </div>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Recipient Name</Label>
                  <Input 
                    placeholder="Name"
                    value={formData.recipient_name}
                    onChange={(e) => setFormData({...formData, recipient_name: e.target.value})}
                  />
                </div>
                <div className="space-y-2">
                  <Label>Role</Label>
                  <Select 
                    value={formData.recipient_role}
                    onValueChange={(v) => setFormData({...formData, recipient_role: v})}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="parent">Parent</SelectItem>
                      <SelectItem value="teacher">Teacher</SelectItem>
                      <SelectItem value="clinician">Clinician</SelectItem>
                      <SelectItem value="other">Other</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="space-y-2">
                <Label>Recipient Email</Label>
                <Input 
                  type="email"
                  placeholder="email@example.com"
                  value={formData.recipient_email}
                  onChange={(e) => setFormData({...formData, recipient_email: e.target.value})}
                />
              </div>

              <div className="space-y-2">
                <Label>Recipient Phone (optional)</Label>
                <Input 
                  type="tel"
                  placeholder="+1 (555) 123-4567"
                  value={formData.recipient_phone}
                  onChange={(e) => setFormData({...formData, recipient_phone: e.target.value})}
                />
                <p className="text-xs text-slate-500">Assessment link will be sent via SMS automatically</p>
              </div>

              <div className="space-y-2">
                <Label>Due Date</Label>
                <Input 
                  type="date"
                  value={formData.due_date}
                  onChange={(e) => setFormData({...formData, due_date: e.target.value})}
                />
              </div>

              <Button 
                onClick={handleCreateAssessment}
                disabled={createAssessmentMutation.isPending}
                className="w-full bg-violet-600 hover:bg-violet-700"
              >
                {createAssessmentMutation.isPending ? (
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                ) : (
                  <Plus className="w-4 h-4 mr-2" />
                )}
                Create Assessment
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      {/* Tabs */}
      <Tabs defaultValue="pending">
        <TabsList className="bg-slate-100">
          <TabsTrigger value="pending">
            Pending ({assessments.filter(a => ['pending', 'sent'].includes(a.status)).length})
          </TabsTrigger>
          <TabsTrigger value="completed">
            Completed ({responses.length})
          </TabsTrigger>
          <TabsTrigger value="compare">Baseline vs Follow-up</TabsTrigger>
          <TabsTrigger value="parent-teacher">Parent vs Teacher</TabsTrigger>
          <TabsTrigger value="all">All</TabsTrigger>
        </TabsList>

        <TabsContent value="pending" className="mt-6">
          <div className="grid gap-4">
            {assessments.filter(a => ['pending', 'sent'].includes(a.status)).map((assessment) => (
              <Card key={assessment.id} className="shadow-sm border-slate-100">
                <CardContent className="p-6">
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div className="flex items-start gap-4">
                      <div className="w-12 h-12 rounded-xl bg-violet-50 flex items-center justify-center">
                        <ClipboardList className="w-6 h-6 text-violet-600" />
                      </div>
                      <div>
                        <h3 className="font-semibold text-slate-800">
                          {assessment.assessment_type?.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase())}
                        </h3>
                        <p className="text-sm text-slate-500">
                          Patient: {assessment.patient_name}
                        </p>
                        <div className="flex items-center gap-4 mt-2 text-sm text-slate-500">
                          <span className="flex items-center gap-1">
                            <User className="w-3 h-3" />
                            {assessment.recipient_name} ({assessment.recipient_role})
                          </span>
                          {assessment.recipient_email && (
                            <span className="flex items-center gap-1">
                              <Mail className="w-3 h-3" />
                              {assessment.recipient_email}
                            </span>
                          )}
                          {assessment.recipient_phone && (
                            <span className="flex items-center gap-1">
                              <Phone className="w-3 h-3" />
                              {assessment.recipient_phone}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      <Button
                        size="icon"
                        variant="ghost"
                        className="h-8 w-8 text-rose-500 hover:text-rose-700 hover:bg-rose-50"
                        onClick={(e) => {
                          e.stopPropagation();
                          if (confirm(`Delete this assessment for ${assessment.patient_name}?`)) {
                            deleteAssessmentMutation.mutate(assessment.id);
                          }
                        }}
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                      <Badge variant="outline" className={getStatusColor(assessment.status)}>
                        {getStatusIcon(assessment.status)}
                        <span className="ml-1 capitalize">{assessment.status}</span>
                      </Badge>
                      {assessment.status === 'pending' && (
                        <Button 
                          size="sm"
                          variant="outline"
                          onClick={() => setShowLinkDialog(assessment)}
                        >
                          <ExternalLink className="w-4 h-4 mr-1" />
                          Get Link
                        </Button>
                      )}
                      {assessment.status === 'sent' && (assessment.recipient_email || assessment.recipient_phone) && (
                        <Button 
                          size="sm"
                          variant="outline"
                          onClick={() => resendAssessmentMutation.mutate(assessment)}
                          disabled={resendAssessmentMutation.isPending}
                        >
                          <Send className="w-4 h-4 mr-1" />
                          Resend
                        </Button>
                      )}
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
            {assessments.filter(a => ['pending', 'sent'].includes(a.status)).length === 0 && (
              <div className="text-center py-12 text-slate-500">
                <ClipboardList className="w-16 h-16 mx-auto mb-4 text-slate-300" />
                <p className="text-lg">No pending assessments</p>
                <p className="text-sm">Click "Send Assessment" to get started</p>
              </div>
            )}
          </div>
        </TabsContent>

        <TabsContent value="completed" className="mt-6">
          <div className="grid gap-4">
            {responses.map((response) => (
              <Card key={response.id} className="shadow-sm border-slate-100">
                <CardContent className="p-6">
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div className="flex items-start gap-4">
                      <div className="w-12 h-12 rounded-xl bg-emerald-50 flex items-center justify-center">
                        <CheckCircle className="w-6 h-6 text-emerald-600" />
                      </div>
                      <div>
                        <h3 className="font-semibold text-slate-800">
                          {response.assessment_type?.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase())}
                        </h3>
                        <p className="text-sm text-slate-500">
                          Patient: {response.patient_name}
                        </p>
                        <p className="text-sm text-slate-500">
                          By: {response.respondent_name} ({response.respondent_role})
                        </p>
                        {response.completion_date && (
                          <p className="text-xs text-slate-400 mt-1">
                            Completed: {format(parseISO(response.completion_date), 'MMM d, yyyy')}
                          </p>
                        )}
                      </div>
                    </div>
                    <div className="flex flex-col items-end gap-2">
                      {response.subscale_scores && (
                        <div className="flex gap-2">
                          <Badge variant="outline" className="bg-violet-50 text-violet-700">
                            Inattention: {response.subscale_scores.inattention || 0}
                          </Badge>
                          <Badge variant="outline" className="bg-orange-50 text-orange-700">
                            Hyperactivity: {response.subscale_scores.hyperactivity || 0}
                          </Badge>
                        </div>
                      )}
                      <div className="flex gap-2">
                        <Button 
                          variant="outline" 
                          size="sm"
                          onClick={() => setSelectedResponse(response)}
                        >
                          <Eye className="w-4 h-4 mr-1" />
                          View Details
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          className="text-rose-500 hover:text-rose-700 hover:bg-rose-50"
                          onClick={(e) => {
                            e.stopPropagation();
                            if (confirm(`Delete this assessment response for ${response.patient_name}?`)) {
                              deleteResponseMutation.mutate(response.id);
                            }
                          }}
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
            {responses.length === 0 && (
              <div className="text-center py-12 text-slate-500">
                <FileText className="w-16 h-16 mx-auto mb-4 text-slate-300" />
                <p className="text-lg">No completed assessments yet</p>
              </div>
            )}
          </div>
        </TabsContent>

        <TabsContent value="compare" className="mt-6">
          <Card className="shadow-sm border-slate-100">
            <CardHeader>
              <CardTitle>Compare Baseline & Follow-up</CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="grid md:grid-cols-2 gap-6">
                <div className="space-y-3">
                  <Label>Baseline Assessment</Label>
                  <Select
                    value={baselineResponse?.id}
                    onValueChange={(id) => {
                      const response = responses.find(r => r.id === id);
                      setBaselineResponse(response);
                    }}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select baseline" />
                    </SelectTrigger>
                    <SelectContent>
                      {responses
                        .filter(r => r.assessment_type?.includes('vanderbilt'))
                        .map(r => (
                          <SelectItem key={r.id} value={r.id}>
                            {r.patient_name} - {r.assessment_type?.replace(/_/g, ' ')}
                            {r.completion_date && ` (${format(parseISO(r.completion_date), 'MMM d, yyyy')})`}
                          </SelectItem>
                        ))}
                    </SelectContent>
                  </Select>
                  {baselineResponse && (
                    <div className="bg-violet-50 rounded-lg p-3 text-sm">
                      <p className="font-medium">{baselineResponse.patient_name}</p>
                      <p className="text-slate-600">
                        {baselineResponse.assessment_type?.replace(/_/g, ' ')}
                      </p>
                      <p className="text-slate-500 text-xs">
                        by {baselineResponse.respondent_name}
                      </p>
                    </div>
                  )}
                </div>

                <div className="space-y-3">
                  <Label>Follow-up Assessment</Label>
                  <Select
                    value={followUpResponse?.id}
                    onValueChange={(id) => {
                      const response = responses.find(r => r.id === id);
                      setFollowUpResponse(response);
                    }}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select follow-up" />
                    </SelectTrigger>
                    <SelectContent>
                      {responses
                        .filter(r => r.assessment_type?.includes('vanderbilt'))
                        .map(r => (
                          <SelectItem key={r.id} value={r.id}>
                            {r.patient_name} - {r.assessment_type?.replace(/_/g, ' ')}
                            {r.completion_date && ` (${format(parseISO(r.completion_date), 'MMM d, yyyy')})`}
                          </SelectItem>
                        ))}
                    </SelectContent>
                  </Select>
                  {followUpResponse && (
                    <div className="bg-emerald-50 rounded-lg p-3 text-sm">
                      <p className="font-medium">{followUpResponse.patient_name}</p>
                      <p className="text-slate-600">
                        {followUpResponse.assessment_type?.replace(/_/g, ' ')}
                      </p>
                      <p className="text-slate-500 text-xs">
                        by {followUpResponse.respondent_name}
                      </p>
                    </div>
                  )}
                </div>
              </div>

              <Button
                onClick={handleCompareAssessments}
                disabled={!baselineResponse || !followUpResponse}
                className="w-full bg-violet-600 hover:bg-violet-700"
              >
                <GitCompare className="w-4 h-4 mr-2" />
                Compare Assessments
              </Button>

              {comparisonResult && (
                <div className="space-y-4">
                  <div className="flex justify-end">
                    <Button
                      onClick={exportBaselineFollowup}
                      variant="outline"
                      size="sm"
                    >
                      <Download className="w-4 h-4 mr-2" />
                      Export PDF
                    </Button>
                  </div>
                  <div id="baseline-followup-comparison-pdf" className="p-6 bg-white">
                    <div className="mb-4">
                      <h2 className="text-2xl font-bold text-slate-800">{baselineResponse?.patient_name}</h2>
                      <p className="text-slate-600">Baseline vs Follow-up Assessment Comparison</p>
                    </div>
                    <AssessmentComparison 
                      baselineDate={baselineResponse?.completion_date ? format(parseISO(baselineResponse.completion_date), 'MMM d, yyyy') : 'N/A'}
                      followUpDate={followUpResponse?.completion_date ? format(parseISO(followUpResponse.completion_date), 'MMM d, yyyy') : 'N/A'}
                      comparison={comparisonResult}
                    />
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="parent-teacher" className="mt-6">
          <Card className="shadow-sm border-slate-100">
            <CardHeader>
              <CardTitle>Compare Parent & Teacher Reports</CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="grid md:grid-cols-2 gap-6">
                <div className="space-y-3">
                  <Label>Parent Assessment</Label>
                  <Select
                    value={parentResponse?.id}
                    onValueChange={(id) => {
                      const response = responses.find(r => r.id === id);
                      setParentResponse(response);
                    }}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select parent assessment" />
                    </SelectTrigger>
                    <SelectContent>
                      {responses
                        .filter(r => r.assessment_type?.includes('vanderbilt_parent'))
                        .map(r => (
                          <SelectItem key={r.id} value={r.id}>
                            {r.patient_name} - {r.assessment_type?.replace(/_/g, ' ')}
                            {r.completion_date && ` (${format(parseISO(r.completion_date), 'MMM d, yyyy')})`}
                          </SelectItem>
                        ))}
                    </SelectContent>
                  </Select>
                  {parentResponse && (
                    <div className="bg-blue-50 rounded-lg p-3 text-sm">
                      <p className="font-medium">{parentResponse.patient_name}</p>
                      <p className="text-slate-600">
                        {parentResponse.assessment_type?.replace(/_/g, ' ')}
                      </p>
                      <p className="text-slate-500 text-xs">
                        by {parentResponse.respondent_name}
                      </p>
                    </div>
                  )}
                </div>

                <div className="space-y-3">
                  <Label>Teacher Assessment</Label>
                  <Select
                    value={teacherResponse?.id}
                    onValueChange={(id) => {
                      const response = responses.find(r => r.id === id);
                      setTeacherResponse(response);
                    }}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select teacher assessment" />
                    </SelectTrigger>
                    <SelectContent>
                      {responses
                        .filter(r => r.assessment_type?.includes('vanderbilt_teacher'))
                        .map(r => (
                          <SelectItem key={r.id} value={r.id}>
                            {r.patient_name} - {r.assessment_type?.replace(/_/g, ' ')}
                            {r.completion_date && ` (${format(parseISO(r.completion_date), 'MMM d, yyyy')})`}
                          </SelectItem>
                        ))}
                    </SelectContent>
                  </Select>
                  {teacherResponse && (
                    <div className="bg-purple-50 rounded-lg p-3 text-sm">
                      <p className="font-medium">{teacherResponse.patient_name}</p>
                      <p className="text-slate-600">
                        {teacherResponse.assessment_type?.replace(/_/g, ' ')}
                      </p>
                      <p className="text-slate-500 text-xs">
                        by {teacherResponse.respondent_name}
                      </p>
                    </div>
                  )}
                </div>
              </div>

              <Button
                onClick={handleCompareParentTeacher}
                disabled={!parentResponse || !teacherResponse}
                className="w-full bg-violet-600 hover:bg-violet-700"
              >
                <GitCompare className="w-4 h-4 mr-2" />
                Compare Parent & Teacher Reports
              </Button>

              {parentTeacherResult && (
                <div className="space-y-4">
                  <div className="flex justify-end">
                    <Button
                      onClick={exportParentTeacherComparison}
                      variant="outline"
                      size="sm"
                    >
                      <Download className="w-4 h-4 mr-2" />
                      Export PDF
                    </Button>
                  </div>
                  <div id="parent-teacher-comparison-pdf" className="p-6 bg-white">
                    <ParentTeacherComparison comparison={parentTeacherResult} />
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="all" className="mt-6">
          <div className="grid gap-4">
            {assessments.map((assessment) => (
              <Card key={assessment.id} className="shadow-sm border-slate-100">
                <CardContent className="p-6">
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div className="flex items-start gap-4">
                      <div className="w-12 h-12 rounded-xl bg-slate-100 flex items-center justify-center">
                        <ClipboardList className="w-6 h-6 text-slate-600" />
                      </div>
                      <div>
                        <h3 className="font-semibold text-slate-800">
                          {assessment.assessment_type?.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase())}
                        </h3>
                        <p className="text-sm text-slate-500">
                          Patient: {assessment.patient_name} | To: {assessment.recipient_name}
                        </p>
                        <p className="text-xs text-slate-400 mt-1">
                          Created: {assessment.created_date && format(parseISO(assessment.created_date), 'MMM d, yyyy')}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      <Button
                        size="icon"
                        variant="ghost"
                        className="h-8 w-8 text-rose-500 hover:text-rose-700 hover:bg-rose-50"
                        onClick={(e) => {
                          e.stopPropagation();
                          if (confirm(`Delete this assessment for ${assessment.patient_name}?`)) {
                            deleteAssessmentMutation.mutate(assessment.id);
                          }
                        }}
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                      <Badge variant="outline" className={getStatusColor(assessment.status)}>
                        {getStatusIcon(assessment.status)}
                        <span className="ml-1 capitalize">{assessment.status}</span>
                      </Badge>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </TabsContent>
      </Tabs>

      {/* Share Link Dialog */}
      <Dialog open={!!showLinkDialog} onOpenChange={() => setShowLinkDialog(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Share Assessment Link</DialogTitle>
          </DialogHeader>
          {showLinkDialog && (
            <div className="space-y-4 mt-4">
              <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
                <p className="text-sm text-blue-800">
                  <Mail className="w-4 h-4 inline mr-1" />
                  Copy this link and send it via email or text to <strong>{showLinkDialog.recipient_name}</strong>
                </p>
              </div>
              <div className="space-y-2">
                <Label>Recipient</Label>
                <p className="text-sm font-medium">{showLinkDialog.recipient_email || showLinkDialog.recipient_phone}</p>
              </div>
              <div className="space-y-2">
                <Label>Assessment Link</Label>
                <div className="p-3 bg-slate-50 rounded-lg text-sm break-all border border-slate-200">
                  {`${window.location.origin}${createPageUrl('FillAssessment')}?pid=${showLinkDialog.id}&token=${showLinkDialog.access_token}`}
                </div>
              </div>
              <Button 
                className="w-full bg-violet-600 hover:bg-violet-700"
                onClick={() => {
                  copyLinkToClipboard(showLinkDialog);
                }}
              >
                <Copy className="w-4 h-4 mr-2" />
                Copy Link
              </Button>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Response Detail Dialog */}
      <Dialog open={!!selectedResponse} onOpenChange={() => setSelectedResponse(null)}>
        <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Assessment Results</DialogTitle>
          </DialogHeader>
          {selectedResponse && (
            <div className="space-y-6 mt-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-sm text-slate-500">Patient</p>
                  <p className="font-medium">{selectedResponse.patient_name}</p>
                </div>
                <div>
                  <p className="text-sm text-slate-500">Respondent</p>
                  <p className="font-medium">{selectedResponse.respondent_name} ({selectedResponse.respondent_role})</p>
                </div>
              </div>

              {selectedResponse.subscale_scores && (
                <div className="space-y-3">
                  <h4 className="font-semibold">Subscale Scores</h4>
                  <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                    {Object.entries(selectedResponse.subscale_scores).map(([key, value]) => (
                      <div key={key} className="bg-slate-50 rounded-lg p-3">
                        <p className="text-xs text-slate-500 capitalize">{key.replace(/_/g, ' ')}</p>
                        <p className="text-2xl font-bold text-slate-800">{value}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {selectedResponse.responses?.length > 0 && (
                <div className="space-y-3">
                  <h4 className="font-semibold">Individual Responses</h4>
                  <div className="space-y-2 max-h-60 overflow-y-auto">
                    {selectedResponse.responses.map((r, idx) => (
                      <div key={idx} className="flex items-center justify-between py-2 border-b border-slate-100">
                        <p className="text-sm text-slate-600 flex-1 pr-4">{r.question_text}</p>
                        <Badge variant="outline">{r.answer_text || r.answer}</Badge>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
    </SubscriptionGuard>
  );
}