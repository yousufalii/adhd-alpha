import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { base44 } from "@/api/base44Client";
import { createPageUrl } from "../utils";
import { motion } from "framer-motion";
import { format } from "date-fns";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import DailyTaskBoard from "@/components/child-dashboard/DailyTaskBoard";
import FocusTimer from "@/components/child-dashboard/FocusTimer";
import MoodTracker from "@/components/child-dashboard/MoodTracker";
import RewardSystem from "@/components/child-dashboard/RewardSystem";
import CalmingTools from "@/components/child-dashboard/CalmingTools";
import ProgressBadges from "@/components/child-dashboard/ProgressBadges";
import MedicationTracker from "@/components/child-dashboard/MedicationTracker";
import AvatarCustomizer from "@/components/child-dashboard/AvatarCustomizer";
import MemoryGame from "@/components/child-dashboard/MemoryGame";
import PointsAnimation from "@/components/child-dashboard/PointsAnimation";

export default function ChildDashboard() {
  const navigate = useNavigate();
  const [user, setUser] = useState(null);
  const [patient, setPatient] = useState(null);
  const [allPatients, setAllPatients] = useState([]);
  const [points, setPoints] = useState(0);
  const [weeklyPoints, setWeeklyPoints] = useState(0);
  const [totalPoints, setTotalPoints] = useState(0);
  const [streak, setStreak] = useState(0);
  const [showPointsAnimation, setShowPointsAnimation] = useState(false);
  const [animationPoints, setAnimationPoints] = useState(0);

  useEffect(() => {
    const fetchUserData = async () => {
      try {
        const u = await base44.auth.me();
        setUser(u);
        
        // Fetch all patients the user can access - always get fresh data
        const patientsList = await base44.entities.Patient.list();
        console.log("Fetched patients:", patientsList);
        setAllPatients(patientsList);

        // Check if user has a selected patient stored
        let selectedPatient = null;
        if (u?.data?.selectedChildPatientId) {
          selectedPatient = patientsList.find(p => p.id === u.data.selectedChildPatientId);
        }
        
        // If no selected patient or not found, use first available
        if (!selectedPatient && patientsList.length > 0) {
          selectedPatient = patientsList[0];
          // Store the selection
          await base44.auth.updateMe({
            ...u.data,
            selectedChildPatientId: selectedPatient.id
          });
        }

        if (selectedPatient) {
          // Check age and redirect to Teen Dashboard if 11 or older
          if (selectedPatient.date_of_birth) {
            const birthDate = new Date(selectedPatient.date_of_birth);
            const today = new Date();
            let age = today.getFullYear() - birthDate.getFullYear();
            const monthDiff = today.getMonth() - birthDate.getMonth();
            if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
              age--;
            }
            
            if (age >= 11) {
              navigate(createPageUrl("TeenDashboard"));
              return;
            }
          }
          
          console.log("Selected patient data:", selectedPatient.data);
          setPatient(selectedPatient);
          await loadPatientPoints(selectedPatient);
        }
      } catch (error) {
        console.error("Error fetching user or patient data:", error);
      }
    };
    fetchUserData();
  }, []);

  const loadPatientPoints = async (p) => {
    if (!p) return;
    
    const today = format(new Date(), 'yyyy-MM-dd');
    const lastPointsDate = p.lastPointsDate;
    
    console.log("Loading patient points:", {
      patientId: p.id,
      patient: p,
      lastPointsDate
    });
    
    // Always load current points first - these are at root level, not in data
    const currentDailyPoints = p.dailyPoints || 0;
    const currentWeeklyPoints = p.weeklyPoints || 0;
    const currentTotalPoints = p.totalPoints || 0;
    
    console.log("Points from DB:", {
      currentDailyPoints,
      currentWeeklyPoints,
      currentTotalPoints
    });
    
    // Check if it's a new day
    if (lastPointsDate && lastPointsDate !== today) {
      const lastDate = new Date(lastPointsDate);
      const todayDate = new Date(today);
      const daysDiff = Math.floor((todayDate - lastDate) / (1000 * 60 * 60 * 24));

      let newWeeklyPoints = currentWeeklyPoints;

      // Reset weekly if it's a new week (Monday)
      if (todayDate.getDay() === 1 && lastDate.getDay() !== 1) {
        newWeeklyPoints = 0;
      }

      // Calculate streak
      let newStreak = p.streak || 0;
      if (daysDiff === 1) {
        newStreak += 1;
      } else if (daysDiff > 1) {
        newStreak = 1;
      }

      // Reset daily points for new day
      const updated = await base44.entities.Patient.update(p.id, {
        dailyPoints: 0,
        weeklyPoints: newWeeklyPoints,
        totalPoints: currentTotalPoints,
        lastPointsDate: today,
        streak: newStreak
      });

      setPoints(0);
      setWeeklyPoints(newWeeklyPoints);
      setTotalPoints(currentTotalPoints);
      setStreak(newStreak);
      setPatient(updated);
    } else {
      // Same day - load existing points from database
      setPoints(currentDailyPoints);
      setWeeklyPoints(currentWeeklyPoints);
      setTotalPoints(currentTotalPoints);

      // Initialize lastPointsDate if it doesn't exist
      if (!lastPointsDate) {
        const todayDate = new Date();
        const initialWeeklyPoints = todayDate.getDay() === 1 ? 0 : currentWeeklyPoints;
        
        const updated = await base44.entities.Patient.update(p.id, {
          dailyPoints: currentDailyPoints,
          weeklyPoints: initialWeeklyPoints,
          totalPoints: currentTotalPoints,
          lastPointsDate: today,
          streak: 1
        });
        setWeeklyPoints(initialWeeklyPoints);
        setPatient(updated);
      }

      setStreak(p.streak || 0);
    }
  };

  const addPoints = async (amount) => {
    if (!patient) return;
    const today = format(new Date(), 'yyyy-MM-dd');
    
    const newDailyPoints = points + amount;
    const newWeeklyPoints = weeklyPoints + amount;
    const newTotalPoints = totalPoints + amount;
    
    console.log("Adding points:", {
      amount,
      newDailyPoints,
      newWeeklyPoints,
      newTotalPoints,
      currentPatientData: patient.data
    });
    
    setPoints(newDailyPoints);
    setWeeklyPoints(newWeeklyPoints);
    setTotalPoints(newTotalPoints);
    
    // Trigger points animation
    setAnimationPoints(amount);
    setShowPointsAnimation(true);
    
    // Update database - points are stored at root level
    const updateData = {
      dailyPoints: newDailyPoints,
      weeklyPoints: newWeeklyPoints,
      totalPoints: newTotalPoints,
      lastPointsDate: today
    };
    
    console.log("Updating patient with:", updateData);
    
    await base44.entities.Patient.update(patient.id, updateData);
    
    // Refetch the patient to get the latest data from database
    const patientsList = await base44.entities.Patient.list();
    const refreshedPatient = patientsList.find(p => p.id === patient.id);
    
    console.log("Refreshed patient data:", refreshedPatient?.data);
    
    // Update local patient state with fresh data
    if (refreshedPatient) {
      setPatient(refreshedPatient);
    }
  };

  const handleRewardClaimed = async (data) => {
    // Update points immediately from the mutation result
    if (data) {
      setPoints(data.newDailyPoints);
      setWeeklyPoints(data.newWeeklyPoints);
      setTotalPoints(data.newTotalPoints);
      
      // Update the patient object too
      setPatient(prev => ({
        ...prev,
        dailyPoints: data.newDailyPoints,
        weeklyPoints: data.newWeeklyPoints,
        totalPoints: data.newTotalPoints
      }));
    }
  };

  const handlePatientChange = async (patientId) => {
    const newPatient = allPatients.find(p => p.id === patientId);
    if (newPatient) {
      setPatient(newPatient);
      await loadPatientPoints(newPatient);
      
      // Store selection in user data
      await base44.auth.updateMe({
        ...user.data,
        selectedChildPatientId: patientId
      });
    }
  };

  return (
    <div className="space-y-6 pb-8">
      {/* Child Selector - shown if multiple children */}
      {allPatients.length > 1 && (
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex items-center gap-3 bg-white p-4 rounded-xl shadow-sm"
        >
          <label className="text-sm font-medium text-slate-700">Select Child:</label>
          <Select value={patient?.id} onValueChange={handlePatientChange}>
            <SelectTrigger className="w-[200px]">
              <SelectValue placeholder="Choose a child" />
            </SelectTrigger>
            <SelectContent>
              {allPatients.map((p) => (
                <SelectItem key={p.id} value={p.id}>
                  {p.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </motion.div>
      )}

      {/* Hero Header */}
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-gradient-to-r from-violet-500 via-purple-500 to-pink-500 rounded-3xl p-8 text-white shadow-2xl"
      >
        <h1 className="text-4xl font-bold mb-2">
          Hey {patient?.name || 'Superstar'}! 👋
        </h1>
        <p className="text-xl text-purple-100">Let's have an awesome day!</p>
      </motion.div>

      {/* Main Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          {patient?.id ? (
            <>
              <MedicationTracker patientId={patient.id} onMedicationTaken={addPoints} />
              <DailyTaskBoard patientId={patient.id} onTaskComplete={addPoints} />
            </>
          ) : (
            <div className="text-center py-8 text-slate-500">
              <p>Loading your information...</p>
            </div>
          )}
          <FocusTimer onSessionComplete={(minutes) => addPoints(minutes)} />
          <MoodTracker onMoodLog={addPoints} patientId={patient?.id} />
        </div>

        <div className="space-y-6">
          <ProgressBadges 
            points={points} 
            streak={streak} 
            weeklyPoints={weeklyPoints}
            totalPoints={totalPoints}
            patientId={patient?.id}
            userId={user?.id}
          />
          <AvatarCustomizer patientId={patient?.id} totalPoints={totalPoints} />
          <MemoryGame patientId={patient?.id} onPointsEarned={addPoints} />
          <RewardSystem points={points} patientId={patient?.id} onRewardClaimed={handleRewardClaimed} patient={patient} />
          <CalmingTools onActivityComplete={addPoints} />
        </div>
      </div>

      {/* Points Animation */}
      <PointsAnimation 
        points={animationPoints} 
        trigger={showPointsAnimation}
        onComplete={() => setShowPointsAnimation(false)}
      />
    </div>
  );
}