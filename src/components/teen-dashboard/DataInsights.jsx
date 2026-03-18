import { useQuery } from "@tanstack/react-query";
import { base44 } from "@/api/base44Client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { TrendingUp, TrendingDown, Minus } from "lucide-react";
import { format, subDays } from "date-fns";

export default function DataInsights({ patientId, theme }) {
  const today = format(new Date(), 'yyyy-MM-dd');
  const weekAgo = format(subDays(new Date(), 7), 'yyyy-MM-dd');

  const { data: journalEntries = [] } = useQuery({
    queryKey: ['journalEntries', patientId],
    queryFn: () => base44.entities.JournalEntry.filter({ patient_id: patientId }),
    enabled: !!patientId
  });

  const { data: goals = [] } = useQuery({
    queryKey: ['goals', patientId],
    queryFn: () => base44.entities.Goal.filter({ patient_id: patientId }),
    enabled: !!patientId
  });

  // Calculate mood trend
  const recentEntries = journalEntries.filter(e => e.date >= weekAgo).slice(0, 7);
  const moodValues = { great: 5, good: 4, okay: 3, struggling: 2, difficult: 1 };
  const avgMood = recentEntries.length > 0 
    ? recentEntries.reduce((sum, e) => sum + (moodValues[e.mood] || 3), 0) / recentEntries.length 
    : 3;

  const previousWeek = journalEntries.filter(e => {
    const twoWeeksAgo = format(subDays(new Date(), 14), 'yyyy-MM-dd');
    return e.date >= twoWeeksAgo && e.date < weekAgo;
  }).slice(0, 7);
  const prevAvgMood = previousWeek.length > 0
    ? previousWeek.reduce((sum, e) => sum + (moodValues[e.mood] || 3), 0) / previousWeek.length
    : 3;

  const moodTrend = avgMood > prevAvgMood + 0.3 ? 'up' : avgMood < prevAvgMood - 0.3 ? 'down' : 'stable';

  // Goal completion rate
  const completedGoals = goals.filter(g => g.status === 'completed').length;
  const totalGoals = goals.length;
  const completionRate = totalGoals > 0 ? Math.round((completedGoals / totalGoals) * 100) : 0;

  return (
    <Card className={theme === 'dark' ? 'bg-slate-800 border-slate-700' : ''}>
      <CardHeader>
        <CardTitle className={`text-lg ${theme === 'dark' ? 'text-white' : ''}`}>
          Your Insights
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className={`p-3 rounded-lg ${theme === 'dark' ? 'bg-slate-900/50' : 'bg-slate-50'}`}>
          <div className="flex items-center justify-between mb-1">
            <span className={`text-sm font-medium ${theme === 'dark' ? 'text-slate-300' : 'text-slate-700'}`}>
              Mood This Week
            </span>
            {moodTrend === 'up' ? (
              <TrendingUp className="w-4 h-4 text-emerald-500" />
            ) : moodTrend === 'down' ? (
              <TrendingDown className="w-4 h-4 text-rose-500" />
            ) : (
              <Minus className="w-4 h-4 text-slate-400" />
            )}
          </div>
          <p className={`text-xs ${theme === 'dark' ? 'text-slate-400' : 'text-slate-500'}`}>
            {moodTrend === 'up' 
              ? '↑ Improving compared to last week' 
              : moodTrend === 'down' 
              ? '↓ Lower than last week' 
              : '→ Stable from last week'}
          </p>
        </div>

        <div className={`p-3 rounded-lg ${theme === 'dark' ? 'bg-slate-900/50' : 'bg-slate-50'}`}>
          <div className="flex items-center justify-between mb-1">
            <span className={`text-sm font-medium ${theme === 'dark' ? 'text-slate-300' : 'text-slate-700'}`}>
              Goal Completion
            </span>
            <span className={`text-lg font-bold ${theme === 'dark' ? 'text-white' : 'text-slate-900'}`}>
              {completionRate}%
            </span>
          </div>
          <p className={`text-xs ${theme === 'dark' ? 'text-slate-400' : 'text-slate-500'}`}>
            {completedGoals} of {totalGoals} goals completed
          </p>
        </div>

        <div className={`p-3 rounded-lg ${theme === 'dark' ? 'bg-slate-900/50' : 'bg-slate-50'}`}>
          <div className="flex items-center justify-between mb-1">
            <span className={`text-sm font-medium ${theme === 'dark' ? 'text-slate-300' : 'text-slate-700'}`}>
              Journal Streak
            </span>
            <span className={`text-lg font-bold ${theme === 'dark' ? 'text-white' : 'text-slate-900'}`}>
              {recentEntries.length} days
            </span>
          </div>
          <p className={`text-xs ${theme === 'dark' ? 'text-slate-400' : 'text-slate-500'}`}>
            Keep it up! Consistency is key
          </p>
        </div>
      </CardContent>
    </Card>
  );
}