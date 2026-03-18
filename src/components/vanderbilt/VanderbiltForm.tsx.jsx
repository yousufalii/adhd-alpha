import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import QuestionCard from "./QuestionCard";
import ProgressBar from "./ProgressBar";
import { ChevronLeft, ChevronRight } from "lucide-react";

interface VanderbiltSchema {
  title: string;
  description: string;
  pages: Array<{
    title: string;
    questions: Array<{
      id: string;
      text: string;
      category?: string;
    }>;
  }>;
  scale: Array<{ value: number; label: string }>;
}

interface VanderbiltFormProps {
  schema: VanderbiltSchema;
  onSubmit: (responses: Record<string, number>) => void;
  initialValues?: Record<string, number>;
}

export default function VanderbiltForm({ schema, onSubmit, initialValues = {} }: VanderbiltFormProps) {
  const [currentPage, setCurrentPage] = useState(0);
  const [responses, setResponses] = useState<Record<string, number>>(initialValues);

  const currentPageData = schema.pages[currentPage];
  const isLastPage = currentPage === schema.pages.length - 1;
  const isFirstPage = currentPage === 0;

  // Check if all questions on current page are answered
  const currentPageComplete = currentPageData.questions.every(
    (q) => responses[q.id] !== undefined
  );

  const handleNext = () => {
    if (isLastPage) {
      onSubmit(responses);
    } else {
      setCurrentPage((prev) => prev + 1);
    }
  };

  const handlePrevious = () => {
    if (!isFirstPage) {
      setCurrentPage((prev) => prev - 1);
    }
  };

  const handleResponse = (questionId: string, value: number) => {
    setResponses((prev) => ({
      ...prev,
      [questionId]: value,
    }));
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      {/* Header */}
      <Card className="border-violet-200 bg-gradient-to-br from-violet-50 to-purple-50">
        <CardHeader>
          <CardTitle className="text-2xl text-violet-900">{schema.title}</CardTitle>
          <CardDescription className="text-violet-700">{schema.description}</CardDescription>
        </CardHeader>
      </Card>

      {/* Progress */}
      <ProgressBar currentPage={currentPage} totalPages={schema.pages.length} />

      {/* Page Title */}
      <div className="text-center">
        <h2 className="text-xl font-semibold text-slate-800">{currentPageData.title}</h2>
      </div>

      {/* Questions */}
      <div className="space-y-4">
        {currentPageData.questions.map((question) => (
          <QuestionCard
            key={question.id}
            question={question}
            scale={schema.scale}
            value={responses[question.id]}
            onChange={(value) => handleResponse(question.id, value)}
          />
        ))}
      </div>

      {/* Navigation */}
      <div className="flex justify-between items-center pt-6 border-t border-slate-200">
        <Button
          variant="outline"
          onClick={handlePrevious}
          disabled={isFirstPage}
          className="gap-2"
        >
          <ChevronLeft className="w-4 h-4" />
          Previous
        </Button>

        <div className="text-sm text-slate-500">
          {Object.keys(responses).length} of {schema.pages.reduce((sum, p) => sum + p.questions.length, 0)} answered
        </div>

        <Button
          onClick={handleNext}
          disabled={!currentPageComplete}
          className="gap-2 bg-violet-600 hover:bg-violet-700"
        >
          {isLastPage ? "Submit" : "Next"}
          {!isLastPage && <ChevronRight className="w-4 h-4" />}
        </Button>
      </div>
    </div>
  );
}