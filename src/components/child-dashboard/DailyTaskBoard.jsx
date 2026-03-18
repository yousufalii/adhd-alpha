import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import { Sun, BookOpen, Home, Moon, Sparkles, Plus } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { cn } from "@/lib/utils";
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { format, isToday, parseISO } from "date-fns";
import { createPageUrl } from "@/utils";
import { Link } from "react-router-dom";

export default function DailyTaskBoard({ patientId, onTaskComplete }) {
  const queryClient = useQueryClient();

  const { data: homeworkTasks = [], isLoading } = useQuery({
    queryKey: ['homeworkTasks'],
    queryFn: async () => {
      if (!patientId) return [];
      const allTasks = await base44.entities.HomeworkTask.filter({ patient_id: patientId });
      return allTasks.filter(task => 
        task.status !== 'completed' || 
        (task.completed_date && isToday(parseISO(task.completed_date)))
      );
    },
    enabled: !!patientId,
    refetchInterval: 10000
  });

  const updateTaskMutation = useMutation({
    mutationFn: ({ id, data }) => base44.entities.HomeworkTask.update(id, data),
    onMutate: async ({ id, data }) => {
      await queryClient.cancelQueries({ queryKey: ['homeworkTasks'] });
      const previousTasks = queryClient.getQueryData(['homeworkTasks']);
      queryClient.setQueryData(['homeworkTasks'], (old) => 
        (old || []).map(task => task.id === id ? { ...task, ...data } : task)
      );
      return { previousTasks };
    },
    onError: (err, variables, context) => {
      queryClient.setQueryData(['homeworkTasks'], context.previousTasks);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['homeworkTasks'] });
    }
  });

  const handleToggle = (task) => {
    const newStatus = task.status === 'completed' ? 'not_started' : 'completed';
    const newCompletedDate = newStatus === 'completed' ? new Date().toISOString() : null;

    updateTaskMutation.mutate({
      id: task.id,
      data: {
        status: newStatus,
        completed_date: newCompletedDate
      }
    });

    if (newStatus === 'completed' && onTaskComplete) {
      onTaskComplete(10);
    }
  };

  const completedCount = homeworkTasks.filter(task => task.status === 'completed').length;
  const totalTasks = homeworkTasks.length;
  const progress = totalTasks > 0 ? (completedCount / totalTasks) * 100 : 0;

  return (
    <Card className="shadow-lg border-2 border-violet-200 bg-gradient-to-br from-white to-violet-50">
      <CardHeader>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <CardTitle className="text-2xl font-bold text-violet-700 flex items-center gap-2">
              <Sparkles className="w-6 h-6" />
              My Daily Tasks
            </CardTitle>
            <Link to={createPageUrl("Homework")}>
              <Plus className="w-6 h-6 text-violet-600 hover:text-violet-800 cursor-pointer transition-colors" />
            </Link>
          </div>
          <Badge className="text-lg px-4 py-2 bg-emerald-500">
            {completedCount}/{totalTasks}
          </Badge>
        </div>
        <div className="mt-3 h-3 bg-slate-200 rounded-full overflow-hidden">
          <motion.div
            className="h-full bg-gradient-to-r from-violet-500 to-purple-500"
            initial={{ width: 0 }}
            animate={{ width: `${progress}%` }}
            transition={{ duration: 0.5 }}
          />
        </div>
      </CardHeader>
      <CardContent className="space-y-3">
        <AnimatePresence>
          {homeworkTasks.length === 0 && !isLoading ? (
            <div className="text-center py-8 text-slate-500">
              <BookOpen className="w-12 h-12 mx-auto mb-3 text-slate-300" />
              <p>No homework tasks for today! 🎉</p>
            </div>
          ) : homeworkTasks.map((task) => {
            const isCompleted = task.status === 'completed';
            const Icon = task.subject === 'Math' ? BookOpen : task.subject === 'Science' ? Sun : Home;
            const taskColor = 'violet';

            return (
              <motion.div
                key={task.id}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                className={cn(
                  "flex items-center gap-4 p-4 rounded-xl border-2 transition-all cursor-pointer",
                  isCompleted
                    ? "bg-emerald-50 border-emerald-300"
                    : "bg-white border-slate-200 hover:border-violet-300"
                )}
                onClick={() => handleToggle(task)}
              >
                <Checkbox
                  checked={isCompleted}
                  className="w-6 h-6"
                />
                <div className={cn(
                  "w-12 h-12 rounded-xl flex items-center justify-center",
                  `bg-${taskColor}-100`
                )}>
                  <Icon className={cn("w-6 h-6", `text-${taskColor}-600`)} />
                </div>
                <div className="flex-1">
                  <p className={cn(
                    "font-semibold text-lg",
                    isCompleted && "line-through text-slate-400"
                  )}>
                    {task.title}
                  </p>
                  <p className="text-sm text-slate-500">
                    {task.subject && `${task.subject} • `}
                    {task.due_date && format(parseISO(task.due_date), 'MMM d')}
                  </p>
                </div>
                {isCompleted && (
                  <motion.div
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    className="text-4xl"
                  >
                    ⭐
                  </motion.div>
                )}
              </motion.div>
            );
          })}
        </AnimatePresence>
      </CardContent>
    </Card>
  );
}