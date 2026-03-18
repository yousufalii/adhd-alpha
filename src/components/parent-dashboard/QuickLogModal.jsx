import { useState } from "react";
import { base44 } from "@/api/base44Client";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Checkbox } from "@/components/ui/checkbox";
import { Camera, Activity, Pill, AlertTriangle, Loader2 } from "lucide-react";
import { format } from "date-fns";

const SYMPTOM_OPTIONS = {
  hyperactivity: [
    "Fidgets with hands or feet",
    "Leaves seat when expected to stay",
    "Runs/climbs excessively",
    "Difficulty playing quietly",
    "Acts as if driven by motor",
    "Talks excessively"
  ],
  inattention: [
    "Fails to pay close attention to details",
    "Difficulty sustaining attention",
    "Does not seem to listen",
    "Does not follow through on instructions",
    "Difficulty organizing tasks",
    "Avoids tasks requiring sustained mental effort",
    "Loses things necessary for tasks",
    "Easily distracted",
    "Forgetful in daily activities"
  ],
  impulsivity: [
    "Blurts out answers",
    "Difficulty waiting turn",
    "Interrupts or intrudes on others",
    "Acts without thinking",
    "Impatient"
  ],
  mood: [
    "Irritable or angry",
    "Mood swings",
    "Easily frustrated",
    "Low mood or sadness",
    "Anxious or worried"
  ],
  sleep: [
    "Difficulty falling asleep",
    "Frequent night wakings",
    "Early morning awakening",
    "Restless sleep",
    "Nightmares"
  ],
  appetite: [
    "Decreased appetite",
    "Increased appetite",
    "Picky eating",
    "Refuses meals",
    "Stomachaches"
  ]
};

export default function QuickLogModal({ open, onOpenChange, patients = [] }) {
  const queryClient = useQueryClient();
  const [logType, setLogType] = useState("symptom");
  
  const [formData, setFormData] = useState({
    date: format(new Date(), 'yyyy-MM-dd'),
    notes: "",
    patient_id: "",
    category: "hyperactivity",
    selectedSymptoms: []
  });

  const createSymptomLogMutation = useMutation({
    mutationFn: (data) => base44.entities.SymptomLog.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['symptomLogs'] });
      onOpenChange(false);
      resetForm();
    }
  });

  const resetForm = () => {
    setFormData({
      date: format(new Date(), 'yyyy-MM-dd'),
      notes: "",
      patient_id: "",
      category: "hyperactivity",
      selectedSymptoms: []
    });
  };

  const toggleSymptom = (symptom) => {
    setFormData(prev => ({
      ...prev,
      selectedSymptoms: prev.selectedSymptoms.includes(symptom)
        ? prev.selectedSymptoms.filter(s => s !== symptom)
        : [...prev.selectedSymptoms, symptom]
    }));
  };

  const handleSubmit = () => {
    const now = new Date();
    const dayOfWeek = now.toLocaleDateString('en-US', { weekday: 'long' });
    
    createSymptomLogMutation.mutate({
      ...formData,
      reporter_role: "parent",
      day_of_week: dayOfWeek,
      time_of_day: now.getHours() < 12 ? "morning" : 
                    now.getHours() < 17 ? "afternoon" : "evening"
    });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Quick Log Entry</DialogTitle>
        </DialogHeader>
        
        <Tabs value={logType} onValueChange={setLogType}>
          <TabsList className="grid grid-cols-3 w-full">
            <TabsTrigger value="symptom">
              <Activity className="w-4 h-4 mr-1" />
              Symptom
            </TabsTrigger>
            <TabsTrigger value="behavior">
              <Camera className="w-4 h-4 mr-1" />
              Behavior
            </TabsTrigger>
            <TabsTrigger value="incident">
              <AlertTriangle className="w-4 h-4 mr-1" />
              Incident
            </TabsTrigger>
          </TabsList>

          <TabsContent value="symptom" className="space-y-4 mt-4">
            {patients.length > 0 && (
              <div className="space-y-2">
                <Label>Child</Label>
                <Select 
                  value={formData.patient_id}
                  onValueChange={(v) => setFormData({...formData, patient_id: v})}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select child" />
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
              <Label>Category</Label>
              <Select 
                value={formData.category}
                onValueChange={(v) => setFormData({...formData, category: v, selectedSymptoms: []})}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="hyperactivity">Hyperactivity</SelectItem>
                  <SelectItem value="inattention">Inattention</SelectItem>
                  <SelectItem value="impulsivity">Impulsivity</SelectItem>
                  <SelectItem value="mood">Mood</SelectItem>
                  <SelectItem value="sleep">Sleep</SelectItem>
                  <SelectItem value="appetite">Appetite</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label>Specific Symptoms (Select all that apply)</Label>
              <div className="border rounded-lg p-3 max-h-48 overflow-y-auto space-y-2">
                {SYMPTOM_OPTIONS[formData.category]?.map((symptom) => (
                  <div key={symptom} className="flex items-center space-x-2">
                    <Checkbox
                      id={symptom}
                      checked={formData.selectedSymptoms.includes(symptom)}
                      onCheckedChange={() => toggleSymptom(symptom)}
                    />
                    <label
                      htmlFor={symptom}
                      className="text-sm font-normal leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70 cursor-pointer"
                    >
                      {symptom}
                    </label>
                  </div>
                ))}
              </div>
              {formData.selectedSymptoms.length > 0 && (
                <p className="text-xs text-violet-600">
                  {formData.selectedSymptoms.length} symptom(s) selected
                </p>
              )}
            </div>

            <div className="space-y-2">
              <Label>Notes</Label>
              <Textarea 
                placeholder="Describe what you observed..."
                value={formData.notes}
                onChange={(e) => setFormData({...formData, notes: e.target.value})}
                rows={4}
              />
            </div>

            <Button 
              onClick={handleSubmit}
              disabled={createSymptomLogMutation.isPending}
              className="w-full bg-violet-600 hover:bg-violet-700"
            >
              {createSymptomLogMutation.isPending ? (
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
              ) : (
                <Activity className="w-4 h-4 mr-2" />
              )}
              Save Log
            </Button>
          </TabsContent>

          <TabsContent value="behavior" className="space-y-4 mt-4">
            {patients.length > 0 && (
              <div className="space-y-2">
                <Label>Child</Label>
                <Select 
                  value={formData.patient_id}
                  onValueChange={(v) => setFormData({...formData, patient_id: v})}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select child" />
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
              <Label>Notes</Label>
              <Textarea 
                placeholder="Describe the behavior you observed..."
                value={formData.notes}
                onChange={(e) => setFormData({...formData, notes: e.target.value})}
                rows={4}
              />
            </div>

            <Button 
              onClick={handleSubmit}
              disabled={createSymptomLogMutation.isPending}
              className="w-full bg-violet-600 hover:bg-violet-700"
            >
              {createSymptomLogMutation.isPending ? (
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
              ) : (
                <Camera className="w-4 h-4 mr-2" />
              )}
              Save Log
            </Button>
          </TabsContent>

          <TabsContent value="incident" className="space-y-4 mt-4">
            {patients.length > 0 && (
              <div className="space-y-2">
                <Label>Child</Label>
                <Select 
                  value={formData.patient_id}
                  onValueChange={(v) => setFormData({...formData, patient_id: v})}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select child" />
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
              <Label>Notes</Label>
              <Textarea 
                placeholder="Describe the incident that occurred..."
                value={formData.notes}
                onChange={(e) => setFormData({...formData, notes: e.target.value})}
                rows={4}
              />
            </div>

            <Button 
              onClick={handleSubmit}
              disabled={createSymptomLogMutation.isPending}
              className="w-full bg-violet-600 hover:bg-violet-700"
            >
              {createSymptomLogMutation.isPending ? (
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
              ) : (
                <AlertTriangle className="w-4 h-4 mr-2" />
              )}
              Save Log
            </Button>
          </TabsContent>
        </Tabs>
      </DialogContent>
    </Dialog>
  );
}