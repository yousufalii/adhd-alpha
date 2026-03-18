import { useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Play, Pause, RotateCcw, Timer } from "lucide-react";
import { motion } from "framer-motion";
import { useTimer } from "@/components/TimerContext";

export default function FocusTimer({ onSessionComplete }) {
  const {
    duration,
    timeLeft,
    isRunning,
    mode,
    alarmPlaying,
    setIsRunning,
    handleReset,
    switchMode,
    setTimerDuration,
    stopAlarm,
    registerSessionCompleteCallback
  } = useTimer();

  useEffect(() => {
    registerSessionCompleteCallback(onSessionComplete);
  }, [onSessionComplete, registerSessionCompleteCallback]);

  const minutes = Math.floor(timeLeft / 60);
  const seconds = timeLeft % 60;
  const progress = mode === "focus" 
    ? ((duration * 60 - timeLeft) / (duration * 60)) * 100
    : ((5 * 60 - timeLeft) / (5 * 60)) * 100;

  return (
    <Card className="shadow-lg border-2 border-blue-200 bg-gradient-to-br from-white to-blue-50">
      <CardHeader>
        <CardTitle className="text-2xl font-bold text-blue-700 flex items-center gap-2">
          <Timer className="w-6 h-6" />
          Focus Timer
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-6">
        <div className="flex gap-2">
          <Button
            onClick={switchMode}
            variant={mode === "focus" ? "default" : "outline"}
            className="flex-1 bg-blue-500 hover:bg-blue-600"
          >
            Focus
          </Button>
          <Button
            onClick={switchMode}
            variant={mode === "break" ? "default" : "outline"}
            className="flex-1 bg-emerald-500 hover:bg-emerald-600"
          >
            Break (5 min)
          </Button>
        </div>

        {mode === "focus" && !isRunning && !alarmPlaying && (
          <div className="flex gap-2 flex-wrap justify-center">
            {[5, 10, 15, 25, 30].map(mins => (
              <Button
                key={mins}
                onClick={() => setTimerDuration(mins)}
                variant={duration === mins ? "default" : "outline"}
                size="sm"
                className={duration === mins ? "bg-blue-600" : ""}
              >
                {mins} min
              </Button>
            ))}
          </div>
        )}

        <div className="relative">
          <div className="w-48 h-48 mx-auto relative">
            <svg className="transform -rotate-90 w-48 h-48">
              <circle
                cx="96"
                cy="96"
                r="88"
                stroke="currentColor"
                strokeWidth="12"
                fill="none"
                className="text-slate-200"
              />
              <motion.circle
                cx="96"
                cy="96"
                r="88"
                stroke="currentColor"
                strokeWidth="12"
                fill="none"
                className={mode === "focus" ? "text-blue-500" : "text-emerald-500"}
                strokeDasharray={2 * Math.PI * 88}
                strokeDashoffset={2 * Math.PI * 88 * (1 - progress / 100)}
                strokeLinecap="round"
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <div className="text-5xl font-bold text-slate-800">
                {String(minutes).padStart(2, '0')}:{String(seconds).padStart(2, '0')}
              </div>
              <div className="text-sm text-slate-500 mt-1">
                {alarmPlaying ? "Time's up! ⏰" : mode === "focus" ? "Stay focused! 🎯" : "Take a break 😌"}
              </div>
            </div>
          </div>
        </div>

        <div className="flex gap-3">
          <Button
            onClick={() => {
              if (alarmPlaying || timeLeft === 0) {
                stopAlarm();
                handleReset();
              } else {
                setIsRunning(!isRunning);
              }
            }}
            className={`flex-1 h-14 text-lg ${(alarmPlaying || timeLeft === 0) ? 'bg-red-500 hover:bg-red-600 animate-pulse' : ''}`}
            size="lg"
          >
            {alarmPlaying || timeLeft === 0 ? (
              <>
                <RotateCcw className="w-5 h-5 mr-2" />
                Stop Timer
              </>
            ) : (
              <>
                {isRunning ? <Pause className="w-5 h-5 mr-2" /> : <Play className="w-5 h-5 mr-2" />}
                {isRunning ? "Pause" : "Start"}
              </>
            )}
          </Button>
          <Button
            onClick={handleReset}
            variant="outline"
            size="lg"
            className="h-14"
          >
            <RotateCcw className="w-5 h-5" />
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}