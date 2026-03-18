import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { base44 } from "@/api/base44Client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { BookOpen, Plus, Sparkles, AlertTriangle, Heart } from "lucide-react";
import { format } from "date-fns";

const MOODS = [
  { value: "great", label: "Great", emoji: "😊", color: "emerald" },
  { value: "good", label: "Good", emoji: "🙂", color: "blue" },
  { value: "okay", label: "Okay", emoji: "😐", color: "amber" },
  { value: "struggling", label: "Struggling", emoji: "😕", color: "orange" },
  { value: "difficult", label: "Difficult", emoji: "😢", color: "rose" }
];

const PROMPTS = [
  "What made you feel this way today?",
  "What's one thing you're proud of today?",
  "What challenged you today, and how did you handle it?",
  "What are you looking forward to tomorrow?",
  "What would make tomorrow better?"
];

export default function MoodJournal({ patientId, theme }) {
  const [showJournal, setShowJournal] = useState(false);
  const [entry, setEntry] = useState({
    mood: "good",
    mood_intensity: 5,
    entry_text: "",
    triggers: [],
    wins: [],
    challenges: [],
    gratitude: ""
  });
  const [currentPrompt] = useState(PROMPTS[Math.floor(Math.random() * PROMPTS.length)]);

  const queryClient = useQueryClient();
  const today = format(new Date(), 'yyyy-MM-dd');

  const { data: entries = [] } = useQuery({
    queryKey: ['journalEntries', patientId],
    queryFn: () => base44.entities.JournalEntry.filter({ patient_id: patientId }),
    enabled: !!patientId
  });

  const createEntryMutation = useMutation({
    mutationFn: (data) => base44.entities.JournalEntry.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['journalEntries'] });
      setShowJournal(false);
      setEntry({ mood: "good", mood_intensity: 5, entry_text: "", triggers: [], wins: [], challenges: [], gratitude: "" });
    }
  });

  const handleSaveEntry = () => {
    createEntryMutation.mutate({
      ...entry,
      patient_id: patientId,
      date: today
    });
  };

  const todayEntry = entries.find(e => e.date === today);
  const recentEntries = entries.slice(0, 3);

  return (
    <>
      <Card className={theme === 'dark' ? 'bg-slate-800 border-slate-700' : ''}>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className={`flex items-center gap-2 ${theme === 'dark' ? 'text-white' : ''}`}>
              <BookOpen className="w-5 h-5 text-purple-500" />
              Daily Journal
            </CardTitle>
            <Button 
              onClick={() => setShowJournal(true)} 
              size="sm"
              disabled={!!todayEntry}
              className="gap-2"
            >
              <Plus className="w-4 h-4" />
              {todayEntry ? "Today's Entry" : "New Entry"}
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          {todayEntry ? (
            <div className={`p-4 rounded-lg border ${theme === 'dark' ? 'border-slate-700 bg-slate-900/50' : 'border-slate-200 bg-slate-50'}`}>
              <div className="flex items-center gap-3 mb-3">
                <span className="text-3xl">
                  {MOODS.find(m => m.value === todayEntry.mood)?.emoji}
                </span>
                <div>
                  <h4 className={`font-semibold ${theme === 'dark' ? 'text-white' : 'text-slate-900'}`}>
                    Feeling {todayEntry.mood}
                  </h4>
                  <p className={`text-xs ${theme === 'dark' ? 'text-slate-400' : 'text-slate-500'}`}>
                    Intensity: {todayEntry.mood_intensity}/10
                  </p>
                </div>
              </div>
              {todayEntry.entry_text && (
                <p className={`text-sm ${theme === 'dark' ? 'text-slate-300' : 'text-slate-700'} mb-3`}>
                  {todayEntry.entry_text}
                </p>
              )}
              {todayEntry.wins && todayEntry.wins.length > 0 && (
                <div className="mb-2">
                  <p className={`text-xs font-medium mb-1 ${theme === 'dark' ? 'text-emerald-400' : 'text-emerald-700'}`}>
                    ✨ Wins
                  </p>
                  {todayEntry.wins.map((win, i) => (
                    <Badge key={i} variant="outline" className="mr-1 mb-1">{win}</Badge>
                  ))}
                </div>
              )}
            </div>
          ) : (
            <div className={`text-center py-8 ${theme === 'dark' ? 'text-slate-400' : 'text-slate-500'}`}>
              <Heart className="w-12 h-12 mx-auto mb-3 opacity-50" />
              <p className="mb-2">You haven't journaled today yet.</p>
              <p className="text-sm italic">"{currentPrompt}"</p>
            </div>
          )}

          {recentEntries.length > 0 && (
            <div className="mt-4 pt-4 border-t">
              <p className={`text-sm font-medium mb-3 ${theme === 'dark' ? 'text-slate-400' : 'text-slate-600'}`}>
                Recent Entries
              </p>
              <div className="space-y-2">
                {recentEntries.slice(0, 3).map(e => (
                  <div key={e.id} className={`flex items-center gap-3 p-2 rounded ${theme === 'dark' ? 'bg-slate-900/30' : 'bg-slate-50'}`}>
                    <span className="text-2xl">{MOODS.find(m => m.value === e.mood)?.emoji}</span>
                    <div className="flex-1 min-w-0">
                      <p className={`text-xs ${theme === 'dark' ? 'text-slate-400' : 'text-slate-500'}`}>
                        {format(new Date(e.date), 'MMM d')}
                      </p>
                      {e.entry_text && (
                        <p className={`text-sm truncate ${theme === 'dark' ? 'text-slate-300' : 'text-slate-700'}`}>
                          {e.entry_text}
                        </p>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      <Dialog open={showJournal} onOpenChange={setShowJournal}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Daily Check-In</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 mt-4">
            <div>
              <label className="text-sm font-medium mb-2 block">How are you feeling?</label>
              <div className="grid grid-cols-5 gap-2">
                {MOODS.map(mood => (
                  <button
                    key={mood.value}
                    onClick={() => setEntry({...entry, mood: mood.value})}
                    className={`p-3 rounded-lg border-2 transition-all ${
                      entry.mood === mood.value 
                        ? `border-${mood.color}-400 bg-${mood.color}-50` 
                        : 'border-slate-200 hover:border-slate-300'
                    }`}
                  >
                    <div className="text-3xl mb-1">{mood.emoji}</div>
                    <div className="text-xs font-medium">{mood.label}</div>
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="text-sm font-medium mb-2 block">Intensity (1-10)</label>
              <Input
                type="range"
                min="1"
                max="10"
                value={entry.mood_intensity}
                onChange={(e) => setEntry({...entry, mood_intensity: parseInt(e.target.value)})}
                className="w-full"
              />
              <p className="text-center text-sm mt-1">{entry.mood_intensity}</p>
            </div>

            <div>
              <label className="text-sm font-medium mb-2 block flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-amber-500" />
                Today's Wins
              </label>
              <Input
                placeholder="What went well today?"
                onKeyPress={(e) => {
                  if (e.key === 'Enter' && e.target.value) {
                    setEntry({...entry, wins: [...(entry.wins || []), e.target.value]});
                    e.target.value = '';
                  }
                }}
              />
              {entry.wins && entry.wins.length > 0 && (
                <div className="flex flex-wrap gap-1 mt-2">
                  {entry.wins.map((win, i) => (
                    <Badge key={i} variant="outline">{win}</Badge>
                  ))}
                </div>
              )}
            </div>

            <div>
              <label className="text-sm font-medium mb-2 block flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-orange-500" />
                Challenges
              </label>
              <Input
                placeholder="What was difficult today?"
                onKeyPress={(e) => {
                  if (e.key === 'Enter' && e.target.value) {
                    setEntry({...entry, challenges: [...(entry.challenges || []), e.target.value]});
                    e.target.value = '';
                  }
                }}
              />
              {entry.challenges && entry.challenges.length > 0 && (
                <div className="flex flex-wrap gap-1 mt-2">
                  {entry.challenges.map((challenge, i) => (
                    <Badge key={i} variant="outline">{challenge}</Badge>
                  ))}
                </div>
              )}
            </div>

            <div>
              <label className="text-sm font-medium mb-2 block">Journal Entry</label>
              <p className="text-sm text-slate-500 italic mb-2">"{currentPrompt}"</p>
              <Textarea
                placeholder="Write about your day..."
                value={entry.entry_text}
                onChange={(e) => setEntry({...entry, entry_text: e.target.value})}
                rows={6}
              />
            </div>

            <div>
              <label className="text-sm font-medium mb-2 block flex items-center gap-2">
                <Heart className="w-4 h-4 text-rose-500" />
                Gratitude
              </label>
              <Input
                placeholder="What are you grateful for today?"
                value={entry.gratitude}
                onChange={(e) => setEntry({...entry, gratitude: e.target.value})}
              />
            </div>

            <Button onClick={handleSaveEntry} className="w-full">
              Save Entry
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}