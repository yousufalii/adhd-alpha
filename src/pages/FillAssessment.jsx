import { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation } from "@tanstack/react-query";
import { VANDERBILT_PARENT_QUESTIONS, VANDERBILT_PERFORMANCE_QUESTIONS, ANSWER_OPTIONS, PERFORMANCE_OPTIONS } from "@/components/assessment/VanderbiltParentForm";
import { VANDERBILT_TEACHER_QUESTIONS, TEACHER_PERFORMANCE_QUESTIONS } from "@/components/assessment/VanderbiltTeacherForm";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Progress } from "@/components/ui/progress";
import { Brain, CheckCircle, Loader2, AlertCircle, ChevronLeft, ChevronRight } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { cn } from "@/lib/utils";

export default function FillAssessment() {
  const urlParams = new URLSearchParams(window.location.search);
  const publicId = urlParams.get('pid');
  const token = urlParams.get('token');

  const [currentStep, setCurrentStep] = useState(0);
  const [responses, setResponses] = useState({});
  const [respondentName, setRespondentName] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState(null);

  const { data: assessment, isLoading, isError } = useQuery({
    queryKey: ['assessment', publicId],
    queryFn: async () => {
      const response = await base44.functions.invoke('getPublicAssessment', {
        pid: publicId,
        token
      });
      
      if (!response.data.assessment) {
        throw new Error(response.data.error || 'Invalid or expired link');
      }
      
      return response.data.assessment;
    },
    enabled: !!publicId && !!token,
    retry: false
  });

  const submitMutation = useMutation({
    mutationFn: async (data) => {
      // Calculate subscale scores - count items rated 2 or 3 (Often or Very Often)
      const subscaleScores = {
        inattention: 0,
        hyperactivity: 0,
        oppositional_defiant: 0,
        conduct: 0,
        anxiety_depression: 0
      };

      const questions = assessment.assessment_type === 'vanderbilt_teacher' 
        ? VANDERBILT_TEACHER_QUESTIONS 
        : VANDERBILT_PARENT_QUESTIONS;

      questions.forEach(q => {
        const answer = responses[q.id];
        if (answer !== undefined && subscaleScores[q.subscale] !== undefined) {
          // Each item rated 2 or 3 (Often/Very Often) contributes 1 point
          subscaleScores[q.subscale] += (answer >= 2 ? 1 : 0);
        }
      });

      const totalScore = Object.values(subscaleScores).reduce((a, b) => a + b, 0);

      // Submit via backend function
      const response = await base44.functions.invoke('submitPublicAssessment', {
        assessmentId: assessment.id,
        token,
        respondentName,
        responses: data.responses,
        subscaleScores,
        totalScore
      });

      if (!response.data.success) {
        throw new Error(response.data.error || 'Failed to submit assessment');
      }
    },
    onSuccess: () => {
      setSubmitted(true);
    },
    onError: (err) => {
      setError(err.message);
    }
  });

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-violet-50 to-slate-50 flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="w-12 h-12 animate-spin text-violet-600 mx-auto mb-4" />
          <p className="text-slate-600">Loading assessment...</p>
        </div>
      </div>
    );
  }

  if (isError || !assessment) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-violet-50 to-slate-50 flex items-center justify-center p-4">
        <Card className="max-w-md w-full">
          <CardContent className="p-8 text-center">
            <AlertCircle className="w-16 h-16 text-rose-500 mx-auto mb-4" />
            <h2 className="text-xl font-semibold text-slate-800 mb-2">Invalid Link</h2>
            <p className="text-slate-600">
              This assessment link is invalid, expired, or has already been completed.
            </p>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (submitted) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-violet-50 to-slate-50 flex items-center justify-center p-4">
        <Card className="max-w-md w-full">
          <CardContent className="p-8 text-center">
            <div className="w-20 h-20 rounded-full bg-emerald-100 flex items-center justify-center mx-auto mb-6">
              <CheckCircle className="w-10 h-10 text-emerald-600" />
            </div>
            <h2 className="text-2xl font-semibold text-slate-800 mb-2">Thank You!</h2>
            <p className="text-slate-600">
              Your assessment has been submitted successfully. The care team will review your responses.
            </p>
          </CardContent>
        </Card>
      </div>
    );
  }

  const questions = assessment.assessment_type === 'vanderbilt_teacher' 
    ? VANDERBILT_TEACHER_QUESTIONS 
    : VANDERBILT_PARENT_QUESTIONS;

  const performanceQuestions = assessment.assessment_type === 'vanderbilt_teacher'
    ? TEACHER_PERFORMANCE_QUESTIONS
    : VANDERBILT_PERFORMANCE_QUESTIONS;

  const QUESTIONS_PER_PAGE = 10;
  const totalPages = Math.ceil(questions.length / QUESTIONS_PER_PAGE) + 2; // +1 for intro, +1 for performance
  const currentQuestions = questions.slice(
    (currentStep - 1) * QUESTIONS_PER_PAGE,
    currentStep * QUESTIONS_PER_PAGE
  );

  const progress = (currentStep / totalPages) * 100;

  const handleResponse = (questionId, value) => {
    setResponses(prev => ({
      ...prev,
      [questionId]: value
    }));
  };

  const canProceed = () => {
    if (currentStep === 0) return respondentName.trim().length > 0;
    if (currentStep > 0 && currentStep <= Math.ceil(questions.length / QUESTIONS_PER_PAGE)) {
      return currentQuestions.every(q => responses[q.id] !== undefined);
    }
    if (currentStep === totalPages - 1) {
      return performanceQuestions.every(q => responses[q.id] !== undefined);
    }
    return true;
  };

  const handleSubmit = () => {
    const formattedResponses = Object.entries(responses).map(([id, value]) => {
      const question = [...questions, ...performanceQuestions].find(q => q.id === id);
      const answerOption = ANSWER_OPTIONS.find(o => o.value === value) || PERFORMANCE_OPTIONS.find(o => o.value === value);
      return {
        question_id: id,
        question_text: question?.text || '',
        answer: value,
        answer_text: answerOption?.label || ''
      };
    });

    submitMutation.mutate({ responses: formattedResponses });
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-violet-50 via-white to-slate-50">
      {/* Header */}
      <div className="bg-white border-b border-slate-200 sticky top-0 z-10">
        <div className="max-w-3xl mx-auto px-4 py-4">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-violet-500 to-purple-600 flex items-center justify-center">
              <Brain className="w-5 h-5 text-white" />
            </div>
            <div>
              <h1 className="font-semibold text-slate-800">ADHD Assessment</h1>
              <p className="text-sm text-slate-500">For: {assessment.patient_name}</p>
            </div>
          </div>
          <Progress value={progress} className="h-2" />
          <p className="text-xs text-slate-500 mt-2">
            Step {currentStep + 1} of {totalPages}
          </p>
        </div>
      </div>

      {/* Content */}
      <div className="max-w-3xl mx-auto px-4 py-8">
        <AnimatePresence mode="wait">
          {currentStep === 0 && (
            <motion.div
              key="intro"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
            >
              <Card className="shadow-sm">
                <CardHeader>
                  <CardTitle>Welcome to the Assessment</CardTitle>
                </CardHeader>
                <CardContent className="space-y-6">
                  <div className="bg-violet-50 rounded-xl p-4">
                    <h3 className="font-medium text-violet-800 mb-2">
                      {assessment.assessment_type?.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase())}
                    </h3>
                    <p className="text-sm text-violet-700">
                      This assessment helps evaluate attention, behavior, and emotional symptoms. 
                      Please answer based on the child's behavior over the past 6 months.
                    </p>
                  </div>

                  <div className="space-y-4">
                    <div className="space-y-2">
                      <Label>Your Name</Label>
                      <Input 
                        placeholder="Enter your full name"
                        value={respondentName}
                        onChange={(e) => setRespondentName(e.target.value)}
                      />
                    </div>
                    <p className="text-sm text-slate-500">
                      You are completing this as a <strong className="text-slate-700">{assessment.recipient_role}</strong>
                    </p>
                  </div>

                  <div className="bg-slate-50 rounded-xl p-4">
                    <h4 className="font-medium text-slate-800 mb-2">Instructions</h4>
                    <ul className="text-sm text-slate-600 space-y-1">
                      <li>• Rate each behavior from "Never" to "Very Often"</li>
                      <li>• Base your answers on the past 6 months</li>
                      <li>• There are no right or wrong answers</li>
                      <li>• Your responses are confidential</li>
                    </ul>
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          )}

          {currentStep > 0 && currentStep <= Math.ceil(questions.length / QUESTIONS_PER_PAGE) && (
            <motion.div
              key={`questions-${currentStep}`}
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
            >
              <Card className="shadow-sm">
                <CardHeader>
                  <CardTitle className="text-lg">Behavior Questions</CardTitle>
                  <p className="text-sm text-slate-500">
                    Questions {(currentStep - 1) * QUESTIONS_PER_PAGE + 1} - {Math.min(currentStep * QUESTIONS_PER_PAGE, questions.length)} of {questions.length}
                  </p>
                </CardHeader>
                <CardContent className="space-y-6">
                  {currentQuestions.map((question, idx) => (
                    <div key={question.id} className="space-y-3 pb-4 border-b border-slate-100 last:border-0">
                      <p className="font-medium text-slate-800">
                        {(currentStep - 1) * QUESTIONS_PER_PAGE + idx + 1}. {question.text}
                      </p>
                      <RadioGroup
                        value={responses[question.id]?.toString()}
                        onValueChange={(v) => handleResponse(question.id, parseInt(v))}
                        className="flex flex-wrap gap-3"
                      >
                        {ANSWER_OPTIONS.map((option) => (
                          <div key={option.value} className="flex items-center">
                            <RadioGroupItem 
                              value={option.value.toString()} 
                              id={`${question.id}-${option.value}`}
                              className="peer sr-only"
                            />
                            <Label
                              htmlFor={`${question.id}-${option.value}`}
                              className={cn(
                                "px-4 py-2 rounded-lg border cursor-pointer transition-all min-h-[44px] flex items-center justify-center text-center",
                                responses[question.id] === option.value
                                  ? "bg-violet-100 border-violet-300 text-violet-800"
                                  : "bg-white border-slate-200 hover:border-slate-300 active:bg-slate-50"
                              )}
                            >
                              {option.label}
                            </Label>
                          </div>
                        ))}
                      </RadioGroup>
                    </div>
                  ))}
                </CardContent>
              </Card>
            </motion.div>
          )}

          {currentStep === totalPages - 1 && (
            <motion.div
              key="performance"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
            >
              <Card className="shadow-sm">
                <CardHeader>
                  <CardTitle className="text-lg">Performance Questions</CardTitle>
                  <p className="text-sm text-slate-500">
                    Rate the child's performance in these areas
                  </p>
                </CardHeader>
                <CardContent className="space-y-6">
                  {performanceQuestions.map((question, idx) => (
                    <div key={question.id} className="space-y-3 pb-4 border-b border-slate-100 last:border-0">
                      <p className="font-medium text-slate-800">
                        {idx + 1}. {question.text}
                        <span className="text-sm text-slate-500 ml-2">({question.category})</span>
                      </p>
                      <RadioGroup
                        value={responses[question.id]?.toString()}
                        onValueChange={(v) => handleResponse(question.id, parseInt(v))}
                        className="flex flex-wrap gap-2"
                      >
                        {PERFORMANCE_OPTIONS.map((option) => (
                          <div key={option.value} className="flex items-center">
                            <RadioGroupItem 
                              value={option.value.toString()} 
                              id={`${question.id}-${option.value}`}
                              className="peer sr-only"
                            />
                            <Label
                              htmlFor={`${question.id}-${option.value}`}
                              className={cn(
                                "px-3 py-2 rounded-lg border cursor-pointer transition-all text-sm min-h-[44px] flex items-center justify-center text-center",
                                responses[question.id] === option.value
                                  ? "bg-violet-100 border-violet-300 text-violet-800"
                                  : "bg-white border-slate-200 hover:border-slate-300 active:bg-slate-50"
                              )}
                            >
                              {option.label}
                            </Label>
                          </div>
                        ))}
                      </RadioGroup>
                    </div>
                  ))}
                </CardContent>
              </Card>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Navigation */}
        <div className="flex justify-between mt-6">
          <Button
            variant="outline"
            onClick={() => setCurrentStep(prev => prev - 1)}
            disabled={currentStep === 0}
          >
            <ChevronLeft className="w-4 h-4 mr-1" />
            Previous
          </Button>

          {currentStep < totalPages - 1 ? (
            <Button
              onClick={() => setCurrentStep(prev => prev + 1)}
              disabled={!canProceed()}
              className="bg-violet-600 hover:bg-violet-700"
            >
              Next
              <ChevronRight className="w-4 h-4 ml-1" />
            </Button>
          ) : (
            <Button
              onClick={handleSubmit}
              disabled={!canProceed() || submitMutation.isPending}
              className="bg-emerald-600 hover:bg-emerald-700"
            >
              {submitMutation.isPending ? (
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
              ) : (
                <CheckCircle className="w-4 h-4 mr-2" />
              )}
              Submit Assessment
            </Button>
          )}
        </div>

        {error && (
          <p className="text-rose-600 text-sm mt-4 text-center">{error}</p>
        )}
      </div>
    </div>
  );
}