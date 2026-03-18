import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { createPageUrl } from "../utils";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Brain, Users, GraduationCap, Stethoscope, Home } from "lucide-react";
import { motion } from "framer-motion";
import { base44 } from "@/api/base44Client";

export default function RoleSelection() {
  const navigate = useNavigate();

  const roles = [
    {
      title: "Child",
      icon: Brain,
      color: "from-violet-500 to-purple-600",
      description: "Track tasks, moods, and earn rewards",
      route: "ChildDashboard",
      roleValue: "child"
    },
    {
      title: "Parent",
      icon: Users,
      color: "from-blue-500 to-cyan-600",
      description: "Monitor progress and manage care",
      route: "ParentDashboard",
      roleValue: "parent"
    },
    {
      title: "Teacher",
      icon: GraduationCap,
      color: "from-emerald-500 to-teal-600",
      description: "Track classroom observations",
      route: "TeacherDashboard",
      roleValue: "teacher"
    },
    {
      title: "Clinician",
      icon: Stethoscope,
      color: "from-rose-500 to-pink-600",
      description: "Manage patient care and assessments",
      route: "Dashboard",
      roleValue: "admin"
    }
  ];

  const handleRoleSelect = async (role) => {
    try {
      // Check if user is authenticated
      const isAuthenticated = await base44.auth.isAuthenticated();
      
      if (!isAuthenticated) {
        // If not logged in, redirect to login with the role as a query parameter
        base44.auth.redirectToLogin(`${createPageUrl("RoleSelection")}?role=${role.roleValue}`);
        return;
      }
      
      // Save the role to user data
      await base44.auth.updateMe({ data: { user_role: role.roleValue } });
      console.log('Role saved:', role.roleValue);
      // Navigate to the appropriate dashboard
      navigate(createPageUrl(role.route));
    } catch (error) {
      console.error('Error saving role:', error);
    }
  };

  // Auto-select role if coming from invitation link
  useEffect(() => {
    const urlParams = new URLSearchParams(window.location.search);
    const preSelectedRole = urlParams.get('role');
    if (preSelectedRole) {
      const role = roles.find(r => r.roleValue === preSelectedRole);
      if (role) {
        handleRoleSelect(role);
      }
    }
  }, []);

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-violet-50/30 to-slate-50 flex items-center justify-center p-6">
      <div className="max-w-4xl w-full">
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center mb-12"
        >
          <button 
            onClick={() => navigate(createPageUrl("Home"))}
            className="flex items-center justify-center gap-3 mb-4 mx-auto hover:opacity-80 transition-opacity group"
          >
            <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-violet-500 to-purple-600 flex items-center justify-center shadow-xl">
              <Brain className="w-8 h-8 text-white" />
            </div>
            <div className="flex items-center gap-2 text-slate-600 group-hover:text-violet-600 transition-colors">
              <Home className="w-5 h-5" />
              <span className="font-medium">Home</span>
            </div>
          </button>
          <h1 className="text-4xl font-bold text-slate-800 mb-3">ADHD Care Management</h1>
          <p className="text-xl text-slate-600">Select your role to continue</p>
        </motion.div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {roles.map((role, idx) => (
            <motion.div
              key={role.title}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: idx * 0.1 }}
            >
              <Card
                className="cursor-pointer hover:shadow-xl transition-all duration-300 hover:-translate-y-1 border-2 hover:border-violet-300"
                onClick={() => handleRoleSelect(role)}
              >
                <CardHeader>
                  <div className={`w-16 h-16 rounded-xl bg-gradient-to-br ${role.color} flex items-center justify-center mb-4 shadow-lg`}>
                    <role.icon className="w-8 h-8 text-white" />
                  </div>
                  <CardTitle className="text-2xl">{role.title}</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-slate-600">{role.description}</p>
                </CardContent>
              </Card>
            </motion.div>
          ))}
        </div>

        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.5 }}
          className="text-center text-sm text-slate-500 mt-8"
        >
          Select your role to access your personalized dashboard
        </motion.p>
      </div>
    </div>
  );
}