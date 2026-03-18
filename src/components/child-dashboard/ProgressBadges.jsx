import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Award, Flame, Target, Trophy } from "lucide-react";
import { motion } from "framer-motion";

export default function ProgressBadges({ points = 0, streak = 0, weeklyPoints = 0, totalPoints = 0, patientId, userId }) {
  const badges = [
    { name: "Starter", points: 0, icon: "🌱", unlocked: totalPoints >= 0 },
    { name: "Rising Star", points: 100, icon: "⭐", unlocked: totalPoints >= 100 },
    { name: "Champion", points: 500, icon: "🏆", unlocked: totalPoints >= 500 },
    { name: "Legend", points: 1000, icon: "👑", unlocked: totalPoints >= 1000 },
  ];

  return (
    <Card className="shadow-lg border-2 border-purple-200 bg-gradient-to-br from-white to-purple-50">
      <CardHeader>
        <CardTitle className="text-2xl font-bold text-purple-700 flex items-center gap-2">
          <Award className="w-6 h-6" />
          My Achievements
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex items-center justify-around">
          <div className="text-center">
            <div className="w-16 h-16 rounded-full bg-orange-100 flex items-center justify-center mb-2">
              <Flame className="w-8 h-8 text-orange-500" />
            </div>
            <p className="font-bold text-2xl text-slate-800">{streak}</p>
            <p className="text-sm text-slate-500">Day Streak</p>
          </div>
          <div className="text-center">
            <div className="w-16 h-16 rounded-full bg-violet-100 flex items-center justify-center mb-2">
              <Target className="w-8 h-8 text-violet-500" />
            </div>
            <p className="font-bold text-2xl text-slate-800">{points}</p>
            <p className="text-sm text-slate-500">Today</p>
          </div>
        </div>
        
        {/* Weekly Total */}
        <div className="bg-gradient-to-br from-indigo-50 to-blue-50 p-4 rounded-xl border-2 border-indigo-200">
          <p className="text-sm text-indigo-700 font-semibold mb-1 text-center">This Week's Total</p>
          <p className="text-4xl font-bold text-indigo-800 text-center">🌟 {weeklyPoints}</p>
          <p className="text-xs text-indigo-600 text-center mt-1">Resets every Monday</p>
        </div>

        {/* Total Points */}
        <div className="w-full bg-gradient-to-br from-amber-50 to-yellow-50 p-4 rounded-xl border-2 border-amber-300">
          <p className="text-sm text-amber-700 font-semibold mb-1 text-center">Badges Earned</p>
          <p className="text-4xl font-bold text-amber-800 text-center flex items-center justify-center gap-2">
            <Trophy className="w-8 h-8" />
            {totalPoints}
          </p>
        </div>

        <div className="space-y-2">
          <p className="font-semibold text-slate-700">Achievement Badges</p>
          <div className="grid grid-cols-4 gap-3">
            {badges.map((badge, idx) => (
              <motion.div
                key={idx}
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                transition={{ delay: idx * 0.1 }}
                className={`flex flex-col items-center gap-1 p-3 rounded-xl border-2 ${
                  badge.unlocked
                    ? "bg-amber-50 border-amber-300"
                    : "bg-slate-50 border-slate-200 opacity-50"
                }`}
              >
                <span className="text-3xl">{badge.icon}</span>
                <p className="text-xs font-medium text-center">{badge.name}</p>
                {!badge.unlocked && (
                  <Badge variant="outline" className="text-xs">
                    {badge.points}pts
                  </Badge>
                )}
              </motion.div>
            ))}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}