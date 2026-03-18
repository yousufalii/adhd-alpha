import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { createPageUrl } from "../utils";
import { base44 } from "@/api/base44Client";

export default function Index() {
  const navigate = useNavigate();

  useEffect(() => {
    const checkAuthAndRedirect = async () => {
      try {
        const isAuthenticated = await base44.auth.isAuthenticated();
        
        if (!isAuthenticated) {
          navigate(createPageUrl("Home"));
          return;
        }

        const user = await base44.auth.me();
        const userRole = user.data?.user_role || user.role;

        if (userRole && (userRole === 'parent' || userRole === 'child' || userRole === 'admin' || userRole === 'teacher' || userRole === 'clinician')) {
          navigate(createPageUrl("Dashboard"));
        } else {
          navigate(createPageUrl("RoleSelection"));
        }
      } catch (error) {
        navigate(createPageUrl("Home"));
      }
    };

    checkAuthAndRedirect();
  }, [navigate]);

  // Loading state while checking auth
  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-50 via-violet-50/30 to-slate-50">
      <div className="text-center">
        <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-violet-500 to-purple-600 flex items-center justify-center shadow-xl mx-auto mb-4 animate-pulse">
          <svg className="w-8 h-8 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
          </svg>
        </div>
        <p className="text-slate-600">Loading...</p>
      </div>
    </div>
  );
}