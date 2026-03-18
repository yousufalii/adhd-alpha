import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { base44 } from "@/api/base44Client";
import { createPageUrl } from "../utils";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Target, BookOpen, Brain, Heart, TrendingUp, Settings } from "lucide-react";
import GoalTracker from "@/components/teen-dashboard/GoalTracker";
import MoodJournal from "@/components/teen-dashboard/MoodJournal";
import MedicationManager from "@/components/teen-dashboard/MedicationManager";
import ADHDHacks from "@/components/teen-dashboard/ADHDHacks";
import MindfulnessTools from "@/components/teen-dashboard/MindfulnessTools";
import AcademicPlanner from "@/components/teen-dashboard/AcademicPlanner";
import DataInsights from "@/components/teen-dashboard/DataInsights";
import ThemeCustomizer from "@/components/teen-dashboard/ThemeCustomizer";

export default function TeenDashboard() {
  const navigate = useNavigate();
  const [user, setUser] = useState(null);
  const [patients, setPatients] = useState([]);
  const [selectedPatient, setSelectedPatient] = useState(null);
  const [showThemeCustomizer, setShowThemeCustomizer] = useState(false);
  const [theme, setTheme] = useState("default");

  useEffect(() => {
    const loadData = async () => {
      const currentUser = await base44.auth.me();
      setUser(currentUser);

      const patientList = await base44.entities.Patient.list();
      setPatients(patientList);

      if (patientList.length > 0) {
        const firstPatient = patientList[0];
        
        // Check age and redirect to Child Dashboard if 10 or younger
        if (firstPatient.date_of_birth) {
          const birthDate = new Date(firstPatient.date_of_birth);
          const today = new Date();
          let age = today.getFullYear() - birthDate.getFullYear();
          const monthDiff = today.getMonth() - birthDate.getMonth();
          if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
            age--;
          }
          
          if (age <= 10) {
            navigate(createPageUrl("ChildDashboard"));
            return;
          }
        }
        
        setSelectedPatient(firstPatient);
      }
    };
    loadData();
  }, []);

  if (!user || !selectedPatient) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center space-y-4">
          <Brain className="w-16 h-16 mx-auto text-slate-400 animate-pulse" />
          <p className="text-slate-500">Loading your dashboard...</p>
        </div>
      </div>
    );
  }

  return (
    <div className={`min-h-screen ${theme === 'dark' ? 'bg-slate-900' : 'bg-gradient-to-br from-slate-50 via-indigo-50/30 to-slate-50'}`}>
      <div className="max-w-7xl mx-auto p-6 space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className={`text-4xl font-bold ${theme === 'dark' ? 'text-white' : 'text-slate-900'}`}>
              Hey, {selectedPatient.name} 👋
            </h1>
            <p className={`${theme === 'dark' ? 'text-slate-400' : 'text-slate-600'} mt-1`}>
              Track your progress, manage your goals, and take control of your journey
            </p>
          </div>
          <Button 
            variant="outline" 
            onClick={() => setShowThemeCustomizer(true)}
            className="gap-2"
          >
            <Settings className="w-4 h-4" />
            Customize
          </Button>
        </div>

        {/* Patient Selector */}
        {patients.length > 1 && (
          <Card>
            <CardContent className="pt-6">
              <Select value={selectedPatient.id} onValueChange={(id) => setSelectedPatient(patients.find(p => p.id === id))}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {patients.map(p => (
                    <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </CardContent>
          </Card>
        )}

        {/* Quick Stats */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <Card className={theme === 'dark' ? 'bg-slate-800 border-slate-700' : ''}>
            <CardHeader className="pb-2">
              <CardTitle className={`text-sm font-medium ${theme === 'dark' ? 'text-slate-400' : 'text-slate-600'}`}>
                Active Goals
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className={`text-3xl font-bold ${theme === 'dark' ? 'text-white' : 'text-slate-900'}`}>
                <Target className="inline w-6 h-6 mr-2 text-indigo-500" />
                <span>3</span>
              </div>
            </CardContent>
          </Card>

          <Card className={theme === 'dark' ? 'bg-slate-800 border-slate-700' : ''}>
            <CardHeader className="pb-2">
              <CardTitle className={`text-sm font-medium ${theme === 'dark' ? 'text-slate-400' : 'text-slate-600'}`}>
                Current Streak
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className={`text-3xl font-bold ${theme === 'dark' ? 'text-white' : 'text-slate-900'}`}>
                <TrendingUp className="inline w-6 h-6 mr-2 text-emerald-500" />
                <span>{selectedPatient.streak || 0} days</span>
              </div>
            </CardContent>
          </Card>

          <Card className={theme === 'dark' ? 'bg-slate-800 border-slate-700' : ''}>
            <CardHeader className="pb-2">
              <CardTitle className={`text-sm font-medium ${theme === 'dark' ? 'text-slate-400' : 'text-slate-600'}`}>
                Journal Entries
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className={`text-3xl font-bold ${theme === 'dark' ? 'text-white' : 'text-slate-900'}`}>
                <BookOpen className="inline w-6 h-6 mr-2 text-purple-500" />
                <span>12</span>
              </div>
            </CardContent>
          </Card>

          <Card className={theme === 'dark' ? 'bg-slate-800 border-slate-700' : ''}>
            <CardHeader className="pb-2">
              <CardTitle className={`text-sm font-medium ${theme === 'dark' ? 'text-slate-400' : 'text-slate-600'}`}>
                Mood This Week
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className={`text-3xl font-bold ${theme === 'dark' ? 'text-white' : 'text-slate-900'}`}>
                <Heart className="inline w-6 h-6 mr-2 text-rose-500" />
                <span>Good</span>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Main Content Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left Column */}
          <div className="lg:col-span-2 space-y-6">
            <GoalTracker patientId={selectedPatient.id} theme={theme} />
            <MoodJournal patientId={selectedPatient.id} theme={theme} />
            <AcademicPlanner patientId={selectedPatient.id} theme={theme} />
          </div>

          {/* Right Column */}
          <div className="space-y-6">
            <MedicationManager patientId={selectedPatient.id} theme={theme} />
            <DataInsights patientId={selectedPatient.id} theme={theme} />
            <MindfulnessTools theme={theme} />
            <ADHDHacks theme={theme} />
          </div>
        </div>
      </div>

      {/* Theme Customizer Modal */}
      {showThemeCustomizer && (
        <ThemeCustomizer 
          open={showThemeCustomizer} 
          onOpenChange={setShowThemeCustomizer}
          currentTheme={theme}
          onThemeChange={setTheme}
        />
      )}
    </div>
  );
}