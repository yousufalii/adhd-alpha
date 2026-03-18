import { useEffect, useState, useRef } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { createPageUrl } from "@/utils";
import StatsCard from "@/components/ui/StatsCard";
import RoleSelector from "@/components/dashboard/RoleSelector";
import ChildDashboard from "./ChildDashboard";
import ParentDashboard from "./ParentDashboard";
import SubscriptionGuard from "@/components/utils/SubscriptionGuard";
import { 
  Activity, 
  ClipboardList, 
  Pill, 
  CheckSquare,
  TrendingUp,
  Calendar,
  ArrowRight,
  AlertCircle,
  Users,
  Clock
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { format, isToday, parseISO } from "date-fns";
import { motion } from "framer-motion";

export default function Dashboard() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [isPulling, setIsPulling] = useState(false);
  const startY = useRef(0);
  const pullDistance = useRef(0);
  
  // const { data: user, isLoading: userLoading, error } = useQuery({
  //   queryKey: ['currentUser'],
  //   queryFn: () => base44.auth.me(),
  //   retry: false,
  //   staleTime: 5 * 60 * 1000,
  //   cacheTime: 10 * 60 * 1000,
  // });

  const user = { role: 'admin', full_name: 'System Admin', data: { user_role: 'admin' } };
  const userLoading = false;
  const error = null;

  // Redirect to home if not authenticated
  useEffect(() => {
    // if (error && !userLoading) {
    //   navigate(createPageUrl("Home"));
    // }
  }, [error, userLoading, navigate]);

  // Redirect to role selection if user has no role set
  useEffect(() => {
    if (user && !user.data?.user_role && user.role !== 'admin') {
      navigate(createPageUrl("RoleSelection"));
    }
  }, [user, navigate]);

  // Pull-to-refresh logic
  useEffect(() => {
    const handleTouchStart = (e) => {
      if (window.scrollY === 0) {
        startY.current = e.touches[0].clientY;
      }
    };

    const handleTouchMove = (e) => {
      if (window.scrollY === 0 && startY.current > 0) {
        const currentY = e.touches[0].clientY;
        pullDistance.current = currentY - startY.current;
        
        if (pullDistance.current > 0 && pullDistance.current < 100) {
          setIsPulling(true);
        }
      }
    };

    const handleTouchEnd = () => {
      if (pullDistance.current > 80) {
        queryClient.invalidateQueries();
        setTimeout(() => setIsPulling(false), 500);
      } else {
        setIsPulling(false);
      }
      startY.current = 0;
      pullDistance.current = 0;
    };

    window.addEventListener('touchstart', handleTouchStart, { passive: true });
    window.addEventListener('touchmove', handleTouchMove, { passive: true });
    window.addEventListener('touchend', handleTouchEnd);
    
    return () => {
      window.removeEventListener('touchstart', handleTouchStart);
      window.removeEventListener('touchmove', handleTouchMove);
      window.removeEventListener('touchend', handleTouchEnd);
    };
  }, [queryClient]);

  const { data: symptomLogs = [] } = useQuery({
    queryKey: ['symptomLogs'],
    queryFn: () => base44.entities.SymptomLog.list('-created_date', 10)
  });

  const { data: assessments = [] } = useQuery({
    queryKey: ['assessments'],
    queryFn: () => base44.entities.Assessment.list('-created_date', 10)
  });

  const { data: medications = [] } = useQuery({
    queryKey: ['medications'],
    queryFn: () => base44.entities.Medication.filter({ is_active: true })
  });

  const { data: medicationLogs = [] } = useQuery({
    queryKey: ['medicationLogs'],
    queryFn: () => base44.entities.MedicationLog.list('-created_date', 20)
  });

  const { data: homeworkTasks = [] } = useQuery({
    queryKey: ['homeworkTasks'],
    queryFn: () => base44.entities.HomeworkTask.list('-created_date', 10)
  });

  const { data: patients = [] } = useQuery({
    queryKey: ['patients'],
    queryFn: () => base44.entities.Patient.list('-created_date')
  });

  const todayLogs = medicationLogs.filter(log => {
    try {
      return isToday(parseISO(log.date));
    } catch {
      return false;
    }
  });

  const adherenceRate = todayLogs.length > 0 
    ? Math.round((todayLogs.filter(l => l.status === 'taken').length / todayLogs.length) * 100)
    : 0;

  const pendingAssessments = assessments.filter(a => a.status === 'pending' || a.status === 'sent');
  const pendingHomework = homeworkTasks.filter(t => t.status !== 'completed');

  const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: { staggerChildren: 0.1 }
    }
  };

  const itemVariants = {
    hidden: { opacity: 0, y: 20 },
    visible: { opacity: 1, y: 0 }
  };

  const userRole = user?.data?.user_role || user?.role;

  // Show child dashboard for child/teen role (no subscription required)
  if (userRole === "child") {
    return <ChildDashboard />;
  }

  // Show parent dashboard for parent role
  if (userRole === "parent") {
    return <ParentDashboard />;
  }

  // Default dashboard view
  return (
    <>
      {/* Pull-to-refresh indicator */}
      {isPulling && (
        <div className="fixed top-20 left-1/2 transform -translate-x-1/2 bg-violet-600 text-white px-4 py-2 rounded-full shadow-lg z-50">
          <div className="flex items-center gap-2">
            <div className="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent" />
            <span className="text-sm">Refreshing...</span>
          </div>
        </div>
      )}
      
      <motion.div 
        className="space-y-8"
        variants={containerVariants}
        initial="hidden"
        animate="visible"
      >
        {/* Header */}
        <motion.div variants={itemVariants}>
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold text-slate-800">
                Welcome back{user?.full_name ? `, ${user.full_name.split(' ')[0]}` : ''}
              </h1>
              <p className="text-slate-500 mt-1">Here's an overview of your ADHD management dashboard</p>
            </div>
            {user?.data?.user_role && (
              <Badge variant="outline" className="text-sm capitalize px-3 py-1">
                {user.data.user_role === 'child' ? 'Child/Teen' : user.data.user_role}
              </Badge>
            )}
          </div>
        </motion.div>

      {/* Stats Grid */}
      <motion.div 
        className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4"
        variants={itemVariants}
      >
        <StatsCard
          title="Active Patients"
          value={patients.length}
          icon={Users}
          iconClassName="bg-violet-50 text-violet-600"
          onClick={() => navigate(createPageUrl("Patients"))}
        />
        <StatsCard
          title="Symptom Logs"
          value={symptomLogs.length}
          subtitle="This week"
          icon={Activity}
          iconClassName="bg-emerald-50 text-emerald-600"
          onClick={() => navigate(createPageUrl("SymptomTracker"))}
        />
        <StatsCard
          title="Med Adherence"
          value={`${adherenceRate}%`}
          subtitle="Today"
          icon={Pill}
          iconClassName="bg-amber-50 text-amber-600"
          trend={adherenceRate >= 80 ? "On track" : "Needs attention"}
          trendUp={adherenceRate >= 80}
          onClick={() => navigate(createPageUrl("Medications"))}
        />
        <StatsCard
          title="Pending Tasks"
          value={pendingHomework.length}
          icon={CheckSquare}
          iconClassName="bg-rose-50 text-rose-600"
          onClick={() => navigate(createPageUrl("Homework"))}
        />
      </motion.div>

      {/* Main Content Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Recent Activity */}
        <motion.div variants={itemVariants} className="lg:col-span-2">
          <Card className="shadow-sm border-slate-100">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-lg font-semibold">Recent Symptom Logs</CardTitle>
              <Link to={createPageUrl("SymptomTracker")}>
                <Button variant="ghost" size="sm" className="text-violet-600 hover:text-violet-700">
                  View all <ArrowRight className="ml-1 w-4 h-4" />
                </Button>
              </Link>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {symptomLogs.slice(0, 5).map((log, idx) => (
                  <div 
                    key={log.id}
                    className="flex items-center justify-between p-4 bg-slate-50 rounded-xl hover:bg-slate-100 transition-colors cursor-pointer"
                    onClick={() => navigate(`${createPageUrl("SymptomTracker")}?logId=${log.id}`)}
                  >
                    <div className="flex items-center gap-4">
                      <div className="w-10 h-10 rounded-full bg-violet-100 flex items-center justify-center">
                        <Activity className="w-5 h-5 text-violet-600" />
                      </div>
                      <div>
                        <p className="font-medium text-slate-800">
                          {log.reporter_role?.charAt(0).toUpperCase() + log.reporter_role?.slice(1)} Report
                        </p>
                        <p className="text-sm text-slate-500">
                          {log.date && format(parseISO(log.date), 'MMM d, yyyy')} • {log.time_of_day}
                        </p>
                      </div>
                    </div>
                    <Badge variant="outline" className={
                      log.overall_rating >= 7 ? "bg-emerald-50 text-emerald-700 border-emerald-200" :
                      log.overall_rating >= 4 ? "bg-amber-50 text-amber-700 border-amber-200" :
                      "bg-rose-50 text-rose-700 border-rose-200"
                    }>
                      Rating: {log.overall_rating || "N/A"}/10
                    </Badge>
                  </div>
                ))}
                {symptomLogs.length === 0 && (
                  <div className="text-center py-8 text-slate-500">
                    <Activity className="w-12 h-12 mx-auto mb-3 text-slate-300" />
                    <p>No symptom logs yet</p>
                    <Link to={createPageUrl("SymptomTracker")}>
                      <Button variant="link" className="text-violet-600">
                        Log your first symptoms
                      </Button>
                    </Link>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </motion.div>

        {/* Pending Assessments */}
        <motion.div variants={itemVariants}>
          <Card className="shadow-sm border-slate-100">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-lg font-semibold">Assessments</CardTitle>
              <Link to={createPageUrl("Assessments")}>
                <Button variant="ghost" size="sm" className="text-violet-600 hover:text-violet-700">
                  <ArrowRight className="w-4 h-4" />
                </Button>
              </Link>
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
                          {assessment.recipient_name} ({assessment.recipient_role})
                        </p>
                      </div>
                      <Badge variant="outline" className="text-xs bg-white">
                        {assessment.status}
                      </Badge>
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
        </motion.div>
      </div>

      {/* Quick Actions */}
      <motion.div variants={itemVariants}>
        <Card className="shadow-sm border-slate-100 bg-gradient-to-r from-violet-500 to-purple-600 text-white">
          <CardContent className="p-6">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div>
                <h3 className="text-xl font-semibold">Quick Actions</h3>
                <p className="text-violet-200 mt-1">Start tracking or send an assessment</p>
              </div>
              <div className="flex flex-wrap gap-3">
                <Link to={createPageUrl("SymptomTracker")}>
                  <Button className="bg-white text-violet-600 hover:bg-violet-50">
                    <Activity className="w-4 h-4 mr-2" />
                    Log Symptoms
                  </Button>
                </Link>
                <Link to={createPageUrl("Assessments")}>
                  <Button className="bg-white text-violet-600 hover:bg-violet-50">
                    <ClipboardList className="w-4 h-4 mr-2" />
                    Send Assessment
                  </Button>
                </Link>
                <Link to={createPageUrl("Medications")}>
                  <Button className="bg-white text-violet-600 hover:bg-violet-50">
                    <Pill className="w-4 h-4 mr-2" />
                    Log Medication
                  </Button>
                </Link>
              </div>
            </div>
          </CardContent>
        </Card>
      </motion.div>
      </motion.div>
    </>
  );
}