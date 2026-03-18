import { useState } from "react";
import { base44 } from "@/api/base44Client";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { User, Users, GraduationCap, Stethoscope, Loader2 } from "lucide-react";
import { motion } from "framer-motion";
import { cn } from "@/lib/utils";

const ROLES = [
  {
    value: "child",
    label: "Child/Teen",
    icon: User,
    color: "violet",
    description: "Track your own symptoms and progress"
  },
  {
    value: "parent",
    label: "Parent",
    icon: Users,
    color: "emerald",
    description: "Manage your child's care and tracking"
  },
  {
    value: "teacher",
    label: "Teacher",
    icon: GraduationCap,
    color: "amber",
    description: "Monitor student behavior and progress"
  },
  {
    value: "clinician",
    label: "Clinician",
    icon: Stethoscope,
    color: "blue",
    description: "Clinical oversight and patient management"
  }
];

export default function RoleSelector({ currentUser, onRoleSet }) {
  const [selectedRole, setSelectedRole] = useState(currentUser?.data?.user_role || null);
  const queryClient = useQueryClient();

  const updateRoleMutation = useMutation({
    mutationFn: async (role) => {
      await base44.auth.updateMe({ user_role: role });
    },
    onSuccess: async () => {
      // Invalidate the currentUser query so Dashboard refetches it
      queryClient.invalidateQueries({ queryKey: ['currentUser'] });
      // The onRoleSet prop is still useful if there's other logic
      // but invalidating the query is the key for re-rendering Dashboard.
      if (onRoleSet) {
        await onRoleSet();
      }
    }
  });

  const handleRoleSelect = (role) => {
    setSelectedRole(role);
    updateRoleMutation.mutate(role);
  };

  // Hide the selector once a role is set
  if (currentUser?.data?.user_role && !updateRoleMutation.isPending) {
    return null;
  }

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4"
    >
      <Card className="max-w-2xl w-full shadow-2xl">
        <CardHeader className="text-center pb-4">
          <CardTitle className="text-2xl">Welcome to ADHD Care</CardTitle>
          <p className="text-slate-500 mt-2">Please select your role to continue</p>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {ROLES.map((role) => {
              const Icon = role.icon;
              const isSelected = selectedRole === role.value;
              return (
                <motion.button
                  key={role.value}
                  onClick={() => handleRoleSelect(role.value)}
                  disabled={updateRoleMutation.isPending}
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  className={cn(
                    "p-6 rounded-xl border-2 transition-all text-left",
                    "hover:shadow-lg",
                    isSelected
                      ? `border-${role.color}-500 bg-${role.color}-50`
                      : "border-slate-200 hover:border-slate-300"
                  )}
                >
                  <div className="flex items-start gap-4">
                    <div className={cn(
                      "w-12 h-12 rounded-xl flex items-center justify-center",
                      `bg-${role.color}-100`
                    )}>
                      <Icon className={cn("w-6 h-6", `text-${role.color}-600`)} />
                    </div>
                    <div className="flex-1">
                      <h3 className="font-semibold text-slate-800 mb-1">{role.label}</h3>
                      <p className="text-sm text-slate-600">{role.description}</p>
                      {updateRoleMutation.isPending && isSelected && (
                        <div className="flex items-center gap-2 mt-2">
                          <Loader2 className="w-4 h-4 animate-spin text-violet-600" />
                          <span className="text-xs text-violet-600">Setting up...</span>
                        </div>
                      )}
                    </div>
                  </div>
                </motion.button>
              );
            })}
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );
}