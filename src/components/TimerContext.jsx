import { createContext, useContext, useState, useEffect, useRef } from "react";

const TimerContext = createContext();

export function TimerProvider({ children }) {
  const [duration, setDuration] = useState(25);
  const [timeLeft, setTimeLeft] = useState(25 * 60);
  const [isRunning, setIsRunning] = useState(false);
  const [mode, setMode] = useState("focus");
  const [alarmPlaying, setAlarmPlaying] = useState(false);
  const alarmIntervalRef = useRef(null);
  const audioContextRef = useRef(null);
  const onSessionCompleteRef = useRef(null);

  useEffect(() => {
    let interval = null;
    if (isRunning && timeLeft > 0) {
      interval = setInterval(() => {
        setTimeLeft(time => time - 1);
      }, 1000);
    } else if (timeLeft === 0 && !alarmPlaying) {
      setIsRunning(false);
      if (mode === "focus" && onSessionCompleteRef.current) {
        onSessionCompleteRef.current(duration);
      }
      setAlarmPlaying(true);
      playAlarm();
    }
    return () => {
      clearInterval(interval);
    };
  }, [isRunning, timeLeft, mode, duration, alarmPlaying]);

  const playAlarm = () => {
    stopAlarm();
    
    audioContextRef.current = new (window.AudioContext || window.webkitAudioContext)();
    
    const beep = () => {
      if (!audioContextRef.current || audioContextRef.current.state === 'closed') return;
      
      const oscillator = audioContextRef.current.createOscillator();
      const gainNode = audioContextRef.current.createGain();
      
      oscillator.connect(gainNode);
      gainNode.connect(audioContextRef.current.destination);
      
      oscillator.frequency.value = 800;
      oscillator.type = 'sine';
      
      gainNode.gain.setValueAtTime(0.3, audioContextRef.current.currentTime);
      gainNode.gain.exponentialRampToValueAtTime(0.01, audioContextRef.current.currentTime + 0.3);
      
      oscillator.start(audioContextRef.current.currentTime);
      oscillator.stop(audioContextRef.current.currentTime + 0.3);
    };
    
    beep();
    alarmIntervalRef.current = setInterval(beep, 500);
  };

  const stopAlarm = () => {
    if (alarmIntervalRef.current) {
      clearInterval(alarmIntervalRef.current);
      alarmIntervalRef.current = null;
    }
    if (audioContextRef.current) {
      audioContextRef.current.close();
      audioContextRef.current = null;
    }
    setAlarmPlaying(false);
  };

  const handleReset = () => {
    stopAlarm();
    setIsRunning(false);
    setTimeLeft(mode === "focus" ? duration * 60 : 5 * 60);
  };

  const switchMode = () => {
    stopAlarm();
    setIsRunning(false);
    const newMode = mode === "focus" ? "break" : "focus";
    setMode(newMode);
    setTimeLeft(newMode === "focus" ? duration * 60 : 5 * 60);
  };

  const setTimerDuration = (mins) => {
    stopAlarm();
    setDuration(mins);
    setTimeLeft(mins * 60);
    setIsRunning(false);
  };

  const registerSessionCompleteCallback = (callback) => {
    onSessionCompleteRef.current = callback;
  };

  return (
    <TimerContext.Provider value={{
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
    }}>
      {children}
    </TimerContext.Provider>
  );
}

export function useTimer() {
  const context = useContext(TimerContext);
  if (!context) {
    throw new Error("useTimer must be used within TimerProvider");
  }
  return context;
}