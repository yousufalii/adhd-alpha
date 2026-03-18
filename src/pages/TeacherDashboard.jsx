import { useState, useEffect, useRef } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useNavigate, Link } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import QuickSnapshot from "@/components/teacher/QuickSnapshot";
import AcademicTracker from "@/components/teacher/AcademicTracker";
import ObservationLog from "@/components/teacher/ObservationLog";
import InterventionTracker from "@/components/teacher/InterventionTracker";
import { logAudit } from "@/components/utils/auditLog";
import { 
  GraduationCap, 
  Clock, 
  CheckSquare, 
  Flag,
  TrendingUp,
  Users,
  AlertCircle,
  FileText,
  Eye,
  Bell,
  BellOff,
  BookOpen
} from "lucide-react";
import { format } from "date-fns";
import { motion } from "framer-motion";
import { toast } from "sonner";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

export default function TeacherDashboard() {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const [selectedStudent, setSelectedStudent] = useState(null);
  const [activeTab, setActiveTab] = useState("snapshot");
  const [showAddStudent, setShowAddStudent] = useState(false);
  const [selectedConcern, setSelectedConcern] = useState(null);
  const [concernNotes, setConcernNotes] = useState("");
  const [studentForm, setStudentForm] = useState({
    name: "",
    date_of_birth: "",
    grade: "",
    subject: "",
    teacher_name: "",
    teacher_email: "",
    notes: ""
  });
  const [notificationsEnabled, setNotificationsEnabled] = useState(() => {
    const saved = localStorage.getItem('teacherNotificationsEnabled');
    return saved !== null ? JSON.parse(saved) : true;
  });

  const { data: user } = useQuery({
    queryKey: ['currentUser'],
    queryFn: async () => {
      const currentUser = await base44.auth.me();
      
      // Set normalized email for RLS matching
      if (currentUser && currentUser.email) {
        const normalizedEmail = currentUser.email.toLowerCase().trim();
        if (!currentUser.data?.teacher_email_normalized || currentUser.data.teacher_email_normalized !== normalizedEmail) {
          await base44.auth.updateMe({
            teacher_email_normalized: normalizedEmail
          });
          currentUser.data = {
            ...currentUser.data,
            teacher_email_normalized: normalizedEmail
          };
        }
      }
      
      return currentUser;
    }
  });

  const commonSubjects = [
    "Mathematics",
    "English Language Arts",
    "Science",
    "Social Studies",
    "Reading",
    "Writing",
    "Physical Education",
    "Art",
    "Music",
    "Computer Science",
    "Foreign Language",
    "Special Education",
    "Other"
  ];

  const { data: patients = [], refetch: refetchPatients } = useQuery({
    queryKey: ['patients', user?.email],
    queryFn: async () => {
      if (!user?.email) return [];
      const normalizedEmail = user.email.toLowerCase().trim();
      console.log('🔍 Fetching patients for teacher:', normalizedEmail);
      
      // Get all patients and filter client-side by normalized email
      const allPatients = await base44.entities.Patient.list();
      console.log('📊 All patients returned by RLS:', allPatients.length);
      console.log('📋 Patient teacher emails:', allPatients.map(p => ({ name: p.name, teacher_email: p.teacher_email })));
      
      const result = allPatients.filter(p => 
        p.teacher_email && p.teacher_email.toLowerCase().trim() === normalizedEmail
      );
      console.log('✅ Patients matched for teacher:', result.length, result);
      return result;
    },
    enabled: !!user?.email,
    refetchInterval: 5000 // Auto-refresh every 5 seconds
  });

  const { data: symptomLogs = [] } = useQuery({
    queryKey: ['symptomLogs'],
    queryFn: () => base44.entities.SymptomLog.list('-created_date', 100)
  });

  const { data: assessments = [] } = useQuery({
    queryKey: ['assessments'],
    queryFn: () => base44.entities.Assessment.list('-created_date')
  });

  const addStudentMutation = useMutation({
    mutationFn: async (data) => {
      // Calculate age from date of birth
      const dob = new Date(data.date_of_birth);
      const today = new Date();
      const age = Math.floor((today - dob) / (365.25 * 24 * 60 * 60 * 1000));

      const patient = await base44.entities.Patient.create({
        name: data.name,
        date_of_birth: data.date_of_birth,
        age: age,
        grade: data.grade,
        teacher_name: data.teacher_name,
        teacher_email: data.teacher_email,
        notes: data.notes ? `Subject: ${data.subject}\n\n${data.notes}` : `Subject: ${data.subject}`
      });

      return patient;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['patients'] });
      setShowAddStudent(false);
      setStudentForm({
        name: "",
        date_of_birth: "",
        grade: "",
        subject: "",
        teacher_name: "",
        teacher_email: "",
        notes: ""
      });
      toast.success('Student added successfully!');
    },
    onError: (error) => {
      toast.error('Failed to add student', {
        description: error.message
      });
    }
  });

  // myStudents is now the same as patients since we filter in the query
  const myStudents = patients;

  const pendingAssessments = assessments.filter(
    a => (a.status === 'pending' || a.status === 'sent') && a.recipient_role === 'teacher'
  );

  const recentLogs = symptomLogs.filter(
    s => s.reporter_role === 'teacher'
  ).slice(0, 5);

  // Track previous counts for notifications
  const prevCountsRef = useRef({
    students: myStudents.length,
    assessments: pendingAssessments.length
  });

  // Notification logic
  useEffect(() => {
    if (!notificationsEnabled) return;

    const prev = prevCountsRef.current;
    const currentStudents = myStudents.length;
    const currentAssessments = pendingAssessments.length;

    // Check for new students
    if (currentStudents > prev.students) {
      const newCount = currentStudents - prev.students;
      toast.success(`${newCount} new student${newCount > 1 ? 's' : ''} assigned`, {
        description: 'Check "My Students" for details',
        icon: <Users className="w-4 h-4" />
      });
    }

    // Check for new pending assessments
    if (currentAssessments > prev.assessments) {
      const newCount = currentAssessments - prev.assessments;
      toast.info(`${newCount} new assessment${newCount > 1 ? 's' : ''} pending`, {
        description: 'Review and complete when ready',
        icon: <FileText className="w-4 h-4" />
      });
    }

    // Update ref for next comparison
    prevCountsRef.current = {
      students: currentStudents,
      assessments: currentAssessments
    };
  }, [myStudents.length, pendingAssessments.length, notificationsEnabled]);

  // Handle notification toggle
  const handleNotificationToggle = (enabled) => {
    setNotificationsEnabled(enabled);
    localStorage.setItem('teacherNotificationsEnabled', JSON.stringify(enabled));
    toast.success(enabled ? 'Notifications enabled' : 'Notifications disabled');
  };

  // Handle sending alert
  const handleSendAlert = async () => {
    if (!selectedConcern || !selectedStudent) {
      toast.error('Please select a concern type');
      return;
    }

    try {
      // Create a symptom log entry with the flag
      await base44.entities.SymptomLog.create({
        patient_id: selectedStudent.id,
        reporter_role: 'teacher',
        date: format(new Date(), 'yyyy-MM-dd'),
        notes: `FLAG FOR REVIEW: ${selectedConcern}\n\n${concernNotes || 'No additional notes'}`,
        overall_rating: 1
      });

      toast.success('Alert sent successfully', {
        description: 'Parents and clinician have been notified'
      });

      setSelectedConcern(null);
      setConcernNotes("");
    } catch (error) {
      toast.error('Failed to send alert', {
        description: error.message
      });
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-3xl font-bold text-slate-800">Teacher Dashboard</h1>
          <p className="text-slate-500 mt-1">Quick, classroom-focused tracking tools</p>
        </div>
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
      </div>

      {/* Quick Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-slate-500">My Students</p>
                <p className="text-3xl font-bold text-slate-800">{myStudents.length}</p>
              </div>
              <div className="w-12 h-12 rounded-xl bg-amber-50 flex items-center justify-center">
                <Users className="w-6 h-6 text-amber-600" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-slate-500">Pending Assessments</p>
                <p className="text-3xl font-bold text-slate-800">{pendingAssessments.length}</p>
              </div>
              <div className="w-12 h-12 rounded-xl bg-blue-50 flex items-center justify-center">
                <FileText className="w-6 h-6 text-blue-600" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-slate-500">This Week Logs</p>
                <p className="text-3xl font-bold text-slate-800">{recentLogs.length}</p>
              </div>
              <div className="w-12 h-12 rounded-xl bg-violet-50 flex items-center justify-center">
                <TrendingUp className="w-6 h-6 text-violet-600" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-slate-500">Avg Time/Check-in</p>
                <p className="text-3xl font-bold text-slate-800">45s</p>
              </div>
              <div className="w-12 h-12 rounded-xl bg-emerald-50 flex items-center justify-center">
                <Clock className="w-6 h-6 text-emerald-600" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Link to={createPageUrl("Homework")}>
          <Card className="hover:shadow-md transition-all duration-300 cursor-pointer">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-slate-500">Homework/Tasks</p>
                  <p className="text-xl font-bold text-slate-800 mt-1">Quick Link</p>
                </div>
                <div className="w-12 h-12 rounded-xl bg-violet-50 flex items-center justify-center">
                  <BookOpen className="w-6 h-6 text-violet-600" />
                </div>
              </div>
            </CardContent>
          </Card>
        </Link>
      </div>

      {/* Main Content */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Student List */}
        <div className="lg:col-span-1 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="font-semibold text-slate-800">My Students</h3>
            <div className="flex items-center gap-2">
              <span className="text-sm text-slate-500">({myStudents.length})</span>
              <Button 
                size="sm" 
                variant="outline"
                className="h-8 w-8 p-0"
                onClick={() => setShowAddStudent(true)}
              >
                +
              </Button>
            </div>
          </div>
          
          <div className="space-y-2 max-h-[600px] overflow-y-auto">
            {myStudents.map((student) => (
              <motion.div
                key={student.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
              >
                <Card 
                  className={`cursor-pointer transition-all hover:shadow-md ${
                    selectedStudent?.id === student.id ? 'ring-2 ring-amber-500' : ''
                  }`}
                  onClick={() => {
                    setSelectedStudent(student);
                    logAudit({
                      action: 'view_patient',
                      patientId: student.id,
                      patientName: student.name,
                      details: 'Teacher viewed student record'
                    });
                  }}
                >
                  <CardContent className="p-4">
                    <div className="flex items-start justify-between">
                      <div>
                        <h4 className="font-semibold text-slate-800">{student.name}</h4>
                        <p className="text-xs text-slate-500 mt-1">
                          Grade: {student.grade || 'N/A'}
                        </p>
                        <div className="flex gap-2 mt-2">
                          {symptomLogs.filter(s => s.patient_id === student.id && s.reporter_role === 'teacher').length > 0 && (
                            <span className="text-xs px-2 py-1 bg-emerald-100 text-emerald-700 rounded">
                              {symptomLogs.filter(s => s.patient_id === student.id && s.reporter_role === 'teacher').length} logs
                            </span>
                          )}
                        </div>
                      </div>
                      <Eye className="w-4 h-4 text-slate-400" />
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            ))}
            
            {myStudents.length === 0 && (
              <Card>
                <CardContent className="p-8 text-center">
                  <Users className="w-12 h-12 mx-auto mb-3 text-slate-300" />
                  <p className="text-slate-500">No students assigned yet</p>
                </CardContent>
              </Card>
            )}
          </div>
        </div>

        {/* Student Details/Tools */}
        <div className="lg:col-span-2">
          {selectedStudent ? (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center justify-between">
                  <div>
                    <h2 className="text-xl font-bold">{selectedStudent.name}</h2>
                    <p className="text-sm text-slate-500 font-normal">Grade: {selectedStudent.grade || 'N/A'}</p>
                  </div>
                </CardTitle>
              </CardHeader>
              <CardContent>
                <Tabs value={activeTab} onValueChange={setActiveTab}>
                  <TabsList className="grid grid-cols-5 gap-2 mb-6">
                    <TabsTrigger value="snapshot" className="text-xs">
                      <Clock className="w-3 h-3 mr-1" />
                      Quick Check
                    </TabsTrigger>
                    <TabsTrigger value="academic" className="text-xs">
                      <CheckSquare className="w-3 h-3 mr-1" />
                      Academic
                    </TabsTrigger>
                    <TabsTrigger value="observation" className="text-xs">
                      <Eye className="w-3 h-3 mr-1" />
                      Observe
                    </TabsTrigger>
                    <TabsTrigger value="intervention" className="text-xs">
                      <TrendingUp className="w-3 h-3 mr-1" />
                      Support
                    </TabsTrigger>
                    <TabsTrigger value="alert" className="text-xs">
                      <Flag className="w-3 h-3 mr-1" />
                      Flag
                    </TabsTrigger>
                  </TabsList>

                  <TabsContent value="snapshot">
                    <QuickSnapshot student={selectedStudent} />
                  </TabsContent>

                  <TabsContent value="academic">
                    <AcademicTracker student={selectedStudent} />
                  </TabsContent>

                  <TabsContent value="observation">
                    <ObservationLog student={selectedStudent} />
                  </TabsContent>

                  <TabsContent value="intervention">
                    <InterventionTracker student={selectedStudent} />
                  </TabsContent>

                  <TabsContent value="alert">
                    <Card className="border-amber-200 bg-amber-50">
                      <CardContent className="p-6 space-y-4">
                        <div className="flex items-start gap-3">
                          <AlertCircle className="w-5 h-5 text-amber-600 mt-1" />
                          <div>
                            <h3 className="font-semibold text-slate-800">Flag for Review</h3>
                            <p className="text-sm text-slate-600 mt-1">
                              Alert parents and clinician about significant concerns
                            </p>
                          </div>
                        </div>

                        <div className="space-y-2">
                          <label className="text-sm font-medium text-slate-700">Concern Type</label>
                          <div className="grid grid-cols-2 gap-2">
                            {[
                              'Significant decline',
                              'Increased disruption', 
                              'Emotional concerns',
                              'Peer conflict',
                              'Safety concerns',
                              'Other'
                            ].map(concern => (
                              <Button 
                                key={concern} 
                                variant={selectedConcern === concern ? "default" : "outline"}
                                className={`justify-start text-sm ${selectedConcern === concern ? 'bg-amber-600 hover:bg-amber-700' : ''}`}
                                onClick={() => setSelectedConcern(concern)}
                              >
                                <Flag className="w-3 h-3 mr-2" />
                                {concern}
                              </Button>
                            ))}
                          </div>
                        </div>

                        {selectedConcern && (
                          <div className="space-y-2">
                            <label className="text-sm font-medium text-slate-700">Additional Details (Optional)</label>
                            <Textarea
                              placeholder="Provide any additional context..."
                              value={concernNotes}
                              onChange={(e) => setConcernNotes(e.target.value)}
                              rows={3}
                            />
                          </div>
                        )}

                        <div className="p-3 bg-white rounded-lg border border-amber-200">
                          <p className="text-xs text-slate-600">
                            <strong>Privacy Note:</strong> This flag triggers parent/clinician review. 
                            No diagnostic language or medical recommendations should be included.
                          </p>
                        </div>

                        <Button 
                          className="w-full bg-amber-600 hover:bg-amber-700"
                          onClick={handleSendAlert}
                          disabled={!selectedConcern}
                        >
                          Send Alert
                        </Button>
                      </CardContent>
                    </Card>
                  </TabsContent>
                </Tabs>
              </CardContent>
            </Card>
          ) : (
            <Card>
              <CardContent className="p-12 text-center">
                <GraduationCap className="w-16 h-16 mx-auto mb-4 text-slate-300" />
                <p className="text-lg text-slate-600">Select a student to begin</p>
                <p className="text-sm text-slate-500 mt-2">
                  Choose a student from the list to access quick check-ins and tracking tools
                </p>
              </CardContent>
            </Card>
          )}
        </div>
      </div>

      {/* Pending Assessments */}
      {pendingAssessments.length > 0 && (
        <Card className="border-blue-200 bg-blue-50">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg">
              <FileText className="w-5 h-5 text-blue-600" />
              Pending Assessments
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {pendingAssessments.slice(0, 3).map(assessment => (
                <div key={assessment.id} className="p-3 bg-white rounded-lg flex items-center justify-between">
                  <div>
                    <p className="font-medium text-slate-800">{assessment.patient_name}</p>
                    <p className="text-sm text-slate-500">
                      {assessment.assessment_type?.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase())}
                    </p>
                  </div>
                  <Button 
                    size="sm" 
                    className="bg-blue-600 hover:bg-blue-700"
                    onClick={() => {
                      const url = assessment.assessment_type === 'vanderbilt_teacher'
                        ? 'https://www.caringpediatrics.org/storage/app/media/forms/cpp-08-vanderbilt-initial-teacherinformant.pdf'
                        : 'https://www.caringpediatrics.org/storage/app/media/forms/cpp-06-vanderbilt-initial-parentinformant.pdf';
                      window.open(url, '_blank');
                    }}
                  >
                    Complete
                  </Button>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Add Student Dialog */}
      <Dialog open={showAddStudent} onOpenChange={setShowAddStudent}>
        <DialogContent className="max-w-md max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Add New Student</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 mt-4">
            <div className="space-y-2">
              <Label>Student Name *</Label>
              <Input
                placeholder="Enter student name"
                value={studentForm.name}
                onChange={(e) => setStudentForm({...studentForm, name: e.target.value})}
              />
            </div>

            <div className="space-y-2">
              <Label>Date of Birth *</Label>
              <Input
                type="date"
                value={studentForm.date_of_birth}
                onChange={(e) => setStudentForm({...studentForm, date_of_birth: e.target.value})}
              />
            </div>

            <div className="space-y-2">
              <Label>Grade</Label>
              <Input
                placeholder="e.g., 5th Grade"
                value={studentForm.grade}
                onChange={(e) => setStudentForm({...studentForm, grade: e.target.value})}
              />
            </div>

            <div className="space-y-2">
              <Label>Subject *</Label>
              <Select 
                value={studentForm.subject}
                onValueChange={(v) => setStudentForm({...studentForm, subject: v})}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select subject" />
                </SelectTrigger>
                <SelectContent>
                  {commonSubjects.map(subject => (
                    <SelectItem key={subject} value={subject}>{subject}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label>Your Name (Teacher)</Label>
              <Input
                placeholder="Enter your name"
                value={studentForm.teacher_name}
                onChange={(e) => setStudentForm({...studentForm, teacher_name: e.target.value})}
              />
            </div>

            <div className="space-y-2">
              <Label>Your Email (Teacher)</Label>
              <Input
                type="email"
                placeholder="your.email@school.com"
                value={studentForm.teacher_email}
                onChange={(e) => setStudentForm({...studentForm, teacher_email: e.target.value})}
              />
            </div>

            <div className="space-y-2">
              <Label>Additional Notes</Label>
              <Textarea
                placeholder="Any relevant information about the student..."
                value={studentForm.notes}
                onChange={(e) => setStudentForm({...studentForm, notes: e.target.value})}
                rows={3}
              />
            </div>

            <Button
              onClick={() => addStudentMutation.mutate(studentForm)}
              disabled={!studentForm.name || !studentForm.date_of_birth || !studentForm.subject || addStudentMutation.isPending}
              className="w-full bg-amber-600 hover:bg-amber-700"
            >
              {addStudentMutation.isPending ? "Adding..." : "Add Student"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}