import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Label } from "@/components/ui/label";
import { Card, CardContent } from "@/components/ui/card";

interface QuestionCardProps {
  question: {
    id: string;
    text: string;
    category?: string;
  };
  scale: Array<{ value: number; label: string }>;
  value: number | undefined;
  onChange: (value: number) => void;
}

export default function QuestionCard({ question, scale, value, onChange }: QuestionCardProps) {
  return (
    <Card className="border-slate-200">
      <CardContent className="p-6">
        <div className="space-y-4">
          <div>
            <p className="text-sm font-medium text-slate-900 leading-relaxed">
              {question.text}
            </p>
            {question.category && (
              <p className="text-xs text-slate-500 mt-1">{question.category}</p>
            )}
          </div>
          
          <RadioGroup
            value={value?.toString()}
            onValueChange={(v) => onChange(parseInt(v))}
            className="flex flex-col space-y-2"
          >
            {scale.map((option) => (
              <div
                key={option.value}
                className="flex items-center space-x-3 p-3 rounded-lg hover:bg-slate-50 transition-colors"
              >
                <RadioGroupItem
                  value={option.value.toString()}
                  id={`${question.id}-${option.value}`}
                  className="flex-shrink-0"
                />
                <Label
                  htmlFor={`${question.id}-${option.value}`}
                  className="flex-1 cursor-pointer font-normal text-slate-700"
                >
                  {option.label}
                </Label>
              </div>
            ))}
          </RadioGroup>
        </div>
      </CardContent>
    </Card>
  );
}