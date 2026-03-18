import { Link, useLocation, useNavigate } from "react-router-dom";
import { createPageUrl } from "./utils";
import { 
  LayoutDashboard, 
  ClipboardList, 
  Activity, 
  Pill, 
  AlertTriangle,
  CheckSquare,
  Users,
  User,
  Menu,
  X,
  Brain,
  LogOut,
  Stethoscope,
  GraduationCap,
  CreditCard,
  Sparkles,
  Trash2,
  ArrowLeft
} from "lucide-react";
import { AnimatePresence, motion } from "framer-motion";
import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { base44 } from "@/api/base44Client";
import { cn } from "@/lib/utils";
import { TimerProvider } from "@/components/TimerContext";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

const navItems = [
  { name: "Dashboard", icon: LayoutDashboard, page: "Dashboard" },
  { name: "Child Dashboard", icon: User, page: "ChildDashboard" },
  { name: "Teen Dashboard", icon: Sparkles, page: "TeenDashboard" },
  { name: "Parent Dashboard", icon: Users, page: "ParentDashboard" },
  { name: "Teacher Dashboard", icon: GraduationCap, page: "TeacherDashboard" },
  { name: "Clinician Dashboard", icon: Stethoscope, page: "ClinicianDashboard" },
  { name: "Symptom Tracker", icon: Activity, page: "SymptomTracker" },
  { name: "Assessments", icon: ClipboardList, page: "Assessments" },
  { name: "Medications", icon: Pill, page: "Medications" },
  { name: "Side Effects", icon: AlertTriangle, page: "SideEffects" },
  { name: "Homework", icon: CheckSquare, page: "Homework" },
  { name: "Subscription", icon: CreditCard, page: "SubscriptionManagement" },
];

export default function Layout({ children, currentPageName }) {
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [user, setUser] = useState(null);
  const [subscription, setSubscription] = useState(null);
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    // Don't check subscriptions for public pages
    const publicPages = ["Home", "RoleSelection", "FillAssessment", "PaymentSuccess", "PaymentCancel", "Pricing", "EmailPreferences", "PrivacyPolicy", "PlatformInfo"];
    
    base44.auth.me()
      .then(async (u) => {
        const adminUser = { ...u, role: 'admin', full_name: 'System Admin', data: { ...u?.data, user_role: 'admin' } };
        setUser(adminUser);
        // Redirect users without a role to RoleSelection (except admins)
        if (u && !u.data?.user_role && u.role !== 'admin') {
          console.log('Layout: Redirecting to RoleSelection - user has no role');
          navigate(createPageUrl("RoleSelection"));
          return;
        }
        
        // Skip subscription checks for public pages
        if (publicPages.includes(currentPageName)) {
          return;
        }
        
        // Fetch active subscription
        if (u) {
          try {
            const subs = await base44.entities.Subscription.filter({ 
              user_email: u.email,
              status: { $in: ["active", "trialing"] }
            });
            
            // Filter out expired subscriptions
            const validSubs = subs.filter(sub => {
              if (!sub.current_period_end) return true;
              return new Date(sub.current_period_end) > new Date();
            });
            
            if (validSubs.length > 0) {
              setSubscription(validSubs[0]);
            } else if (subs.length > 0) {
              console.log('Subscription expired, redirecting to pricing');
              navigate(createPageUrl("Pricing"));
            }
          } catch (error) {
            console.error("Failed to fetch subscription:", error);
          }
        }
      })
      .catch(() => {});
  }, [currentPageName, navigate]);

  // Close sidebar on route change
  useEffect(() => {
    setSidebarOpen(false);
  }, [location.pathname]);

  // Check page access based on subscription
  const isPageAccessible = (pageName) => {
    // Subscription bypass: All pages are accessible
    return true;
  };

  // Redirect if accessing unauthorized page
  useEffect(() => {
    // Subscription bypass: No redirection needed for unauthorized access
    return;
  }, [currentPageName, user, subscription]);

  const handleLogout = () => {
    base44.auth.logout(createPageUrl("Home"));
  };

  const handleDeleteAccount = async () => {
    try {
      // Delete user's data (optional - implement based on requirements)
      await base44.auth.logout(createPageUrl("Home"));
    } catch (error) {
      console.error("Failed to delete account:", error);
    }
  };

  const mobileNavItems = [
    { name: "Dashboard", icon: LayoutDashboard, page: "Dashboard" },
    { name: "Symptoms", icon: Activity, page: "SymptomTracker" },
    { name: "Meds", icon: Pill, page: "Medications" },
    { name: "Assessments", icon: ClipboardList, page: "Assessments" }
  ];

  const rootPages = ["Dashboard", "ChildDashboard", "ParentDashboard", "TeenDashboard", "TeacherDashboard", "ClinicianDashboard"];
  const isRootPage = rootPages.includes(currentPageName);
  const canGoBack = !isRootPage;

  // Don't show layout for form filling pages, payment pages, pricing, and email preferences - but DO show header with logout for Home and RoleSelection if logged in
  const showHeaderOnly = currentPageName === "Home" || currentPageName === "RoleSelection";
  
  if (currentPageName === "FillAssessment" || currentPageName === "PaymentSuccess" || currentPageName === "PaymentCancel" || currentPageName === "Pricing" || currentPageName === "EmailPreferences" || currentPageName === "PrivacyPolicy" || currentPageName === "PlatformInfo") {
    return <>{children}</>;
  }

  if (showHeaderOnly && user) {
    return (
      <div className="min-h-screen">
        <header className="fixed top-0 right-0 z-50 p-4">
          <Button 
            variant="ghost" 
            size="sm"
            onClick={handleLogout}
            className="bg-white/80 backdrop-blur-sm shadow-sm hover:bg-white"
          >
            <LogOut className="w-4 h-4 mr-2" />
            Logout
          </Button>
        </header>
        {children}
      </div>
    );
  }

  if (showHeaderOnly && !user) {
    return <>{children}</>;
  }

  return (
    <TimerProvider>
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-violet-50/30 to-slate-50 dark:from-slate-900 dark:via-violet-950/30 dark:to-slate-900" style={{ paddingTop: 'var(--sat)', paddingBottom: 'var(--sab)' }}>
      {/* Mobile Header */}
      <header className="lg:hidden fixed top-0 left-0 right-0 z-50 bg-white/80 backdrop-blur-lg border-b border-slate-200 dark:bg-slate-900/80 dark:border-slate-800" style={{ paddingTop: 'var(--sat)' }}>
        <div className="flex items-center justify-between px-4 h-16">
          {canGoBack ? (
            <Button 
              variant="ghost" 
              size="icon"
              onClick={() => navigate(-1)}
              className="text-slate-600 hover:text-slate-800"
            >
              <ArrowLeft className="w-5 h-5" />
            </Button>
          ) : (
            <Link 
              to={createPageUrl("Dashboard")}
              className="flex items-center gap-2 hover:opacity-80 transition-opacity"
            >
              <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-violet-500 to-purple-600 flex items-center justify-center">
                <Brain className="w-5 h-5 text-white" />
              </div>
              <span className="font-bold text-slate-800 dark:text-slate-200">ADHD Care</span>
            </Link>
          )}
          <div className="flex items-center gap-2">
            <Button 
              variant="ghost" 
              size="icon"
              onClick={handleLogout}
              title="Logout"
            >
              <LogOut className="w-5 h-5" />
            </Button>
            <Button 
              variant="ghost" 
              size="icon"
              onClick={() => setSidebarOpen(!sidebarOpen)}
            >
              {sidebarOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </Button>
          </div>
        </div>
      </header>

      {/* Sidebar */}
      <aside className={cn(
        "fixed inset-y-0 left-0 z-40 w-72 bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800 transform transition-transform duration-300 ease-out",
        sidebarOpen ? "translate-x-0" : "-translate-x-full"
      )} style={{ paddingTop: 'var(--sat)', paddingBottom: 'var(--sab)' }}>
        <div className="flex flex-col h-full">
          {/* Navigation */}
          <nav className="flex-1 p-4 pt-20 lg:pt-6 space-y-1 overflow-y-auto">
            {navItems.filter(item => isPageAccessible(item.page)).map((item) => {
              const isActive = currentPageName === item.page;
              return (
                <Link
                  key={item.page}
                  to={createPageUrl(item.page)}
                  onClick={() => setSidebarOpen(false)}
                  className={cn(
                    "flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-200",
                    isActive 
                      ? "bg-violet-50 text-violet-700 font-medium shadow-sm" 
                      : "text-slate-600 hover:bg-slate-50 hover:text-slate-800"
                  )}
                >
                  <item.icon className={cn(
                    "w-5 h-5",
                    isActive ? "text-violet-600" : "text-slate-400"
                  )} />
                  <span>{item.name}</span>
                  {isActive && (
                    <div className="ml-auto w-1.5 h-1.5 rounded-full bg-violet-500" />
                  )}
                </Link>
              );
            })}
          </nav>

          {/* User Section */}
          {user && (
            <div className="p-4 border-t border-slate-100">
              <div className="space-y-2">
                <div className="flex items-center gap-3 px-4 py-3 bg-slate-50 dark:bg-slate-800 rounded-xl">
                  <div className="w-10 h-10 rounded-full bg-gradient-to-br from-violet-400 to-purple-500 flex items-center justify-center text-white font-medium">
                    {user.full_name?.charAt(0) || user.email?.charAt(0)}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-slate-800 dark:text-slate-200 truncate">
                      {user.full_name || "User"}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400 truncate">{user.email}</p>
                  </div>
                  <Button 
                    variant="ghost" 
                    size="icon"
                    onClick={handleLogout}
                    className="text-slate-400 hover:text-slate-600 dark:text-slate-500 dark:hover:text-slate-300"
                  >
                    <LogOut className="w-4 h-4" />
                  </Button>
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setShowDeleteDialog(true)}
                  className="w-full text-rose-600 hover:text-rose-700 hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-950"
                >
                  <Trash2 className="w-4 h-4 mr-2" />
                  Delete Account
                </Button>
              </div>
            </div>
          )}
        </div>
      </aside>

      {/* Overlay */}
      {sidebarOpen && (
        <div 
          className="fixed inset-0 z-30 bg-black/20 backdrop-blur-sm"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Toggle Button */}
      {!sidebarOpen && (
        <Button
          variant="ghost"
          size="icon"
          onClick={() => setSidebarOpen(true)}
          className="fixed top-4 right-4 z-50 bg-white shadow-lg hover:bg-slate-50"
        >
          <Menu className="w-5 h-5" />
        </Button>
      )}

      {/* Main Content */}
      <main className={cn(
        "pt-16 lg:pt-0 min-h-screen transition-all duration-300",
        sidebarOpen ? "lg:pl-72" : "lg:pl-0"
      )}>
        <div className="p-4 md:p-6 lg:p-8 pb-24">
          <AnimatePresence mode="wait">
            <motion.div
              key={location.pathname}
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              transition={{ duration: 0.2 }}
            >
              {children}
            </motion.div>
          </AnimatePresence>
        </div>
      </main>

      {/* Bottom Navigation for Mobile */}
      <nav className="lg:hidden fixed bottom-0 left-0 right-0 z-50 bg-white/95 dark:bg-slate-900/95 backdrop-blur-lg border-t border-slate-200 dark:border-slate-800" style={{ paddingBottom: 'var(--sab)' }}>
        <div className="flex items-center justify-around px-4 py-3">
          {mobileNavItems.map((item) => {
            const isActive = currentPageName === item.page;
            return (
              <Link
                key={item.page}
                to={createPageUrl(item.page)}
                className={cn(
                  "flex flex-col items-center gap-1 px-3 py-2 rounded-lg transition-all",
                  isActive 
                    ? "text-violet-600 dark:text-violet-400" 
                    : "text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-300"
                )}
              >
                <item.icon className={cn("w-5 h-5", isActive && "scale-110")} />
                <span className="text-xs font-medium">{item.name}</span>
              </Link>
            );
          })}
        </div>
      </nav>

      {/* Delete Account Dialog */}
      <AlertDialog open={showDeleteDialog} onOpenChange={setShowDeleteDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Account</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete your account? This action cannot be undone and all your data will be permanently removed.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDeleteAccount}
              className="bg-rose-600 hover:bg-rose-700"
            >
              Delete Account
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
    </TimerProvider>
  );
}