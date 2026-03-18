import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { BookOpen, Brain, Home, Moon, Target } from "lucide-react";

const STRATEGIES = {
  pmt: {
    label: "Parent Management Training",
    icon: Home,
    strategies: [
      {
        title: "Positive Reinforcement",
        description: "Catch your child being good and praise specific behaviors immediately.",
        tips: [
          "Use specific praise: 'Great job putting your toys away!'",
          "Reward immediately after positive behavior",
          "Create a reward chart for daily achievements"
        ]
      },
      {
        title: "Clear Consequences",
        description: "Set consistent, fair consequences for negative behaviors.",
        tips: [
          "Explain consequences before the behavior occurs",
          "Follow through every time",
          "Keep consequences short and age-appropriate"
        ]
      },
      {
        title: "Time-Out Technique",
        description: "Use brief time-outs to help your child calm down and reset.",
        tips: [
          "1 minute per year of age (max 5 minutes)",
          "Choose a boring, safe spot",
          "Stay calm and consistent"
        ]
      }
    ]
  },
  cbt: {
    label: "CBT Tools",
    icon: Brain,
    strategies: [
      {
        title: "Thought Stopping",
        description: "Help your child recognize and redirect negative thoughts.",
        tips: [
          "Teach them to say 'STOP' when worrying",
          "Replace negative thoughts with positive ones",
          "Practice together regularly"
        ]
      },
      {
        title: "Emotional Regulation",
        description: "Build awareness of feelings and coping strategies.",
        tips: [
          "Use emotion charts or faces",
          "Practice deep breathing together",
          "Create a 'calm down kit' with sensory items"
        ]
      }
    ]
  },
  executive: {
    label: "Executive Function",
    icon: Target,
    strategies: [
      {
        title: "Visual Schedules",
        description: "Create predictable routines with visual supports.",
        tips: [
          "Use pictures for each step",
          "Review schedule together each morning",
          "Check off completed tasks"
        ]
      },
      {
        title: "Organization Systems",
        description: "Set up simple systems for belongings and tasks.",
        tips: [
          "Label bins and drawers with pictures",
          "Use color-coding for different subjects",
          "Keep one consistent homework spot"
        ]
      },
      {
        title: "Breaking Down Tasks",
        description: "Chunk large tasks into manageable steps.",
        tips: [
          "Write each step on a separate card",
          "Set a timer for each mini-task",
          "Celebrate completing each step"
        ]
      }
    ]
  },
  environment: {
    label: "Environment",
    icon: Home,
    strategies: [
      {
        title: "Minimize Distractions",
        description: "Create a focused workspace for homework and activities.",
        tips: [
          "Face desk toward wall, not window",
          "Remove toys and screens from workspace",
          "Use noise-canceling headphones if needed"
        ]
      },
      {
        title: "Movement Breaks",
        description: "Build in regular physical activity throughout the day.",
        tips: [
          "Set a timer for 25-minute work blocks",
          "Jump, stretch, or dance during breaks",
          "Consider a wobble cushion or standing desk"
        ]
      }
    ]
  },
  sleep: {
    label: "Sleep Hygiene",
    icon: Moon,
    strategies: [
      {
        title: "Consistent Bedtime Routine",
        description: "Establish a calming, predictable wind-down routine.",
        tips: [
          "Same bedtime every night, even weekends",
          "30-60 minute wind-down routine",
          "Bath, books, soft music"
        ]
      },
      {
        title: "Screen-Free Zone",
        description: "Remove electronics from bedroom at least 1 hour before bed.",
        tips: [
          "Charge devices outside bedroom",
          "Use blue light filters if unavoidable",
          "Replace screen time with calming activities"
        ]
      }
    ]
  }
};

export default function StrategyLibrary({ open, onOpenChange }) {
  const [activeTab, setActiveTab] = useState("pmt");

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl max-h-[80vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <BookOpen className="w-5 h-5 text-violet-600" />
            Evidence-Based Strategy Library
          </DialogTitle>
        </DialogHeader>

        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList className="grid grid-cols-5 w-full">
            {Object.entries(STRATEGIES).map(([key, { label, icon: Icon }]) => (
              <TabsTrigger key={key} value={key} className="text-xs">
                <Icon className="w-4 h-4 mr-1" />
                {label}
              </TabsTrigger>
            ))}
          </TabsList>

          {Object.entries(STRATEGIES).map(([key, { strategies }]) => (
            <TabsContent key={key} value={key} className="space-y-4 mt-4">
              {strategies.map((strategy, idx) => (
                <Card key={idx} className="border-violet-100">
                  <CardHeader>
                    <CardTitle className="text-lg">{strategy.title}</CardTitle>
                    <p className="text-sm text-slate-600">{strategy.description}</p>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-2">
                      {strategy.tips.map((tip, tipIdx) => (
                        <div key={tipIdx} className="flex items-start gap-2">
                          <Badge variant="outline" className="mt-0.5 bg-violet-50 text-violet-700 border-violet-200">
                            {tipIdx + 1}
                          </Badge>
                          <p className="text-sm text-slate-700">{tip}</p>
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              ))}
            </TabsContent>
          ))}
        </Tabs>
      </DialogContent>
    </Dialog>
  );
}