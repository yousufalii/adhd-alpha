import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Lightbulb, Clock, ListChecks, Sparkles, Zap } from "lucide-react";

const HACKS = [
  {
    id: "pomodoro",
    title: "Pomodoro Technique",
    icon: Clock,
    category: "Focus",
    tip: "Work for 25 minutes, break for 5. Your brain will thank you.",
    details: "Set a timer for 25 minutes of focused work. When it rings, take a 5-minute break. After 4 pomodoros, take a longer 15-30 minute break. This helps maintain focus and prevents burnout."
  },
  {
    id: "body-double",
    title: "Body Doubling",
    icon: Sparkles,
    category: "Productivity",
    tip: "Work alongside someone (even virtually) to stay accountable.",
    details: "Have trouble starting tasks? Work in the same space as someone else, even if you're doing different things. Their presence can help you stay focused. Try virtual co-working sessions or study with a friend."
  },
  {
    id: "brain-dump",
    title: "Brain Dump",
    icon: Lightbulb,
    category: "Organization",
    tip: "Write down everything in your head to clear mental clutter.",
    details: "Feeling overwhelmed? Take 5 minutes to write down everything on your mind - tasks, worries, ideas. Don't organize, just dump it all out. Then pick 3 priorities for today."
  },
  {
    id: "two-minute",
    title: "2-Minute Rule",
    icon: Zap,
    category: "Getting Started",
    tip: "If it takes less than 2 minutes, do it now.",
    details: "Small tasks pile up and create mental clutter. If something takes less than 2 minutes (replying to a text, putting dishes away), do it immediately instead of adding it to your to-do list."
  },
  {
    id: "chunking",
    title: "Task Chunking",
    icon: ListChecks,
    category: "Organization",
    tip: "Break big tasks into tiny, specific steps.",
    details: "Instead of 'write essay', try: 1) Choose topic (5 min), 2) Find 3 sources (15 min), 3) Write intro paragraph (10 min). Small wins build momentum!"
  }
];

export default function ADHDHacks({ theme }) {
  const [selectedHack, setSelectedHack] = useState(null);

  return (
    <>
      <Card className={theme === 'dark' ? 'bg-slate-800 border-slate-700' : ''}>
        <CardHeader>
          <CardTitle className={`text-lg flex items-center gap-2 ${theme === 'dark' ? 'text-white' : ''}`}>
            <Lightbulb className="w-5 h-5 text-amber-500" />
            ADHD Hacks
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-2">
          {HACKS.map(hack => {
            const Icon = hack.icon;
            return (
              <button
                key={hack.id}
                onClick={() => setSelectedHack(hack)}
                className={`w-full p-3 rounded-lg border text-left transition-all ${
                  theme === 'dark' 
                    ? 'border-slate-700 bg-slate-900/50 hover:bg-slate-900' 
                    : 'border-slate-200 bg-white hover:bg-slate-50'
                }`}
              >
                <div className="flex items-start gap-3">
                  <Icon className="w-4 h-4 text-amber-500 mt-0.5" />
                  <div className="flex-1 min-w-0">
                    <h4 className={`font-medium text-sm ${theme === 'dark' ? 'text-white' : 'text-slate-900'}`}>
                      {hack.title}
                    </h4>
                    <p className={`text-xs ${theme === 'dark' ? 'text-slate-400' : 'text-slate-600'}`}>
                      {hack.tip}
                    </p>
                  </div>
                </div>
              </button>
            );
          })}
        </CardContent>
      </Card>

      <Dialog open={!!selectedHack} onOpenChange={() => setSelectedHack(null)}>
        <DialogContent>
          {selectedHack && (
            <>
              <DialogHeader>
                <DialogTitle className="flex items-center gap-2">
                  {(() => {
                    const Icon = selectedHack.icon;
                    return <Icon className="w-5 h-5 text-amber-500" />;
                  })()}
                  {selectedHack.title}
                </DialogTitle>
              </DialogHeader>
              <div className="space-y-4 mt-4">
                <div className="inline-block px-3 py-1 bg-amber-100 text-amber-700 rounded-full text-sm font-medium">
                  {selectedHack.category}
                </div>
                <p className="text-slate-700 leading-relaxed">{selectedHack.details}</p>
                <div className="p-4 bg-amber-50 border-l-4 border-amber-400 rounded">
                  <p className="text-sm font-medium text-amber-900">💡 Quick Tip</p>
                  <p className="text-sm text-amber-800 mt-1">{selectedHack.tip}</p>
                </div>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}