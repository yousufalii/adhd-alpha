import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Trophy, Star, Gift, Loader2 } from "lucide-react";
import { motion } from "framer-motion";
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { format } from "date-fns";

export default function RewardSystem({ points = 0, patientId, onRewardClaimed, patient }) {
  const queryClient = useQueryClient();
  const { data: rewards = [], isLoading } = useQuery({
    queryKey: ['rewards', patientId],
    queryFn: () => patientId ? base44.entities.Reward.filter({ patient_id: patientId, is_active: true }) : [],
    enabled: !!patientId,
    staleTime: 60000,
    refetchInterval: false
  });

  const claimRewardMutation = useMutation({
    mutationFn: async ({ reward }) => {
      const rewardCost = reward.points_cost;
      const today = format(new Date(), 'yyyy-MM-dd');
      
      if (!patient) {
        throw new Error('Patient not found');
      }
      
      // Subtract reward cost from all point totals
      const currentDailyPoints = patient.dailyPoints || 0;
      const currentWeeklyPoints = patient.weeklyPoints || 0;
      const currentTotalPoints = patient.totalPoints || 0;
      
      const newDailyPoints = Math.max(0, currentDailyPoints - rewardCost);
      const newWeeklyPoints = Math.max(0, currentWeeklyPoints - rewardCost);
      const newTotalPoints = Math.max(0, currentTotalPoints - rewardCost);
      
      console.log('Claiming reward:', {
        reward: reward.name,
        cost: rewardCost,
        current: currentDailyPoints,
        new: newDailyPoints
      });
      
      const updatedPatient = await base44.entities.Patient.update(patientId, {
        dailyPoints: newDailyPoints,
        weeklyPoints: newWeeklyPoints,
        totalPoints: newTotalPoints,
        lastPointsDate: today
      });
      
      console.log('Updated patient:', updatedPatient);
      
      // Create in-app notification for parent
      if (patient.parent_email) {
        try {
          await base44.entities.Notification.create({
            parent_email: patient.parent_email,
            patient_id: patientId,
            patient_name: patient.name,
            type: 'reward_claimed',
            title: `${patient.name} claimed a reward! 🎉`,
            message: `${patient.name} claimed "${reward.name}" for ${rewardCost} points. They now have ${newDailyPoints} points remaining.`,
            reward_name: reward.name,
            points_spent: rewardCost,
            is_read: false
          });
        } catch (error) {
          console.error('Failed to create parent notification:', error);
        }
      }
      
      return { newDailyPoints, newWeeklyPoints, newTotalPoints };
    },
    onSuccess: (data) => {
      console.log('Reward claimed successfully, new points:', data);
      if (onRewardClaimed) {
        onRewardClaimed(data);
      }
    }
  });

  const handleClaimReward = (reward) => {
    claimRewardMutation.mutate({ reward });
  };

  return (
    <Card className="shadow-lg border-2 border-amber-200 bg-gradient-to-br from-white to-amber-50">
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle className="text-2xl font-bold text-amber-700 flex items-center gap-2">
            <Trophy className="w-6 h-6" />
            My Rewards
          </CardTitle>
          <div className="flex items-center gap-2 px-4 py-2 bg-amber-500 text-white rounded-xl">
            <Star className="w-5 h-5" />
            <span className="text-xl font-bold">{points}</span>
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-3">
        {isLoading ? (
          <div className="flex justify-center py-8">
            <Loader2 className="w-6 h-6 animate-spin text-amber-500" />
          </div>
        ) : rewards.length === 0 ? (
          <div className="text-center py-8 text-slate-500">
            <Gift className="w-12 h-12 mx-auto mb-2 text-slate-300" />
            <p>No rewards available yet</p>
            <p className="text-xs mt-1">Ask your parent to add rewards!</p>
          </div>
        ) : (
          rewards.map((reward, idx) => {
          const canAfford = points >= reward.points_cost;
          return (
            <motion.div
              key={idx}
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: idx * 0.1 }}
              className={`flex items-center justify-between p-4 rounded-xl border-2 ${
                canAfford
                  ? "bg-emerald-50 border-emerald-300"
                  : "bg-white border-slate-200"
              }`}
            >
              <div className="flex items-center gap-3">
                <span className="text-3xl">{reward.icon || "🎁"}</span>
                <div>
                  <p className="font-semibold text-slate-800">{reward.name}</p>
                  <p className="text-sm text-slate-500">{reward.points_cost} points</p>
                </div>
              </div>
              <Button
                disabled={!canAfford || claimRewardMutation.isPending}
                onClick={() => handleClaimReward(reward)}
                className="bg-amber-500 hover:bg-amber-600"
              >
                {claimRewardMutation.isPending ? (
                  <Loader2 className="w-4 h-4 mr-1 animate-spin" />
                ) : (
                  <Gift className="w-4 h-4 mr-1" />
                )}
                Claim
              </Button>
            </motion.div>
          );
        })
        )}
      </CardContent>
    </Card>
  );
}