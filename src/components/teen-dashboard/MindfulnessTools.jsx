import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Heart, Wind, Brain, Zap } from "lucide-react";

const EXERCISES = [
  {
    id: "breathing",
    title: "4-7-8 Breathing",
    icon: Wind,
    color: "blue",
    duration: "2 min",
    description: "Calm your nervous system with controlled breathing",
    steps: [
      "Breathe in through your nose for 4 seconds",
      "Hold your breath for 7 seconds",
      "Exhale slowly through your mouth for 8 seconds",
      "Repeat 4 times"
    ]
  },
  {
    id: "grounding",
    title: "5-4-3-2-1 Grounding",
    icon: Brain,
    color: "purple",
    duration: "3 min",
    description: "Ground yourself in the present moment",
    steps: [
      "Name 5 things you can see",
      "Name 4 things you can touch",
      "Name 3 things you can hear",
      "Name 2 things you can smell",
      "Name 1 thing you can taste"
    ]
  },
  {
    id: "energizer",
    title: "Quick Energizer",
    icon: Zap,
    color: "amber",
    duration: "1 min",
    description: "Boost your focus and energy",
    steps: [
      "Stand up and stretch your arms overhead",
      "Do 10 jumping jacks",
      "Take 3 deep breaths",
      "Shake out your hands and feet",
      "Smile and get back to it!"
    ]
  },
  {
    id: "gratitude",
    title: "Gratitude Moment",
    icon: Heart,
    color: "rose",
    duration: "2 min",
    description: "Shift your mindset to positivity",
    steps: [
      "Think of 3 things you're grateful for today",
      "Think of 1 person who makes your life better",
      "Think of 1 thing you're looking forward to",
      "Take a moment to appreciate these things"
    ]
  }
];

export default function MindfulnessTools({ theme }) {
  const [selectedExercise, setSelectedExercise] = useState(null);

  return (
    <>
      <Card className={theme === 'dark' ? 'bg-slate-800 border-slate-700' : ''}>
        <CardHeader>
          <CardTitle className={`text-lg ${theme === 'dark' ? 'text-white' : ''}`}>
            Brain Breaks
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-2">
          {EXERCISES.map(exercise => {
            const Icon = exercise.icon;
            return (
              <button
                key={exercise.id}
                onClick={() => setSelectedExercise(exercise)}
                className={`w-full p-3 rounded-lg border text-left transition-all ${
                  theme === 'dark' 
                    ? 'border-slate-700 bg-slate-900/50 hover:bg-slate-900' 
                    : 'border-slate-200 bg-white hover:bg-slate-50'
                }`}
              >
                <div className="flex items-start gap-3">
                  <div className={`p-2 rounded-lg bg-${exercise.color}-100`}>
                    <Icon className={`w-4 h-4 text-${exercise.color}-600`} />
                  </div>
                  <div className="flex-1">
                    <h4 className={`font-medium text-sm ${theme === 'dark' ? 'text-white' : 'text-slate-900'}`}>
                      {exercise.title}
                    </h4>
                    <p className={`text-xs ${theme === 'dark' ? 'text-slate-400' : 'text-slate-500'}`}>
                      {exercise.duration} • {exercise.description}
                    </p>
                  </div>
                </div>
              </button>
            );
          })}
        </CardContent>
      </Card>

      <Dialog open={!!selectedExercise} onOpenChange={() => setSelectedExercise(null)}>
        <DialogContent>
          {selectedExercise && (
            <>
              <DialogHeader>
                <DialogTitle className="flex items-center gap-2">
                  {(() => {
                    const Icon = selectedExercise.icon;
                    return <Icon className={`w-5 h-5 text-${selectedExercise.color}-500`} />;
                  })()}
                  {selectedExercise.title}
                </DialogTitle>
              </DialogHeader>
              <div className="space-y-4 mt-4">
                <p className="text-sm text-slate-600">{selectedExercise.description}</p>
                <div className="space-y-2">
                  {selectedExercise.steps.map((step, i) => (
                    <div key={i} className="flex items-start gap-3 p-3 bg-slate-50 rounded-lg">
                      <div className={`w-6 h-6 rounded-full bg-${selectedExercise.color}-100 text-${selectedExercise.color}-700 flex items-center justify-center text-sm font-semibold flex-shrink-0`}>
                        {i + 1}
                      </div>
                      <p className="text-sm text-slate-700">{step}</p>
                    </div>
                  ))}
                </div>
                <Button onClick={() => setSelectedExercise(null)} className="w-full">
                  Done
                </Button>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}