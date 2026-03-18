import { useState } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Trophy, Plus, Trash2, Gift, Star, Loader2 } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

const COMMON_REWARDS = [
  { name: "Extra Screen Time", points: 100, icon: "📱" },
  { name: "Choose Dinner", points: 150, icon: "🍕" },
  { name: "Stay Up Late", points: 200, icon: "🌙" },
  { name: "Special Treat", points: 250, icon: "🍦" },
  { name: "Movie Night", points: 300, icon: "🎬" },
  { name: "Friend Sleepover", points: 350, icon: "👫" },
  { name: "New Toy/Game", points: 500, icon: "🎮" },
  { name: "Day Trip", points: 750, icon: "🚗" }
];

export default function RewardsManager({ open, onClose, patients }) {
  const queryClient = useQueryClient();
  const [selectedPatientId, setSelectedPatientId] = useState("");
  const [customReward, setCustomReward] = useState({ name: "", points: "" });

  const { data: rewards = [] } = useQuery({
    queryKey: ['rewards', selectedPatientId],
    queryFn: () => selectedPatientId ? base44.entities.Reward.filter({ patient_id: selectedPatientId, is_active: true }) : [],
    enabled: !!selectedPatientId
  });

  const createRewardMutation = useMutation({
    mutationFn: (data) => base44.entities.Reward.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['rewards'] });
      setCustomReward({ name: "", points: "" });
    }
  });

  const deleteRewardMutation = useMutation({
    mutationFn: (id) => base44.entities.Reward.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['rewards'] });
    }
  });

  const handleAddCommonReward = (reward) => {
    if (!selectedPatientId) {
      alert('Please select a child first');
      return;
    }
    createRewardMutation.mutate({
      patient_id: selectedPatientId,
      name: reward.name,
      points_cost: reward.points,
      icon: reward.icon,
      is_custom: false,
      is_active: true
    });
  };

  const handleAddCustomReward = () => {
    if (!selectedPatientId) {
      alert('Please select a child first');
      return;
    }
    if (!customReward.name || !customReward.points) {
      alert('Please enter reward name and points');
      return;
    }
    createRewardMutation.mutate({
      patient_id: selectedPatientId,
      name: customReward.name,
      points_cost: parseInt(customReward.points),
      icon: "🎁",
      is_custom: true,
      is_active: true
    });
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-2xl">
            <Trophy className="w-6 h-6 text-amber-500" />
            Manage Rewards
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-6 mt-4">
          {/* Child Selection */}
          <div className="space-y-2">
            <Label>Select Child</Label>
            <Select value={selectedPatientId} onValueChange={setSelectedPatientId}>
              <SelectTrigger>
                <SelectValue placeholder="Choose a child" />
              </SelectTrigger>
              <SelectContent>
                {patients.map((p) => (
                  <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {selectedPatientId && (
            <>
              {/* Common Rewards */}
              <div className="space-y-3">
                <h3 className="font-semibold text-lg flex items-center gap-2">
                  <Gift className="w-5 h-5 text-violet-600" />
                  Common Rewards
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {COMMON_REWARDS.map((reward, idx) => {
                    const alreadyAdded = rewards.some(r => r.name === reward.name);
                    return (
                      <motion.div
                        key={idx}
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: idx * 0.05 }}
                        className={`flex items-center justify-between p-3 rounded-xl border-2 ${
                          alreadyAdded ? "bg-slate-100 border-slate-300" : "bg-white border-slate-200"
                        }`}
                      >
                        <div className="flex items-center gap-3">
                          <span className="text-2xl">{reward.icon}</span>
                          <div>
                            <p className="font-medium text-slate-800">{reward.name}</p>
                            <p className="text-sm text-slate-500">{reward.points} points</p>
                          </div>
                        </div>
                        <Button
                          size="sm"
                          onClick={() => handleAddCommonReward(reward)}
                          disabled={alreadyAdded || createRewardMutation.isPending}
                          className="bg-violet-600 hover:bg-violet-700"
                        >
                          {alreadyAdded ? "Added" : <><Plus className="w-4 h-4 mr-1" />Add</>}
                        </Button>
                      </motion.div>
                    );
                  })}
                </div>
              </div>

              {/* Custom Reward */}
              <div className="space-y-3 pt-4 border-t border-slate-200">
                <h3 className="font-semibold text-lg flex items-center gap-2">
                  <Star className="w-5 h-5 text-amber-500" />
                  Create Custom Reward
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  <div className="md:col-span-2 space-y-2">
                    <Label>Reward Name</Label>
                    <Input
                      placeholder="e.g., Trip to the park"
                      value={customReward.name}
                      onChange={(e) => setCustomReward({ ...customReward, name: e.target.value })}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Points Cost</Label>
                    <Input
                      type="number"
                      placeholder="100"
                      value={customReward.points}
                      onChange={(e) => setCustomReward({ ...customReward, points: e.target.value })}
                    />
                  </div>
                </div>
                <Button
                  onClick={handleAddCustomReward}
                  disabled={!customReward.name || !customReward.points || createRewardMutation.isPending}
                  className="w-full bg-amber-500 hover:bg-amber-600"
                >
                  {createRewardMutation.isPending ? (
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  ) : (
                    <Plus className="w-4 h-4 mr-2" />
                  )}
                  Add Custom Reward
                </Button>
              </div>

              {/* Active Rewards */}
              <div className="space-y-3 pt-4 border-t border-slate-200">
                <h3 className="font-semibold text-lg">Active Rewards ({rewards.length})</h3>
                {rewards.length === 0 ? (
                  <p className="text-center text-slate-500 py-6">No rewards added yet</p>
                ) : (
                  <div className="space-y-2">
                    <AnimatePresence>
                      {rewards.map((reward) => (
                        <motion.div
                          key={reward.id}
                          initial={{ opacity: 0, x: -20 }}
                          animate={{ opacity: 1, x: 0 }}
                          exit={{ opacity: 0, x: 20 }}
                          className="flex items-center justify-between p-3 bg-emerald-50 rounded-xl border border-emerald-200"
                        >
                          <div className="flex items-center gap-3">
                            <span className="text-2xl">{reward.icon || "🎁"}</span>
                            <div>
                              <p className="font-medium text-slate-800">{reward.name}</p>
                              <p className="text-sm text-slate-500">
                                {reward.points_cost} points
                                {reward.is_custom && (
                                  <Badge variant="outline" className="ml-2 text-xs">Custom</Badge>
                                )}
                              </p>
                            </div>
                          </div>
                          <Button
                            size="icon"
                            variant="ghost"
                            className="text-rose-500 hover:text-rose-700 hover:bg-rose-50"
                            onClick={() => deleteRewardMutation.mutate(reward.id)}
                          >
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        </motion.div>
                      ))}
                    </AnimatePresence>
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}