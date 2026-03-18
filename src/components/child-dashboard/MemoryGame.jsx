import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Gamepad2, RotateCcw } from "lucide-react";
import { motion } from "framer-motion";
import { useMutation, useQueryClient, useQuery } from "@tanstack/react-query";
import { base44 } from "@/api/base44Client";
import { toast } from "sonner";
import confetti from "canvas-confetti";

const EMOJIS = ["🎮", "🎨", "🎭", "🎪", "🎯", "🎲", "🎸", "🎹"];

const shuffleArray = (array) => {
  const shuffled = [...array];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled;
};

export default function MemoryGame({ patientId, onPointsEarned }) {
  const queryClient = useQueryClient();
  const [cards, setCards] = useState([]);
  const [flipped, setFlipped] = useState([]);
  const [matched, setMatched] = useState([]);
  const [moves, setMoves] = useState(0);
  const [gameStarted, setGameStarted] = useState(false);
  const today = new Date().toISOString().split('T')[0];

  // Check if game was already played today
  const { data: todayScores = [] } = useQuery({
    queryKey: ['gameScores', patientId, today],
    queryFn: () => base44.entities.GameScore.filter({ 
      patient_id: patientId, 
      game_type: 'memory_match',
      date: today
    }),
    enabled: !!patientId
  });

  const alreadyPlayed = todayScores.length > 0;

  const saveScoreMutation = useMutation({
    mutationFn: async ({ score, points }) => {
      await base44.entities.GameScore.create({
        patient_id: patientId,
        game_type: 'memory_match',
        score,
        points_earned: points,
        date: today,
        completed: true
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['gameScores'] });
    }
  });

  const initializeGame = () => {
    const gameCards = shuffleArray([...EMOJIS, ...EMOJIS]).map((emoji, index) => ({
      id: index,
      emoji,
      isFlipped: false,
      isMatched: false
    }));
    setCards(gameCards);
    setFlipped([]);
    setMatched([]);
    setMoves(0);
    setGameStarted(true);
  };

  useEffect(() => {
    if (flipped.length === 2) {
      const [first, second] = flipped;
      if (cards[first].emoji === cards[second].emoji) {
        setMatched([...matched, first, second]);
        setFlipped([]);
      } else {
        setTimeout(() => setFlipped([]), 1000);
      }
      setMoves(m => m + 1);
    }
  }, [flipped]);

  useEffect(() => {
    if (matched.length === cards.length && cards.length > 0) {
      const pointsEarned = Math.max(50 - moves * 2, 10);
      confetti({
        particleCount: 100,
        spread: 70,
        origin: { y: 0.6 }
      });
      toast.success(`🎉 You won! Earned ${pointsEarned} points!`);
      saveScoreMutation.mutate({ score: moves, points: pointsEarned });
      if (onPointsEarned) onPointsEarned(pointsEarned);
    }
  }, [matched, cards.length]);

  const handleCardClick = (index) => {
    if (flipped.length === 2 || flipped.includes(index) || matched.includes(index)) return;
    setFlipped([...flipped, index]);
  };

  if (alreadyPlayed && !gameStarted) {
    return (
      <Card className="bg-gradient-to-br from-blue-50 to-cyan-50 border-blue-200">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Gamepad2 className="w-5 h-5 text-blue-600" />
            Daily Brain Break
          </CardTitle>
        </CardHeader>
        <CardContent className="text-center space-y-4">
          <p className="text-sm text-slate-600">
            🎉 You've already played today! Come back tomorrow for more points.
          </p>
          <p className="text-xs text-slate-500">
            Best score today: {todayScores[0]?.score} moves
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="bg-gradient-to-br from-blue-50 to-cyan-50 border-blue-200">
      <CardHeader>
        <CardTitle className="flex items-center justify-between">
          <span className="flex items-center gap-2">
            <Gamepad2 className="w-5 h-5 text-blue-600" />
            Daily Brain Break
          </span>
          {gameStarted && (
            <Button size="sm" variant="outline" onClick={initializeGame}>
              <RotateCcw className="w-4 h-4 mr-1" />
              Restart
            </Button>
          )}
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {!gameStarted ? (
          <div className="text-center space-y-4">
            <p className="text-sm text-slate-600">
              Match all the pairs to earn bonus points! 🎯
            </p>
            <Button onClick={initializeGame} className="bg-blue-600 hover:bg-blue-700">
              Start Game
            </Button>
          </div>
        ) : (
          <>
            <div className="text-center text-sm text-slate-600">
              Moves: <span className="font-bold text-blue-600">{moves}</span>
            </div>
            <div className="grid grid-cols-4 gap-2">
              {cards.map((card, index) => (
                <motion.button
                  key={card.id}
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  onClick={() => handleCardClick(index)}
                  className={`aspect-square rounded-lg text-3xl flex items-center justify-center transition-all ${
                    flipped.includes(index) || matched.includes(index)
                      ? 'bg-white border-2 border-blue-500'
                      : 'bg-blue-200 hover:bg-blue-300'
                  }`}
                >
                  {flipped.includes(index) || matched.includes(index) ? card.emoji : '?'}
                </motion.button>
              ))}
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
}