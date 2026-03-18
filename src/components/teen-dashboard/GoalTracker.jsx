import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { base44 } from "@/api/base44Client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { Target, Plus, CheckCircle2, TrendingUp, Calendar } from "lucide-react";
import { format } from "date-fns";

const CATEGORIES = [
  { value: "academic", label: "Academic", color: "blue" },
  { value: "personal", label: "Personal", color: "purple" },
  { value: "social", label: "Social", color: "pink" },
  { value: "health", label: "Health & Wellness", color: "emerald" },
  { value: "adhd_management", label: "ADHD Skills", color: "amber" }
];

export default function GoalTracker({ patientId, theme }) {
  const [showAddGoal, setShowAddGoal] = useState(false);
  const [newGoal, setNewGoal] = useState({
    title: "",
    category: "personal",
    description: "",
    target_date: "",
    progress: 0
  });

  const queryClient = useQueryClient();

  const { data: goals = [] } = useQuery({
    queryKey: ['goals', patientId],
    queryFn: () => base44.entities.Goal.filter({ patient_id: patientId }),
    enabled: !!patientId
  });

  const createGoalMutation = useMutation({
    mutationFn: (data) => base44.entities.Goal.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['goals'] });
      setShowAddGoal(false);
      setNewGoal({ title: "", category: "personal", description: "", target_date: "", progress: 0 });
    }
  });

  const updateGoalMutation = useMutation({
    mutationFn: ({ id, data }) => base44.entities.Goal.update(id, data),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['goals'] })
  });

  const handleCreateGoal = () => {
    createGoalMutation.mutate({
      ...newGoal,
      patient_id: patientId,
      status: "in_progress"
    });
  };

  const updateProgress = (goal, newProgress) => {
    const status = newProgress >= 100 ? "completed" : goal.status;
    updateGoalMutation.mutate({
      id: goal.id,
      data: { ...goal, progress: newProgress, status }
    });
  };

  const activeGoals = goals.filter(g => g.status !== "completed" && g.status !== "abandoned");
  const completedGoals = goals.filter(g => g.status === "completed");

  return (
    <Card className={theme === 'dark' ? 'bg-slate-800 border-slate-700' : ''}>
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle className={`flex items-center gap-2 ${theme === 'dark' ? 'text-white' : ''}`}>
            <Target className="w-5 h-5 text-indigo-500" />
            My Goals
          </CardTitle>
          <Dialog open={showAddGoal} onOpenChange={setShowAddGoal}>
            <DialogTrigger asChild>
              <Button size="sm" className="gap-2">
                <Plus className="w-4 h-4" />
                New Goal
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Create a New Goal</DialogTitle>
              </DialogHeader>
              <div className="space-y-4 mt-4">
                <Input
                  placeholder="Goal title"
                  value={newGoal.title}
                  onChange={(e) => setNewGoal({...newGoal, title: e.target.value})}
                />
                <Select value={newGoal.category} onValueChange={(v) => setNewGoal({...newGoal, category: v})}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {CATEGORIES.map(cat => (
                      <SelectItem key={cat.value} value={cat.value}>{cat.label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Textarea
                  placeholder="What do you want to achieve?"
                  value={newGoal.description}
                  onChange={(e) => setNewGoal({...newGoal, description: e.target.value})}
                />
                <Input
                  type="date"
                  value={newGoal.target_date}
                  onChange={(e) => setNewGoal({...newGoal, target_date: e.target.value})}
                />
                <Button onClick={handleCreateGoal} className="w-full">Create Goal</Button>
              </div>
            </DialogContent>
          </Dialog>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {activeGoals.length === 0 ? (
          <div className={`text-center py-8 ${theme === 'dark' ? 'text-slate-400' : 'text-slate-500'}`}>
            <Target className="w-12 h-12 mx-auto mb-3 opacity-50" />
            <p>No active goals yet. Set your first goal to get started!</p>
          </div>
        ) : (
          activeGoals.map(goal => {
            const category = CATEGORIES.find(c => c.value === goal.category);
            return (
              <div key={goal.id} className={`p-4 rounded-lg border ${theme === 'dark' ? 'border-slate-700 bg-slate-900/50' : 'border-slate-200 bg-white'}`}>
                <div className="flex items-start justify-between mb-2">
                  <div>
                    <h4 className={`font-semibold ${theme === 'dark' ? 'text-white' : 'text-slate-900'}`}>{goal.title}</h4>
                    {goal.description && (
                      <p className={`text-sm mt-1 ${theme === 'dark' ? 'text-slate-400' : 'text-slate-600'}`}>{goal.description}</p>
                    )}
                  </div>
                  <Badge className={`bg-${category.color}-100 text-${category.color}-700`}>
                    {category.label}
                  </Badge>
                </div>
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-sm">
                    <span className={theme === 'dark' ? 'text-slate-400' : 'text-slate-600'}>Progress</span>
                    <span className={`font-semibold ${theme === 'dark' ? 'text-white' : 'text-slate-900'}`}>{goal.progress}%</span>
                  </div>
                  <Progress value={goal.progress} className="h-2" />
                  <div className="flex items-center gap-2 mt-3">
                    <Button 
                      size="sm" 
                      variant="outline" 
                      onClick={() => updateProgress(goal, Math.min(goal.progress + 25, 100))}
                    >
                      +25%
                    </Button>
                    {goal.progress < 100 && (
                      <Button 
                        size="sm" 
                        className="gap-2"
                        onClick={() => updateProgress(goal, 100)}
                      >
                        <CheckCircle2 className="w-4 h-4" />
                        Complete
                      </Button>
                    )}
                    {goal.target_date && (
                      <div className={`ml-auto flex items-center gap-1 text-xs ${theme === 'dark' ? 'text-slate-400' : 'text-slate-500'}`}>
                        <Calendar className="w-3 h-3" />
                        {format(new Date(goal.target_date), 'MMM d')}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            );
          })
        )}

        {completedGoals.length > 0 && (
          <div className="pt-4 border-t">
            <p className={`text-sm font-medium mb-3 flex items-center gap-2 ${theme === 'dark' ? 'text-slate-400' : 'text-slate-600'}`}>
              <TrendingUp className="w-4 h-4" />
              Completed ({completedGoals.length})
            </p>
            <div className="space-y-2">
              {completedGoals.map(goal => (
                <div key={goal.id} className={`p-3 rounded-lg ${theme === 'dark' ? 'bg-emerald-900/20 border border-emerald-800' : 'bg-emerald-50 border border-emerald-200'}`}>
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                    <span className={`text-sm ${theme === 'dark' ? 'text-slate-300' : 'text-slate-700'}`}>{goal.title}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}