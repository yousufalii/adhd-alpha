import { useState } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import SubscriptionGuard from "@/components/utils/SubscriptionGuard";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { format, parseISO, isToday, isTomorrow, isPast, addDays } from "date-fns";
import { 
  CheckSquare, 
  Plus, 
  Calendar,
  Clock,
  BookOpen,
  AlertCircle,
  Loader2,
  Check,
  Star,
  Trash2,
  ArrowLeft,
  Edit2
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { cn } from "@/lib/utils";

const SUBJECTS = [
  "Math",
  "English",
  "Science",
  "History",
  "Geography",
  "Art",
  "Music",
  "Physical Education",
  "Foreign Language",
  "Computer Science",
  "Other"
];

export default function Homework() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [showAddDialog, setShowAddDialog] = useState(false);
  const [editingTask, setEditingTask] = useState(null);
  const [filter, setFilter] = useState("all");
  
  const [selectedPatients, setSelectedPatients] = useState([]);
  const [formData, setFormData] = useState({
    title: "",
    subject: "",
    description: "",
    due_date: format(addDays(new Date(), 1), 'yyyy-MM-dd'),
    due_time: "",
    priority: "medium",
    estimated_minutes: 30,
    patient_id: ""
  });

  const { data: tasks = [], isLoading } = useQuery({
    queryKey: ['homeworkTasks'],
    queryFn: () => base44.entities.HomeworkTask.list('-created_date'),
    refetchInterval: 10000
  });

  const { data: patients = [] } = useQuery({
    queryKey: ['patients'],
    queryFn: () => base44.entities.Patient.list()
  });

  const createTaskMutation = useMutation({
    mutationFn: async (data) => {
      const taskData = { ...data };
      delete taskData.selectedPatients;
      
      // If multiple patients selected, create task for each
      if (selectedPatients.length > 0) {
        const tasks = await Promise.all(
          selectedPatients.map(patientId => 
            base44.entities.HomeworkTask.create({ ...taskData, patient_id: patientId })
          )
        );
        
        // Send notifications to parents and children
        const notificationPromises = [];
        for (const patientId of selectedPatients) {
          const patient = patients.find(p => p.id === patientId);
          if (patient) {
            // Notify parent
            if (patient.parent_email) {
              notificationPromises.push(
                base44.entities.Notification.create({
                  parent_email: patient.parent_email,
                  patient_id: patient.id,
                  patient_name: patient.name,
                  type: 'general',
                  title: 'New Homework Assignment',
                  message: `${patient.name} has been assigned: ${taskData.title}${taskData.subject ? ` (${taskData.subject})` : ''}. Due: ${format(parseISO(taskData.due_date), 'MMM d, yyyy')}`,
                  is_read: false
                })
              );
            }
            // Notify child (if they have a linked user account)
            if (patient.child_user_email) {
              notificationPromises.push(
                base44.entities.Notification.create({
                  parent_email: patient.child_user_email,
                  patient_id: patient.id,
                  patient_name: patient.name,
                  type: 'general',
                  title: 'New Homework Assignment',
                  message: `You have been assigned: ${taskData.title}${taskData.subject ? ` (${taskData.subject})` : ''}. Due: ${format(parseISO(taskData.due_date), 'MMM d, yyyy')}`,
                  is_read: false
                })
              );
            }
          }
        }
        await Promise.all(notificationPromises);
        return tasks;
      }
      
      // Single patient
      const task = await base44.entities.HomeworkTask.create(taskData);
      
      // Send notifications for single patient
      if (taskData.patient_id) {
        const patient = patients.find(p => p.id === taskData.patient_id);
        if (patient) {
          const notificationPromises = [];
          
          // Notify parent
          if (patient.parent_email) {
            notificationPromises.push(
              base44.entities.Notification.create({
                parent_email: patient.parent_email,
                patient_id: patient.id,
                patient_name: patient.name,
                type: 'general',
                title: 'New Homework Assignment',
                message: `${patient.name} has been assigned: ${taskData.title}${taskData.subject ? ` (${taskData.subject})` : ''}. Due: ${format(parseISO(taskData.due_date), 'MMM d, yyyy')}`,
                is_read: false
              })
            );
          }
          
          // Notify child
          if (patient.child_user_email) {
            notificationPromises.push(
              base44.entities.Notification.create({
                parent_email: patient.child_user_email,
                patient_id: patient.id,
                patient_name: patient.name,
                type: 'general',
                title: 'New Homework Assignment',
                message: `You have been assigned: ${taskData.title}${taskData.subject ? ` (${taskData.subject})` : ''}. Due: ${format(parseISO(taskData.due_date), 'MMM d, yyyy')}`,
                is_read: false
              })
            );
          }
          
          await Promise.all(notificationPromises);
        }
      }
      
      return task;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['homeworkTasks'] });
      setShowAddDialog(false);
      setEditingTask(null);
      setSelectedPatients([]);
      setFormData({
        title: "",
        subject: "",
        description: "",
        due_date: format(addDays(new Date(), 1), 'yyyy-MM-dd'),
        due_time: "",
        priority: "medium",
        estimated_minutes: 30,
        patient_id: ""
      });
    },
    onError: (error) => {
      console.error("Failed to create homework task:", error);
      alert("Failed to create task: " + error.message);
    }
  });

  const updateTaskMutation = useMutation({
    mutationFn: ({ id, data }) => base44.entities.HomeworkTask.update(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['homeworkTasks'] });
      setShowAddDialog(false);
      setEditingTask(null);
      setFormData({
        title: "",
        subject: "",
        description: "",
        due_date: format(addDays(new Date(), 1), 'yyyy-MM-dd'),
        due_time: "",
        priority: "medium",
        estimated_minutes: 30,
        patient_id: ""
      });
    }
  });

  const deleteTaskMutation = useMutation({
    mutationFn: (id) => base44.entities.HomeworkTask.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['homeworkTasks'] });
      queryClient.invalidateQueries({ queryKey: ['patients'] });
    }
  });

  const toggleComplete = (task) => {
    const newStatus = task.status === 'completed' ? 'not_started' : 'completed';
    updateTaskMutation.mutate({
      id: task.id,
      data: {
        status: newStatus,
        completed_date: newStatus === 'completed' ? new Date().toISOString() : null
      }
    });
  };

  const handleEditTask = (task) => {
    setEditingTask(task);
    setFormData({
      title: task.title || "",
      subject: task.subject || "",
      description: task.description || "",
      due_date: task.due_date || format(addDays(new Date(), 1), 'yyyy-MM-dd'),
      due_time: task.due_time || "",
      priority: task.priority || "medium",
      estimated_minutes: task.estimated_minutes || 30,
      patient_id: task.patient_id || ""
    });
    setShowAddDialog(true);
  };

  const handleSubmit = () => {
    if (editingTask) {
      updateTaskMutation.mutate({
        id: editingTask.id,
        data: formData
      });
    } else {
      createTaskMutation.mutate(formData);
    }
  };

  const togglePatientSelection = (patientId) => {
    setSelectedPatients(prev => 
      prev.includes(patientId) 
        ? prev.filter(id => id !== patientId)
        : [...prev, patientId]
    );
  };

  const selectAllPatients = () => {
    if (selectedPatients.length === patients.length) {
      setSelectedPatients([]);
    } else {
      setSelectedPatients(patients.map(p => p.id));
    }
  };

  const filteredTasks = tasks.filter(task => {
    if (filter === "all") return true;
    if (filter === "pending") return task.status !== 'completed';
    if (filter === "completed") return task.status === 'completed';
    if (filter === "overdue") {
      return task.status !== 'completed' && task.due_date && isPast(parseISO(task.due_date));
    }
    return true;
  });

  const sortedTasks = [...filteredTasks].sort((a, b) => {
    if (a.status === 'completed' && b.status !== 'completed') return 1;
    if (a.status !== 'completed' && b.status === 'completed') return -1;
    return new Date(a.due_date) - new Date(b.due_date);
  });

  const pendingCount = tasks.filter(t => t.status !== 'completed').length;
  const completedToday = tasks.filter(t => 
    t.status === 'completed' && 
    t.completed_date && 
    isToday(parseISO(t.completed_date))
  ).length;
  const overdueCount = tasks.filter(t => 
    t.status !== 'completed' && 
    t.due_date && 
    isPast(parseISO(t.due_date))
  ).length;

  const getPriorityColor = (priority) => {
    switch (priority) {
      case 'high': return 'bg-rose-100 text-rose-700 border-rose-200';
      case 'medium': return 'bg-amber-100 text-amber-700 border-amber-200';
      case 'low': return 'bg-emerald-100 text-emerald-700 border-emerald-200';
      default: return 'bg-slate-100 text-slate-700 border-slate-200';
    }
  };

  const getDueLabel = (dateStr) => {
    if (!dateStr) return null;
    const date = parseISO(dateStr);
    if (isToday(date)) return { label: 'Today', color: 'text-amber-600' };
    if (isTomorrow(date)) return { label: 'Tomorrow', color: 'text-blue-600' };
    if (isPast(date)) return { label: 'Overdue', color: 'text-rose-600' };
    return { label: format(date, 'MMM d'), color: 'text-slate-600' };
  };

  return (
    <SubscriptionGuard allowedRoles={['teacher']}>
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-3">
            <Button 
              variant="ghost" 
              size="icon"
              onClick={() => navigate(-1)}
              className="text-slate-600 hover:text-slate-800"
            >
              <ArrowLeft className="w-5 h-5" />
            </Button>
            <div>
              <h1 className="text-3xl font-bold text-slate-800">Homework Checklist</h1>
              <p className="text-slate-500 mt-1">Track assignments and tasks</p>
            </div>
          </div>
        </div>
        <Dialog open={showAddDialog} onOpenChange={(open) => {
          setShowAddDialog(open);
          if (!open) {
            setEditingTask(null);
            setSelectedPatients([]);
            setFormData({
              title: "",
              subject: "",
              description: "",
              due_date: format(addDays(new Date(), 1), 'yyyy-MM-dd'),
              due_time: "",
              priority: "medium",
              estimated_minutes: 30,
              patient_id: ""
            });
          }
        }}>
          <DialogTrigger asChild>
            <Button className="bg-violet-600 hover:bg-violet-700">
              <Plus className="w-4 h-4 mr-2" />
              Add Task
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle>{editingTask ? 'Edit Homework Task' : 'Add Homework Task'}</DialogTitle>
            </DialogHeader>
            <div className="space-y-4 mt-4">
              <div className="space-y-2">
                <Label>Task Title</Label>
                <Input 
                  placeholder="e.g., Math worksheet chapter 5"
                  value={formData.title}
                  onChange={(e) => setFormData({...formData, title: e.target.value})}
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Subject</Label>
                  <Select 
                    value={formData.subject}
                    onValueChange={(v) => setFormData({...formData, subject: v})}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select subject" />
                    </SelectTrigger>
                    <SelectContent>
                      {SUBJECTS.map(s => (
                        <SelectItem key={s} value={s}>{s}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>Priority</Label>
                  <Select 
                    value={formData.priority}
                    onValueChange={(v) => setFormData({...formData, priority: v})}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="low">Low</SelectItem>
                      <SelectItem value="medium">Medium</SelectItem>
                      <SelectItem value="high">High</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Due Date</Label>
                  <Input 
                    type="date"
                    value={formData.due_date}
                    onChange={(e) => setFormData({...formData, due_date: e.target.value})}
                  />
                </div>
                <div className="space-y-2">
                  <Label>Due Time (optional)</Label>
                  <Input 
                    type="time"
                    value={formData.due_time}
                    onChange={(e) => setFormData({...formData, due_time: e.target.value})}
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label>Estimated Time (minutes)</Label>
                <Input 
                  type="number"
                  value={formData.estimated_minutes}
                  onChange={(e) => setFormData({...formData, estimated_minutes: parseInt(e.target.value)})}
                />
              </div>

              {patients.length > 0 && !editingTask && (
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <Label>Assign to Students</Label>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={selectAllPatients}
                      className="h-8 text-xs text-violet-600 hover:text-violet-700"
                    >
                      {selectedPatients.length === patients.length ? 'Deselect All' : 'Select All'}
                    </Button>
                  </div>
                  <div className="border rounded-lg p-3 max-h-48 overflow-y-auto space-y-2">
                    {patients.map(p => (
                      <div key={p.id} className="flex items-center gap-2">
                        <Checkbox
                          id={`patient-${p.id}`}
                          checked={selectedPatients.includes(p.id)}
                          onCheckedChange={() => togglePatientSelection(p.id)}
                        />
                        <label 
                          htmlFor={`patient-${p.id}`}
                          className="text-sm cursor-pointer flex-1"
                        >
                          {p.name}
                        </label>
                      </div>
                    ))}
                  </div>
                  {selectedPatients.length > 0 && (
                    <p className="text-xs text-slate-500">
                      {selectedPatients.length} student{selectedPatients.length > 1 ? 's' : ''} selected
                    </p>
                  )}
                </div>
              )}

              {editingTask && (
                <div className="space-y-2">
                  <Label>Patient</Label>
                  <Select 
                    value={formData.patient_id}
                    onValueChange={(v) => setFormData({...formData, patient_id: v})}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder={patients.length > 0 ? "Select patient" : "No patients available"} />
                    </SelectTrigger>
                    <SelectContent>
                      {patients.map(p => (
                        <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              )}

              <div className="space-y-2">
                <Label>Description (optional)</Label>
                <Textarea 
                  placeholder="Additional details..."
                  value={formData.description}
                  onChange={(e) => setFormData({...formData, description: e.target.value})}
                />
              </div>

              <Button 
                onClick={handleSubmit}
                disabled={createTaskMutation.isPending || updateTaskMutation.isPending || !formData.title}
                className="w-full bg-violet-600 hover:bg-violet-700"
              >
                {(createTaskMutation.isPending || updateTaskMutation.isPending) ? (
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                ) : (
                  <Plus className="w-4 h-4 mr-2" />
                )}
                {editingTask ? 'Update Task' : 'Add Task'}
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card className="shadow-sm border-slate-100">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-slate-500">Pending</p>
                <p className="text-2xl font-bold text-slate-800">{pendingCount}</p>
              </div>
              <CheckSquare className="w-8 h-8 text-violet-200" />
            </div>
          </CardContent>
        </Card>
        <Card className="shadow-sm border-slate-100">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-slate-500">Done Today</p>
                <p className="text-2xl font-bold text-emerald-600">{completedToday}</p>
              </div>
              <Check className="w-8 h-8 text-emerald-200" />
            </div>
          </CardContent>
        </Card>
        <Card className="shadow-sm border-slate-100">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-slate-500">Overdue</p>
                <p className="text-2xl font-bold text-rose-600">{overdueCount}</p>
              </div>
              <AlertCircle className="w-8 h-8 text-rose-200" />
            </div>
          </CardContent>
        </Card>
        <Card className="shadow-sm border-slate-100">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-slate-500">Total Tasks</p>
                <p className="text-2xl font-bold text-slate-800">{tasks.length}</p>
              </div>
              <BookOpen className="w-8 h-8 text-slate-200" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Filter */}
      <div className="flex gap-2 flex-wrap">
        {['all', 'pending', 'completed', 'overdue'].map((f) => (
          <Button
            key={f}
            variant={filter === f ? "default" : "outline"}
            size="sm"
            onClick={() => setFilter(f)}
            className={filter === f ? "bg-violet-600" : ""}
          >
            {f.charAt(0).toUpperCase() + f.slice(1)}
          </Button>
        ))}
      </div>

      {/* Task List */}
      <div className="space-y-3">
        <AnimatePresence>
          {sortedTasks.length === 0 ? (
            <Card className="shadow-sm border-slate-100">
              <CardContent className="p-12 text-center">
                <CheckSquare className="w-16 h-16 mx-auto mb-4 text-slate-300" />
                <p className="text-lg text-slate-600">No tasks found</p>
                <p className="text-sm text-slate-500 mt-1">
                  {filter === 'all' ? 'Click "Add Task" to get started' : 'Try a different filter'}
                </p>
              </CardContent>
            </Card>
          ) : (
            sortedTasks.map((task) => {
              const dueInfo = getDueLabel(task.due_date);
              const isCompleted = task.status === 'completed';
              
              return (
                <motion.div
                  key={task.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  layout
                >
                  <Card className={cn(
                    "shadow-sm border-slate-100 overflow-hidden transition-all",
                    isCompleted && "opacity-60"
                  )}>
                    <CardContent className="p-0">
                      <div className="flex items-start gap-4 p-4">
                        {/* Checkbox */}
                        <div 
                          className={cn(
                            "w-6 h-6 rounded-full border-2 flex items-center justify-center cursor-pointer transition-all mt-1",
                            isCompleted 
                              ? "bg-emerald-500 border-emerald-500" 
                              : "border-slate-300 hover:border-violet-400"
                          )}
                          onClick={() => toggleComplete(task)}
                        >
                          {isCompleted && <Check className="w-4 h-4 text-white" />}
                        </div>

                        {/* Content */}
                        <div 
                          className="flex-1 min-w-0 cursor-pointer"
                          onClick={() => handleEditTask(task)}
                        >
                          <div className="flex items-start justify-between gap-4">
                            <div>
                              <h3 className={cn(
                               "font-semibold text-slate-800",
                               isCompleted && "line-through text-slate-500"
                              )}>
                               {task.title}
                              </h3>
                              <div className="flex items-center gap-3 mt-1 flex-wrap">
                               {task.patient_id && (
                                 <span className="text-sm font-medium text-violet-600 flex items-center gap-1">
                                   {patients.find(p => p.id === task.patient_id)?.name || 'Unknown'}
                                 </span>
                               )}
                               {task.subject && (
                                 <span className="text-sm text-slate-500 flex items-center gap-1">
                                   <BookOpen className="w-3 h-3" />
                                   {task.subject}
                                 </span>
                               )}
                                {dueInfo && (
                                  <span className={cn("text-sm flex items-center gap-1", dueInfo.color)}>
                                    <Calendar className="w-3 h-3" />
                                    {dueInfo.label}
                                  </span>
                                )}
                                {task.estimated_minutes && (
                                  <span className="text-sm text-slate-400 flex items-center gap-1">
                                    <Clock className="w-3 h-3" />
                                    {task.estimated_minutes} min
                                  </span>
                                )}
                              </div>
                              {task.description && (
                                <p className="text-sm text-slate-500 mt-2">{task.description}</p>
                              )}
                            </div>

                            <div className="flex items-center gap-2">
                              <Badge variant="outline" className={getPriorityColor(task.priority)}>
                                {task.priority === 'high' && <Star className="w-3 h-3 mr-1" />}
                                {task.priority}
                              </Badge>
                              <Button
                                variant="ghost"
                                size="icon"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleEditTask(task);
                                }}
                                className="text-slate-400 hover:text-violet-500"
                              >
                                <Edit2 className="w-4 h-4" />
                              </Button>
                              <Button
                                variant="ghost"
                                size="icon"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  deleteTaskMutation.mutate(task.id);
                                }}
                                className="text-slate-400 hover:text-rose-500"
                              >
                                <Trash2 className="w-4 h-4" />
                              </Button>
                            </div>
                          </div>
                        </div>
                      </div>

                      {/* Progress bar for overdue */}
                      {!isCompleted && task.due_date && isPast(parseISO(task.due_date)) && (
                        <div className="h-1 bg-rose-500" />
                      )}
                    </CardContent>
                  </Card>
                </motion.div>
              );
            })
          )}
        </AnimatePresence>
      </div>
    </div>
    </SubscriptionGuard>
  );
}