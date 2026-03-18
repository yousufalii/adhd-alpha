import { useState, useEffect, useRef } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Cloud, Wind, Timer, Pause, Play, RotateCcw } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

export default function CalmingTools({ onActivityComplete }) {
  const [activeTool, setActiveTool] = useState(null);
  const [breathPhase, setBreathPhase] = useState("in");
  const [bodyScanStep, setBodyScanStep] = useState(0);
  const [resetTimeLeft, setResetTimeLeft] = useState(300);
  const [resetPaused, setResetPaused] = useState(false);
  const [alarmPlaying, setAlarmPlaying] = useState(false);
  const [breathingStarted, setBreathingStarted] = useState(false);
  const utteranceRef = useRef(null);
  const alarmIntervalRef = useRef(null);
  const countdownIntervalRef = useRef(null);

  const bodyScanSteps = [
    "Close your eyes and take a deep breath",
    "Notice your toes... wiggle them gently",
    "Feel your legs... let them relax",
    "Notice your arms... let them rest by your sides",
    "Relax your neck and shoulders",
    "Notice your head... let go of any tension",
    "Take one more deep breath... you did great"
  ];

  const speak = (text, onEnd) => {
    if ('speechSynthesis' in window) {
      // Cancel any ongoing speech
      window.speechSynthesis.cancel();
      
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.rate = 0.6; // Much slower, more calming
      utterance.pitch = 0.85; // Lower, more soothing pitch
      utterance.volume = 0.9; // Slightly softer
      
      // Try to find the most natural, calming voice
      const voices = window.speechSynthesis.getVoices();
      const calmingVoice = voices.find(v => 
        (v.name.includes('Samantha') || 
         v.name.includes('Karen') ||
         v.name.includes('Victoria') ||
         v.name.includes('Allison') ||
         v.name.includes('Google UK English Female') ||
         v.name.includes('Microsoft Zira')) &&
        v.lang.startsWith('en')
      ) || voices.find(v => v.lang.startsWith('en') && v.name.includes('Female')) || voices[0];
      
      if (calmingVoice) utterance.voice = calmingVoice;
      
      if (onEnd) utterance.onend = onEnd;
      
      utteranceRef.current = utterance;
      window.speechSynthesis.speak(utterance);
    }
  };

  const playAlarm = () => {
    const audioContext = new (window.AudioContext || window.webkitAudioContext)();
    
    const beep = () => {
      const oscillator = audioContext.createOscillator();
      const gainNode = audioContext.createGain();
      
      oscillator.connect(gainNode);
      gainNode.connect(audioContext.destination);
      
      oscillator.frequency.value = 800;
      oscillator.type = 'sine';
      
      gainNode.gain.setValueAtTime(0.3, audioContext.currentTime);
      gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.3);
      
      oscillator.start(audioContext.currentTime);
      oscillator.stop(audioContext.currentTime + 0.3);
    };
    
    beep();
    alarmIntervalRef.current = setInterval(beep, 500);
  };

  const stopAlarm = () => {
    if (alarmIntervalRef.current) {
      clearInterval(alarmIntervalRef.current);
      alarmIntervalRef.current = null;
    }
    setAlarmPlaying(false);
  };

  // Breathing cycle - much slower for relaxation
  useEffect(() => {
    if (activeTool === "breathing") {
      setBreathingStarted(true);
      // Wait for voices to load
      const loadVoices = () => {
        if (window.speechSynthesis.getVoices().length > 0) {
          speak("Let's breathe together");
          
          setTimeout(() => {
            speak("Breathe in slowly");
            setBreathPhase("in");
          }, 2000);
        }
      };
      
      if (window.speechSynthesis.getVoices().length === 0) {
        window.speechSynthesis.addEventListener('voiceschanged', loadVoices);
      } else {
        loadVoices();
      }
      
      const breathingInterval = setInterval(() => {
        setBreathPhase(prev => {
          const newPhase = prev === "in" ? "out" : "in";
          if (newPhase === "in") {
            speak("Breathe in slowly");
          } else {
            speak("And breathe out");
          }
          return newPhase;
        });
      }, 6000); // 6 seconds per phase (12 second full cycle)

      return () => {
        clearInterval(breathingInterval);
        window.speechSynthesis.cancel();
      };
    }
  }, [activeTool]);

  // Body scan progression
  useEffect(() => {
    if (activeTool === "body-scan") {
      setBodyScanStep(0);
      let scanInterval;
      
      const loadVoices = () => {
        if (window.speechSynthesis.getVoices().length > 0) {
          speak(bodyScanSteps[0]);
          
          let currentStep = 0;
          scanInterval = setInterval(() => {
            currentStep++;
            if (currentStep < bodyScanSteps.length) {
              setBodyScanStep(currentStep);
              speak(bodyScanSteps[currentStep]);
            } else {
              clearInterval(scanInterval);
              // Award points when body scan completes
              if (onActivityComplete) {
                onActivityComplete(5);
              }
            }
          }, 6000); // 6 seconds per body part
        }
      };
      
      if (window.speechSynthesis.getVoices().length === 0) {
        window.speechSynthesis.addEventListener('voiceschanged', loadVoices);
      } else {
        loadVoices();
      }

      return () => {
        if (scanInterval) {
          clearInterval(scanInterval);
        }
        window.speechSynthesis.cancel();
      };
    }
  }, [activeTool, onActivityComplete]);

  // Reset timer countdown
  useEffect(() => {
    if (activeTool === "reset") {
      setResetTimeLeft(300);
      setResetPaused(false);
      setAlarmPlaying(false);
      stopAlarm();
    }
  }, [activeTool]);

  useEffect(() => {
    if (activeTool === "reset" && !resetPaused && !alarmPlaying) {
      countdownIntervalRef.current = setInterval(() => {
        setResetTimeLeft(prev => {
          if (prev <= 1) {
            clearInterval(countdownIntervalRef.current);
            setAlarmPlaying(true);
            playAlarm();
            // Award points when reset timer completes
            if (onActivityComplete) {
              onActivityComplete(5);
            }
            return 0;
          }
          return prev - 1;
        });
      }, 1000);

      return () => {
        if (countdownIntervalRef.current) {
          clearInterval(countdownIntervalRef.current);
        }
      };
    }
  }, [activeTool, resetPaused, alarmPlaying, onActivityComplete]);

  const handleResetTimer = () => {
    setResetTimeLeft(300);
    setResetPaused(false);
    setAlarmPlaying(false);
    stopAlarm();
  };

  return (
    <Card className="shadow-lg border-2 border-cyan-200 bg-gradient-to-br from-white to-cyan-50">
      <CardHeader>
        <CardTitle className="text-2xl font-bold text-cyan-700 flex items-center gap-2">
          <Cloud className="w-6 h-6" />
          Calm Down Corner
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        <div className="grid grid-cols-3 gap-3">
          <Button
            onClick={() => setActiveTool("breathing")}
            className="h-24 flex-col bg-blue-500 hover:bg-blue-600"
          >
            <Wind className="w-8 h-8 mb-2" />
            Breathe
          </Button>
          <Button
            onClick={() => setActiveTool("body-scan")}
            className="h-24 flex-col bg-purple-500 hover:bg-purple-600"
          >
            <motion.div
              animate={{ scale: [1, 1.2, 1] }}
              transition={{ repeat: Infinity, duration: 2 }}
            >
              🧘
            </motion.div>
            Body Scan
          </Button>
          <Button
            onClick={() => setActiveTool("reset")}
            className="h-24 flex-col bg-emerald-500 hover:bg-emerald-600"
          >
            <Timer className="w-8 h-8 mb-2" />
            Reset
          </Button>
        </div>

        <AnimatePresence>
          {activeTool === "breathing" && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              className="bg-blue-50 rounded-xl p-6 border-2 border-blue-300"
            >
              <div className="flex flex-col items-center gap-4">
                <motion.div
                  animate={{ scale: breathPhase === "in" ? [1, 1.8] : [1.8, 1] }}
                  transition={{ duration: 6, ease: "easeInOut" }}
                  className="w-40 h-40 rounded-full bg-gradient-to-br from-blue-400 to-blue-600 flex items-center justify-center text-white text-4xl shadow-2xl"
                >
                  🫁
                </motion.div>
                <div className="text-center">
                  <p className="font-bold text-2xl text-blue-800 mb-2 capitalize">
                    {breathPhase === "in" ? "Breathe In" : "Breathe Out"}
                  </p>
                  <p className="text-sm text-blue-600">Listen to the voice and follow along</p>
                </div>
                <Button variant="outline" onClick={() => {
                  setBreathingStarted(false);
                  setActiveTool(null);
                  if (onActivityComplete) {
                    onActivityComplete(5);
                  }
                }}>
                  Close
                </Button>
              </div>
            </motion.div>
          )}

          {activeTool === "body-scan" && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              className="bg-purple-50 rounded-xl p-6 border-2 border-purple-300"
            >
              <div className="flex flex-col items-center gap-4">
                <motion.div
                  key={bodyScanStep}
                  initial={{ scale: 0.8, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  className="text-6xl mb-2"
                >
                  🧘
                </motion.div>
                <p className="text-center text-purple-800 font-bold text-xl min-h-[60px] flex items-center">
                  {bodyScanSteps[bodyScanStep]}
                </p>
                <div className="flex gap-2 mt-2">
                  {bodyScanSteps.map((_, idx) => (
                    <div 
                      key={idx}
                      className={`w-2 h-2 rounded-full ${idx <= bodyScanStep ? 'bg-purple-600' : 'bg-purple-200'}`}
                    />
                  ))}
                </div>
                <p className="text-sm text-purple-600 text-center">
                  Listen to the voice and relax each body part
                </p>
                <Button variant="outline" onClick={() => setActiveTool(null)}>
                  Stop
                </Button>
              </div>
            </motion.div>
          )}

          {activeTool === "reset" && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              className="bg-emerald-50 rounded-xl p-6 border-2 border-emerald-300"
            >
              <div className="flex flex-col items-center gap-4">
                <div className="flex items-center gap-4">
                  <motion.div
                    animate={{ 
                      rotate: 360,
                      scale: alarmPlaying ? [1, 1.2, 1] : 1
                    }}
                    transition={{ 
                      rotate: { repeat: Infinity, duration: 2, ease: "linear" },
                      scale: alarmPlaying ? { repeat: Infinity, duration: 0.5 } : {}
                    }}
                    className="text-6xl"
                  >
                    ⏱️
                  </motion.div>
                  <div className={`text-5xl font-bold ${alarmPlaying ? 'text-red-600 animate-pulse' : 'text-emerald-700'}`}>
                    {Math.floor(resetTimeLeft / 60)}:{String(resetTimeLeft % 60).padStart(2, '0')}
                  </div>
                </div>
                <p className={`text-center font-semibold ${alarmPlaying ? 'text-red-700 text-xl' : 'text-emerald-800'}`}>
                  {alarmPlaying ? "Time's up! Click Stop to turn off the alarm 🔔" : resetPaused ? "Paused ⏸️" : "Take a break and relax 🌟"}
                </p>
                <div className="flex gap-3">
                  {!alarmPlaying && (
                    <>
                      <Button 
                        variant="outline"
                        onClick={() => setResetPaused(!resetPaused)}
                        className="flex items-center gap-2"
                      >
                        {resetPaused ? (
                          <>
                            <Play className="w-4 h-4" />
                            Resume
                          </>
                        ) : (
                          <>
                            <Pause className="w-4 h-4" />
                            Pause
                          </>
                        )}
                      </Button>
                      <Button 
                        variant="outline"
                        onClick={handleResetTimer}
                        className="flex items-center gap-2"
                      >
                        <RotateCcw className="w-4 h-4" />
                        Reset
                      </Button>
                    </>
                  )}
                  <Button 
                    variant={alarmPlaying ? "destructive" : "outline"} 
                    onClick={() => {
                      stopAlarm();
                      setActiveTool(null);
                    }}
                    className={alarmPlaying ? "animate-pulse" : ""}
                  >
                    {alarmPlaying ? "Stop Alarm" : "Close"}
                  </Button>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </CardContent>
    </Card>
  );
}