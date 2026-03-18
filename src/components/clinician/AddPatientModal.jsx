import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card, CardContent } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import { Plus, X } from "lucide-react";
import { toast } from "sonner";

const COMMON_MENTAL_HEALTH_DIAGNOSES = [
  "ADHD - Combined Type",
  "ADHD - Predominantly Inattentive",
  "ADHD - Predominantly Hyperactive-Impulsive",
  "Depression (Major Depressive Disorder)",
  "Generalized Anxiety Disorder",
  "Social Anxiety Disorder",
  "Panic Disorder",
  "Obsessive-Compulsive Disorder (OCD)",
  "Bipolar Disorder",
  "Oppositional Defiant Disorder (ODD)",
  "Conduct Disorder",
  "Autism Spectrum Disorder (ASD)",
  "Post-Traumatic Stress Disorder (PTSD)",
  "Specific Learning Disorder",
  "Disruptive Mood Dysregulation Disorder",
  "Adjustment Disorder",
  "Other"
];

const COMMON_ADHD_MEDICATIONS = [
  "Adderall (amphetamine/dextroamphetamine)",
  "Adderall XR",
  "Ritalin (methylphenidate)",
  "Ritalin LA",
  "Concerta (methylphenidate ER)",
  "Vyvanse (lisdexamfetamine)",
  "Focalin (dexmethylphenidate)",
  "Focalin XR",
  "Strattera (atomoxetine)",
  "Intuniv (guanfacine)",
  "Kapvay (clonidine)",
  "Quillivant XR",
  "Daytrana",
  "Mydayis",
  "Azstarys",
  "Other"
];

export default function AddPatientModal({ open, onOpenChange, onPatientAdded }) {
  const [formData, setFormData] = useState({
    name: "",
    date_of_birth: "",
    parent_name: "",
    parent_email: "",
    parent_phone: "",
    diagnoses: [],
    medications: []
  });

  const [currentMedication, setCurrentMedication] = useState({
    name: "",
    dosage: "",
    frequency: "once_daily",
    time1: "08:00",
    time2: "14:00"
  });

  const handleAddMedication = () => {
    if (!currentMedication.name || !currentMedication.dosage) {
      toast.error("Please enter both medication name and dosage");
      return;
    }

    const scheduledTimes = currentMedication.frequency === "twice_daily"
      ? [currentMedication.time1, currentMedication.time2]
      : [currentMedication.time1];

    setFormData({
      ...formData,
      medications: [...formData.medications, {
        name: currentMedication.name,
        dosage: currentMedication.dosage,
        frequency: currentMedication.frequency,
        scheduled_times: scheduledTimes
      }]
    });
    
    setCurrentMedication({ name: "", dosage: "", frequency: "once_daily", time1: "08:00", time2: "14:00" });
  };

  const handleDiagnosisToggle = (diagnosis) => {
    setFormData({
      ...formData,
      diagnoses: formData.diagnoses.includes(diagnosis)
        ? formData.diagnoses.filter(d => d !== diagnosis)
        : [...formData.diagnoses, diagnosis]
    });
  };

  const handleRemoveMedication = (index) => {
    setFormData({
      ...formData,
      medications: formData.medications.filter((_, i) => i !== index)
    });
  };

  const handleSubmit = async () => {
    if (!formData.name || !formData.date_of_birth) {
      toast.error("Please fill in required fields (Name and Date of Birth)");
      return;
    }

    try {
      await onPatientAdded(formData);
      
      // Reset form
      setFormData({
        name: "",
        date_of_birth: "",
        parent_name: "",
        parent_email: "",
        parent_phone: "",
        diagnoses: [],
        medications: []
      });
      
      onOpenChange(false);
    } catch (error) {
      toast.error("Failed to add patient", {
        description: error.message
      });
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Add New Patient</DialogTitle>
        </DialogHeader>
        
        <div className="space-y-6 mt-4">
          {/* Patient Information */}
          <div className="space-y-4">
            <h3 className="text-sm font-semibold text-slate-700">Patient Information</h3>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Patient Name <span className="text-rose-500">*</span></Label>
                <Input
                  placeholder="Enter patient name"
                  value={formData.name}
                  onChange={(e) => setFormData({...formData, name: e.target.value})}
                />
              </div>

              <div className="space-y-2">
                <Label>Date of Birth <span className="text-rose-500">*</span></Label>
                <Input
                  type="date"
                  value={formData.date_of_birth}
                  onChange={(e) => setFormData({...formData, date_of_birth: e.target.value})}
                />
              </div>
            </div>
          </div>

          {/* Parent/Guardian Information */}
          <div className="space-y-4">
            <h3 className="text-sm font-semibold text-slate-700">Parent/Guardian Information</h3>
            
            <div className="space-y-4">
              <div className="space-y-2">
                <Label>Parent/Guardian Name</Label>
                <Input
                  placeholder="Enter parent name"
                  value={formData.parent_name}
                  onChange={(e) => setFormData({...formData, parent_name: e.target.value})}
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Email Address</Label>
                  <Input
                    type="email"
                    placeholder="parent@example.com"
                    value={formData.parent_email}
                    onChange={(e) => setFormData({...formData, parent_email: e.target.value})}
                  />
                </div>

                <div className="space-y-2">
                  <Label>Phone Number</Label>
                  <Input
                    type="tel"
                    placeholder="+1 (555) 123-4567"
                    value={formData.parent_phone}
                    onChange={(e) => setFormData({...formData, parent_phone: e.target.value})}
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Diagnosis */}
          <div className="space-y-3">
            <Label>Diagnosis (Select all that apply)</Label>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 max-h-64 overflow-y-auto border border-slate-200 rounded-lg p-4">
              {COMMON_MENTAL_HEALTH_DIAGNOSES.map((diagnosis) => (
                <div key={diagnosis} className="flex items-center space-x-2">
                  <Checkbox
                    id={diagnosis}
                    checked={formData.diagnoses.includes(diagnosis)}
                    onCheckedChange={() => handleDiagnosisToggle(diagnosis)}
                  />
                  <label
                    htmlFor={diagnosis}
                    className="text-sm text-slate-700 cursor-pointer leading-tight"
                  >
                    {diagnosis}
                  </label>
                </div>
              ))}
            </div>
            {formData.diagnoses.length > 0 && (
              <div className="flex flex-wrap gap-2">
                <Label className="text-xs text-slate-500">Selected:</Label>
                {formData.diagnoses.map((diagnosis) => (
                  <Badge key={diagnosis} variant="outline" className="text-xs">
                    {diagnosis}
                  </Badge>
                ))}
              </div>
            )}
          </div>

          {/* Medications */}
          <div className="space-y-4">
            <h3 className="text-sm font-semibold text-slate-700">Medications</h3>
            
            <div className="space-y-3">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div className="space-y-2">
                  <Label>Medication</Label>
                  <Select
                    value={currentMedication.name}
                    onValueChange={(v) => setCurrentMedication({...currentMedication, name: v})}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select medication" />
                    </SelectTrigger>
                    <SelectContent>
                      {COMMON_ADHD_MEDICATIONS.map((med) => (
                        <SelectItem key={med} value={med}>{med}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label>Dosage</Label>
                  <Input
                    placeholder="e.g., 10mg"
                    value={currentMedication.dosage}
                    onChange={(e) => setCurrentMedication({...currentMedication, dosage: e.target.value})}
                  />
                </div>
              </div>

              <div className="space-y-3">
                <div className="space-y-2">
                  <Label>Frequency</Label>
                  <Select
                    value={currentMedication.frequency}
                    onValueChange={(v) => setCurrentMedication({...currentMedication, frequency: v})}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="once_daily">Once Daily</SelectItem>
                      <SelectItem value="twice_daily">Twice Daily</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-2">
                    <Label>{currentMedication.frequency === "twice_daily" ? "First Dose Time" : "Time"}</Label>
                    <Select
                      value={currentMedication.time1}
                      onValueChange={(v) => setCurrentMedication({...currentMedication, time1: v})}
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="morning">Morning</SelectItem>
                        <SelectItem value="afternoon">Afternoon</SelectItem>
                        <SelectItem value="evening">Evening</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  {currentMedication.frequency === "twice_daily" && (
                    <div className="space-y-2">
                      <Label>Second Dose Time</Label>
                      <Select
                        value={currentMedication.time2}
                        onValueChange={(v) => setCurrentMedication({...currentMedication, time2: v})}
                      >
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="morning">Morning</SelectItem>
                          <SelectItem value="afternoon">Afternoon</SelectItem>
                          <SelectItem value="evening">Evening</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  )}
                </div>
              </div>

              <Button
                type="button"
                onClick={handleAddMedication}
                variant="outline"
                className="w-full"
              >
                <Plus className="w-4 h-4 mr-2" />
                Add Medication
              </Button>

              {/* Display added medications */}
              {formData.medications.length > 0 && (
                <div className="space-y-2">
                  <Label className="text-xs text-slate-500">Added Medications:</Label>
                  <div className="space-y-2">
                    {formData.medications.map((med, index) => (
                      <Card key={index} className="bg-slate-50">
                        <CardContent className="p-3">
                          <div className="flex items-center justify-between">
                            <div className="flex-1">
                              <p className="text-sm font-medium text-slate-800">{med.name}</p>
                              <p className="text-xs text-slate-500">
                                {med.dosage} • {med.frequency === "twice_daily" ? "Twice daily" : "Once daily"}
                                {med.scheduled_times && ` • ${med.scheduled_times.join(", ")}`}
                              </p>
                            </div>
                            <Button
                              type="button"
                              size="sm"
                              variant="ghost"
                              onClick={() => handleRemoveMedication(index)}
                              className="text-rose-600 hover:text-rose-700"
                            >
                              <X className="w-4 h-4" />
                            </Button>
                          </div>
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Submit Button */}
          <div className="flex gap-3 pt-4 border-t">
            <Button
              variant="outline"
              onClick={() => onOpenChange(false)}
              className="flex-1"
            >
              Cancel
            </Button>
            <Button
              onClick={handleSubmit}
              className="flex-1 bg-violet-600 hover:bg-violet-700"
            >
              Add Patient
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}