import { useState } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery } from "@tanstack/react-query";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { Card, CardContent } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { FileText, Download, Mail, Loader2 } from "lucide-react";
import { format, subDays } from "date-fns";
import { jsPDF } from "jspdf";

const REPORT_SECTIONS = [
  { id: "symptoms", label: "Symptom Trends", description: "Daily symptom ratings and patterns" },
  { id: "medications", label: "Medication Log", description: "Adherence and timing" },
  { id: "side_effects", label: "Side Effects", description: "Reported side effects and severity" },
  { id: "mood", label: "Mood & Behavior", description: "Emotional patterns and incidents" },
  { id: "sleep", label: "Sleep Patterns", description: "Sleep quality and duration" },
  { id: "assessments", label: "Rating Scales", description: "Completed assessments and scores" }
];

export default function ReportGenerator({ open, onOpenChange, patients = [] }) {
  const [selectedPatient, setSelectedPatient] = useState("");
  const [dateRange, setDateRange] = useState("30");
  const [selectedSections, setSelectedSections] = useState(["symptoms", "medications"]);
  const [generating, setGenerating] = useState(false);

  const { data: symptomLogs = [] } = useQuery({
    queryKey: ['symptomLogs', selectedPatient],
    queryFn: () => base44.entities.SymptomLog.filter({ patient_id: selectedPatient }),
    enabled: !!selectedPatient
  });

  const { data: medicationLogs = [] } = useQuery({
    queryKey: ['medicationLogs', selectedPatient],
    queryFn: () => base44.entities.MedicationLog.filter({ patient_id: selectedPatient }),
    enabled: !!selectedPatient
  });

  const { data: sideEffectLogs = [] } = useQuery({
    queryKey: ['sideEffectLogs', selectedPatient],
    queryFn: () => base44.entities.SideEffectLog.filter({ patient_id: selectedPatient }),
    enabled: !!selectedPatient
  });

  const { data: moodLogs = [] } = useQuery({
    queryKey: ['moodLogs', selectedPatient],
    queryFn: () => base44.entities.MoodLog.filter({ patient_id: selectedPatient }),
    enabled: !!selectedPatient
  });

  const { data: medications = [] } = useQuery({
    queryKey: ['medications', selectedPatient],
    queryFn: () => base44.entities.Medication.filter({ patient_id: selectedPatient }),
    enabled: !!selectedPatient
  });

  const toggleSection = (sectionId) => {
    setSelectedSections(prev => 
      prev.includes(sectionId) 
        ? prev.filter(id => id !== sectionId)
        : [...prev, sectionId]
    );
  };

  const generateReport = async () => {
    setGenerating(true);
    
    try {
      const patient = patients.find(p => p.id === selectedPatient);
      const doc = new jsPDF();
      const cutoffDate = subDays(new Date(), parseInt(dateRange));
      
      // Filter data by date range
      const filteredSymptoms = symptomLogs.filter(log => new Date(log.date) >= cutoffDate);
      const filteredMedLogs = medicationLogs.filter(log => new Date(log.date) >= cutoffDate);
      const filteredSideEffects = sideEffectLogs.filter(log => new Date(log.date) >= cutoffDate);
      const filteredMoods = moodLogs.filter(log => new Date(log.date) >= cutoffDate);
      
      // Title
      doc.setFontSize(20);
      doc.text('ADHD Care Report', 20, 20);
      
      // Patient Info
      doc.setFontSize(12);
      doc.text(`Patient: ${patient?.name || 'Unknown'}`, 20, 35);
      doc.text(`Date Range: Last ${dateRange} days`, 20, 42);
      doc.text(`Report Date: ${format(new Date(), 'MMM d, yyyy')}`, 20, 49);
      
      let yPos = 65;
      
      // Symptom Trends Section
      if (selectedSections.includes('symptoms') && filteredSymptoms.length > 0) {
        if (yPos > 250) { doc.addPage(); yPos = 20; }
        doc.setFontSize(14);
        doc.setFont(undefined, 'bold');
        doc.text('Symptom Trends', 20, yPos);
        yPos += 10;
        doc.setFontSize(10);
        doc.setFont(undefined, 'normal');
        
        const avgRating = filteredSymptoms.reduce((sum, log) => sum + (log.overall_rating || 0), 0) / filteredSymptoms.length;
        doc.text(`Total logs: ${filteredSymptoms.length} | Average rating: ${avgRating.toFixed(1)}/10`, 25, yPos);
        yPos += 10;
        
        // Top reported symptoms
        const allSymptoms = {};
        filteredSymptoms.forEach(log => {
          log.symptoms?.forEach(symptom => {
            if (symptom.severity >= 2) {
              allSymptoms[symptom.name] = (allSymptoms[symptom.name] || 0) + 1;
            }
          });
        });
        
        const topSymptoms = Object.entries(allSymptoms)
          .sort((a, b) => b[1] - a[1])
          .slice(0, 10);
        
        if (topSymptoms.length > 0) {
          doc.text('Most Frequent Symptoms (moderate-severe):', 25, yPos);
          yPos += 7;
          topSymptoms.forEach(([symptom, count]) => {
            if (yPos > 270) { doc.addPage(); yPos = 20; }
            doc.text(`  • ${symptom}: ${count} times`, 30, yPos);
            yPos += 6;
          });
          yPos += 5;
        }
        
        // Rating trend
        const recentLogs = filteredSymptoms.slice(-5);
        if (recentLogs.length > 0) {
          doc.text('Recent Overall Ratings:', 25, yPos);
          yPos += 7;
          recentLogs.forEach(log => {
            if (yPos > 270) { doc.addPage(); yPos = 20; }
            doc.text(`  • ${format(new Date(log.date), 'MMM d')}: ${log.overall_rating}/10 (${log.time_of_day})`, 30, yPos);
            yPos += 6;
          });
        }
        yPos += 10;
      }
      
      // Medication Log Section
      if (selectedSections.includes('medications') && filteredMedLogs.length > 0) {
        if (yPos > 220) { doc.addPage(); yPos = 20; }
        doc.setFontSize(14);
        doc.setFont(undefined, 'bold');
        doc.text('Medication Log', 20, yPos);
        yPos += 10;
        doc.setFontSize(10);
        doc.setFont(undefined, 'normal');
        
        const takenCount = filteredMedLogs.filter(l => l.status === 'taken').length;
        const adherenceRate = Math.round((takenCount / filteredMedLogs.length) * 100);
        doc.text(`Adherence rate: ${adherenceRate}% (${takenCount}/${filteredMedLogs.length} doses)`, 25, yPos);
        yPos += 10;
        
        // Missed doses by medication
        const missedByMed = {};
        filteredMedLogs.filter(l => l.status === 'missed' || l.status === 'skipped').forEach(log => {
          if (!missedByMed[log.medication_name]) {
            missedByMed[log.medication_name] = [];
          }
          missedByMed[log.medication_name].push(format(new Date(log.date), 'MMM d'));
        });
        
        if (Object.keys(missedByMed).length > 0) {
          doc.text('Missed/Skipped Doses:', 25, yPos);
          yPos += 7;
          Object.entries(missedByMed).forEach(([med, dates]) => {
            if (yPos > 270) { doc.addPage(); yPos = 20; }
            doc.text(`  • ${med}: ${dates.join(', ')}`, 30, yPos);
            yPos += 6;
          });
        } else {
          doc.text('No missed doses in this period!', 25, yPos);
          yPos += 7;
        }
        
        // Active medications
        if (medications.length > 0) {
          yPos += 5;
          doc.text('Current Medications:', 25, yPos);
          yPos += 7;
          medications.filter(m => m.is_active).forEach(med => {
            if (yPos > 270) { doc.addPage(); yPos = 20; }
            doc.text(`  • ${med.name} ${med.dosage} - ${med.frequency?.replace(/_/g, ' ')}`, 30, yPos);
            yPos += 6;
          });
        }
        yPos += 10;
      }
      
      // Mood & Behavior Section
      if (selectedSections.includes('mood') && filteredMoods.length > 0) {
        if (yPos > 220) { doc.addPage(); yPos = 20; }
        doc.setFontSize(14);
        doc.setFont(undefined, 'bold');
        doc.text('Mood & Behavior', 20, yPos);
        yPos += 10;
        doc.setFontSize(10);
        doc.setFont(undefined, 'normal');
        
        const avgMood = filteredMoods.reduce((sum, log) => sum + (log.mood_value || 0), 0) / filteredMoods.length;
        doc.text(`Total mood logs: ${filteredMoods.length} | Average mood: ${avgMood.toFixed(1)}/5`, 25, yPos);
        yPos += 10;
        
        // Mood distribution
        const moodCounts = {};
        filteredMoods.forEach(log => {
          moodCounts[log.mood] = (moodCounts[log.mood] || 0) + 1;
        });
        
        doc.text('Mood Distribution:', 25, yPos);
        yPos += 7;
        Object.entries(moodCounts).forEach(([mood, count]) => {
          if (yPos > 270) { doc.addPage(); yPos = 20; }
          const percentage = Math.round((count / filteredMoods.length) * 100);
          doc.text(`  • ${mood}: ${count} times (${percentage}%)`, 30, yPos);
          yPos += 6;
        });
        yPos += 10;
      }
      
      // Side Effects Section
      if (selectedSections.includes('side_effects') && filteredSideEffects.length > 0) {
        if (yPos > 200) { doc.addPage(); yPos = 20; }
        doc.setFontSize(14);
        doc.setFont(undefined, 'bold');
        doc.text('Side Effects', 20, yPos);
        yPos += 10;
        doc.setFontSize(10);
        doc.setFont(undefined, 'normal');
        
        doc.text(`Total side effect reports: ${filteredSideEffects.length}`, 25, yPos);
        yPos += 10;
        
        // All side effects with severity
        const sideEffectsSummary = {};
        filteredSideEffects.forEach(log => {
          log.side_effects?.forEach(se => {
            if (!sideEffectsSummary[se.name]) {
              sideEffectsSummary[se.name] = { count: 0, totalSeverity: 0 };
            }
            sideEffectsSummary[se.name].count++;
            sideEffectsSummary[se.name].totalSeverity += se.severity;
          });
        });
        
        if (Object.keys(sideEffectsSummary).length > 0) {
          doc.text('Reported Side Effects:', 25, yPos);
          yPos += 7;
          Object.entries(sideEffectsSummary)
            .sort((a, b) => b[1].count - a[1].count)
            .forEach(([name, data]) => {
              if (yPos > 270) { doc.addPage(); yPos = 20; }
              const avgSeverity = (data.totalSeverity / data.count).toFixed(1);
              doc.text(`  • ${name}: ${data.count} times, avg severity ${avgSeverity}/3`, 30, yPos);
              yPos += 6;
            });
          yPos += 5;
        }
        
        // Sleep & Appetite summary
        const poorSleep = filteredSideEffects.filter(l => l.sleep_quality === 'poor' || l.sleep_quality === 'fair').length;
        const lowAppetite = filteredSideEffects.filter(l => l.appetite_level === 'very_low' || l.appetite_level === 'low').length;
        
        if (poorSleep > 0 || lowAppetite > 0) {
          if (yPos > 270) { doc.addPage(); yPos = 20; }
          doc.text('Additional Concerns:', 25, yPos);
          yPos += 7;
          if (poorSleep > 0) {
            doc.text(`  • Poor/Fair sleep quality: ${poorSleep} reports`, 30, yPos);
            yPos += 6;
          }
          if (lowAppetite > 0) {
            doc.text(`  • Low appetite: ${lowAppetite} reports`, 30, yPos);
            yPos += 6;
          }
        }
        yPos += 10;
      }
      
      // Sleep Patterns Section
      if (selectedSections.includes('sleep') && filteredSideEffects.length > 0) {
        if (yPos > 240) { doc.addPage(); yPos = 20; }
        doc.setFontSize(14);
        doc.setFont(undefined, 'bold');
        doc.text('Sleep Patterns', 20, yPos);
        yPos += 10;
        doc.setFontSize(10);
        doc.setFont(undefined, 'normal');
        
        const sleepQuality = {};
        filteredSideEffects.forEach(log => {
          if (log.sleep_quality) {
            sleepQuality[log.sleep_quality] = (sleepQuality[log.sleep_quality] || 0) + 1;
          }
        });
        
        if (Object.keys(sleepQuality).length > 0) {
          doc.text('Sleep Quality Distribution:', 25, yPos);
          yPos += 7;
          Object.entries(sleepQuality).forEach(([quality, count]) => {
            if (yPos > 270) { doc.addPage(); yPos = 20; }
            doc.text(`  • ${quality}: ${count} nights`, 30, yPos);
            yPos += 6;
          });
        }
        yPos += 10;
      }
      
      // Footer on last page
      doc.setFontSize(8);
      doc.setFont(undefined, 'italic');
      doc.text('Generated by ADHD Care Management System', 20, 285);
      doc.text(`Report Date: ${format(new Date(), 'MMM d, yyyy h:mm a')}`, 20, 290);
      
      // Open PDF in new tab and trigger download
      const fileName = `${patient?.name.replace(/\s+/g, '_')}_Report_${format(new Date(), 'yyyy-MM-dd')}.pdf`;
      const pdfBlob = doc.output('blob');
      const blobUrl = URL.createObjectURL(pdfBlob);
      
      // Open in new tab
      window.open(blobUrl, '_blank');
      
      // Also trigger download
      const link = document.createElement('a');
      link.href = blobUrl;
      link.download = fileName;
      link.click();
      
      // Clean up
      setTimeout(() => URL.revokeObjectURL(blobUrl), 100);
      
      setGenerating(false);
      onOpenChange(false);
    } catch (error) {
      setGenerating(false);
      console.error('Failed to generate report:', error);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <FileText className="w-5 h-5 text-violet-600" />
            Generate Appointment Report
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-6">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Child</Label>
              <Select value={selectedPatient} onValueChange={setSelectedPatient}>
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

            <div className="space-y-2">
              <Label>Date Range</Label>
              <Select value={dateRange} onValueChange={setDateRange}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="7">Last 7 days</SelectItem>
                  <SelectItem value="30">Last 30 days</SelectItem>
                  <SelectItem value="90">Last 3 months</SelectItem>
                  <SelectItem value="180">Last 6 months</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="space-y-3">
            <Label>Include in Report</Label>
            <div className="grid grid-cols-2 gap-3">
              {REPORT_SECTIONS.map(section => (
                <Card 
                  key={section.id}
                  className={`cursor-pointer transition-all ${
                    selectedSections.includes(section.id) 
                      ? 'border-violet-300 bg-violet-50' 
                      : 'border-slate-200'
                  }`}
                  onClick={() => toggleSection(section.id)}
                >
                  <CardContent className="p-4">
                    <div className="flex items-start gap-3">
                      <Checkbox 
                        checked={selectedSections.includes(section.id)}
                        className="mt-1"
                      />
                      <div>
                        <p className="font-medium text-slate-800 text-sm">{section.label}</p>
                        <p className="text-xs text-slate-500 mt-0.5">{section.description}</p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>

          {selectedPatient && (
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
              <p className="text-sm text-blue-800 mb-2 font-medium">Report Preview</p>
              <div className="space-y-1 text-xs text-blue-700">
                <p>• {symptomLogs.length} symptom logs</p>
                <p>• {medicationLogs.length} medication logs</p>
                <p>• {sideEffectLogs.length} side effect reports</p>
                <p>• {moodLogs.length} mood logs</p>
                <p>• {selectedSections.length} sections selected</p>
              </div>
            </div>
          )}

          <div className="flex gap-3">
            <Button 
              onClick={generateReport}
              disabled={!selectedPatient || generating || selectedSections.length === 0}
              className="flex-1 bg-violet-600 hover:bg-violet-700"
            >
              {generating ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Generating...
                </>
              ) : (
                <>
                  <Download className="w-4 h-4 mr-2" />
                  Download Report
                </>
              )}
            </Button>
          </div>

          <p className="text-xs text-slate-500 text-center">
            Reports include charts, trends, and organized data ready for your clinician appointment
          </p>
        </div>
      </DialogContent>
    </Dialog>
  );
}