import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { base44 } from "@/api/base44Client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { GraduationCap, Clock, AlertCircle, Plus } from "lucide-react";
import { format, isToday, isTomorrow, isPast } from "date-fns";

const SUBJECTS = [
  "Math",
  "English",
  "Science",
  "History",
  "Biology",
  "Chemistry",
  "Physics",
  "Spanish",
  "French",
  "Computer Science",
  "Art",
  "Music",
  "Physical Education",
  "Other"
];

export default function AcademicPlanner({ patientId, theme }) {
  const [showAddTask, setShowAddTask] = useState(false);
  const [newTask, setNewTask] = useState({
    title: "",
    subject: "",
    description: "",
    due_date: "",
    estimated_minutes: ""
  });
  const [customSubject, setCustomSubject] = useState("");

  const queryClient = useQueryClient();

  const { data: tasks = [] } = useQuery({
    queryKey: ['homeworkTasks', patientId],
    queryFn: () => base44.entities.HomeworkTask.filter({ 
      patient_id: patientId,
      status: { $in: ["not_started", "in_progress"] }
    }),
    enabled: !!patientId
  });

  const createTaskMutation = useMutation({
    mutationFn: (data) => base44.entities.HomeworkTask.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['homeworkTasks'] });
      setShowAddTask(false);
      setNewTask({ title: "", subject: "", description: "", due_date: "", estimated_minutes: "" });
    }
  });

  const handleCreateTask = () => {
    const finalSubject = newTask.subject === "Other" ? customSubject : newTask.subject;
    createTaskMutation.mutate({
      ...newTask,
      subject: finalSubject,
      patient_id: patientId,
      estimated_minutes: newTask.estimated_minutes ? parseInt(newTask.estimated_minutes) : null
    });
  };

  const sortedTasks = [...tasks].sort((a, b) => {
    if (!a.due_date) return 1;
    if (!b.due_date) return -1;
    return new Date(a.due_date) - new Date(b.due_date);
  });

  const upcomingTasks = sortedTasks.slice(0, 5);

  const getTaskUrgency = (task) => {
    if (!task.due_date) return null;
    const dueDate = new Date(task.due_date);
    if (isPast(dueDate) && !isToday(dueDate)) return "overdue";
    if (isToday(dueDate)) return "today";
    if (isTomorrow(dueDate)) return "tomorrow";
    return "upcoming";
  };

  return (
    <Card className={theme === 'dark' ? 'bg-slate-800 border-slate-700' : ''}>
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle className={`flex items-center gap-2 ${theme === 'dark' ? 'text-white' : ''}`}>
            <GraduationCap className="w-5 h-5 text-indigo-500" />
            Homework & Tasks
          </CardTitle>
          <Dialog open={showAddTask} onOpenChange={setShowAddTask}>
            <DialogTrigger asChild>
              <Button size="sm" className="gap-2">
                <Plus className="w-4 h-4" />
                Add
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Add Homework</DialogTitle>
              </DialogHeader>
              <div className="space-y-4 mt-4">
                <Input
                  placeholder="Assignment title"
                  value={newTask.title}
                  onChange={(e) => setNewTask({...newTask, title: e.target.value})}
                />
                <Select value={newTask.subject} onValueChange={(v) => setNewTask({...newTask, subject: v})}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select subject" />
                  </SelectTrigger>
                  <SelectContent>
                    {SUBJECTS.map(subject => (
                      <SelectItem key={subject} value={subject}>{subject}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {newTask.subject === "Other" && (
                  <Input
                    placeholder="Enter custom subject"
                    value={customSubject}
                    onChange={(e) => setCustomSubject(e.target.value)}
                  />
                )}
                <Textarea
                  placeholder="Description (optional)"
                  value={newTask.description}
                  onChange={(e) => setNewTask({...newTask, description: e.target.value})}
                />
                <Input
                  type="date"
                  value={newTask.due_date}
                  onChange={(e) => setNewTask({...newTask, due_date: e.target.value})}
                />
                <Input
                  type="number"
                  placeholder="Estimated time (minutes)"
                  value={newTask.estimated_minutes}
                  onChange={(e) => setNewTask({...newTask, estimated_minutes: e.target.value})}
                />
                <Button onClick={handleCreateTask} className="w-full" disabled={!newTask.title}>
                  Add Homework
                </Button>
              </div>
            </DialogContent>
          </Dialog>
        </div>
      </CardHeader>
      <CardContent className="space-y-3">
        {upcomingTasks.length === 0 ? (
          <div className={`text-center py-8 ${theme === 'dark' ? 'text-slate-400' : 'text-slate-500'}`}>
            <GraduationCap className="w-12 h-12 mx-auto mb-3 opacity-50" />
            <p>No upcoming homework</p>
            <p className="text-sm mt-1">You're all caught up! 🎉</p>
          </div>
        ) : (
          upcomingTasks.map(task => {
            const urgency = getTaskUrgency(task);
            return (
              <div 
                key={task.id}
                className={`p-3 rounded-lg border ${
                  theme === 'dark' ? 'border-slate-700 bg-slate-900/50' : 'border-slate-200 bg-white'
                } ${urgency === 'overdue' ? 'border-l-4 border-l-rose-500' : ''} ${urgency === 'today' ? 'border-l-4 border-l-amber-500' : ''}`}
              >
                <div className="flex items-start justify-between mb-2">
                  <div className="flex-1">
                    <h4 className={`font-medium text-sm ${theme === 'dark' ? 'text-white' : 'text-slate-900'}`}>
                      {task.title}
                    </h4>
                    {task.subject && (
                      <p className={`text-xs ${theme === 'dark' ? 'text-slate-400' : 'text-slate-500'} mt-0.5`}>
                        {task.subject}
                      </p>
                    )}
                  </div>
                  {urgency && (
                    <Badge className={
                      urgency === 'overdue' ? 'bg-rose-100 text-rose-700' :
                      urgency === 'today' ? 'bg-amber-100 text-amber-700' :
                      urgency === 'tomorrow' ? 'bg-blue-100 text-blue-700' :
                      'bg-slate-100 text-slate-700'
                    }>
                      {urgency === 'overdue' && <AlertCircle className="w-3 h-3 mr-1" />}
                      {urgency === 'overdue' ? 'Overdue' : 
                       urgency === 'today' ? 'Due Today' :
                       urgency === 'tomorrow' ? 'Due Tomorrow' :
                       format(new Date(task.due_date), 'MMM d')}
                    </Badge>
                  )}
                </div>
                {task.estimated_minutes && (
                  <div className={`flex items-center gap-1 text-xs ${theme === 'dark' ? 'text-slate-400' : 'text-slate-500'}`}>
                    <Clock className="w-3 h-3" />
                    ~{task.estimated_minutes} min
                  </div>
                )}
              </div>
            );
          })
        )}
      </CardContent>
    </Card>
  );
}