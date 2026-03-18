import { useState } from 'react';
import { Slider } from "@/components/ui/slider";
import { cn } from "@/lib/utils";

const SEVERITY_LABELS = [
  { value: 0, label: "Never", color: "bg-emerald-500" },
  { value: 1, label: "Occasionally", color: "bg-lime-500" },
  { value: 2, label: "Often", color: "bg-amber-500" },
  { value: 3, label: "Very Often", color: "bg-rose-500" }
];

const PHQ9_LABELS = [
  { value: 0, label: "Not at all", color: "bg-emerald-500" },
  { value: 1, label: "Several days", color: "bg-lime-500" },
  { value: 2, label: "More than half", color: "bg-amber-500" },
  { value: 3, label: "Nearly every day", color: "bg-rose-500" }
];

export default function SymptomSlider({ symptom, value, onChange, category, isDepression }) {
  const labels = isDepression ? PHQ9_LABELS : SEVERITY_LABELS;
  const currentLabel = labels.find(s => s.value === value) || labels[0];
  
  return (
    <div className="bg-white rounded-xl p-4 border border-slate-100 hover:border-slate-200 transition-all">
      <div className="flex items-start justify-between mb-3">
        <div>
          <p className="font-medium text-slate-800">{symptom}</p>
          {category && (
            <span className="text-xs text-slate-500">{category}</span>
          )}
        </div>
        <span className={cn(
          "text-xs font-medium px-2 py-1 rounded-full text-white",
          currentLabel.color
        )}>
          {currentLabel.label}
        </span>
      </div>
      <Slider
        value={[value]}
        onValueChange={(vals) => onChange(vals[0])}
        max={3}
        step={1}
        className="w-full"
      />
      <div className="flex justify-between mt-2">
        {labels.map((label) => (
          <span 
            key={label.value}
            className={cn(
              "text-[10px] cursor-pointer transition-colors",
              value === label.value ? "text-slate-800 font-medium" : "text-slate-400"
            )}
            onClick={() => onChange(label.value)}
          >
            {label.label}
          </span>
        ))}
      </div>
    </div>
  );
}