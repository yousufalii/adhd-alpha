import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Sparkles, Lock } from "lucide-react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { base44 } from "@/api/base44Client";
import { motion } from "framer-motion";
import { toast } from "sonner";

const AVAILABLE_ITEMS = {
  hat: [
    { name: "Party Hat", emoji: "🎉", points: 3 },
    { name: "Crown", emoji: "👑", points: 7 },
    { name: "Baseball Cap", emoji: "🧢", points: 5 },
    { name: "Wizard Hat", emoji: "🧙", points: 10 }
  ],
  accessory: [
    { name: "Sunglasses", emoji: "😎", points: 4 },
    { name: "Star Badge", emoji: "⭐", points: 6 },
    { name: "Rainbow", emoji: "🌈", points: 8 }
  ],
  pet: [
    { name: "Puppy", emoji: "🐶", points: 9 },
    { name: "Kitten", emoji: "🐱", points: 9 },
    { name: "Dragon", emoji: "🐉", points: 10 }
  ]
};

export default function AvatarCustomizer({ patientId, totalPoints }) {
  const queryClient = useQueryClient();
  const [selectedTab, setSelectedTab] = useState("hat");

  const { data: ownedItems = [] } = useQuery({
    queryKey: ['avatarItems', patientId],
    queryFn: () => base44.entities.AvatarItem.filter({ patient_id: patientId }),
    enabled: !!patientId
  });

  const unlockItemMutation = useMutation({
    mutationFn: async ({ itemType, itemName, points }) => {
      await base44.entities.AvatarItem.create({
        patient_id: patientId,
        item_type: itemType,
        item_name: itemName,
        unlock_points: points,
        is_equipped: true
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['avatarItems'] });
      toast.success("Item unlocked! 🎉");
    }
  });

  const equipItemMutation = useMutation({
    mutationFn: async (itemId) => {
      // Unequip all items of same type first
      const sameTypeItems = ownedItems.filter(i => i.item_type === ownedItems.find(x => x.id === itemId)?.item_type);
      await Promise.all(sameTypeItems.map(i => base44.entities.AvatarItem.update(i.id, { is_equipped: false })));
      // Equip selected item
      await base44.entities.AvatarItem.update(itemId, { is_equipped: true });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['avatarItems'] });
    }
  });

  const equippedItems = ownedItems.filter(i => i.is_equipped);

  return (
    <Card className="bg-gradient-to-br from-purple-50 to-pink-50 border-purple-200">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Sparkles className="w-5 h-5 text-purple-600" />
          My Avatar
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Avatar Display */}
        <div className="bg-white rounded-xl p-6 text-center">
          <div className="text-6xl mb-2">
            {equippedItems.map(item => {
              const itemData = AVAILABLE_ITEMS[item.item_type]?.find(i => i.name === item.item_name);
              return itemData?.emoji || '';
            }).join(' ') || '😊'}
          </div>
          <p className="text-sm text-slate-600">Your Avatar</p>
        </div>

        {/* Item Tabs */}
        <div className="flex gap-2">
          {Object.keys(AVAILABLE_ITEMS).map(type => (
            <Button
              key={type}
              variant={selectedTab === type ? "default" : "outline"}
              size="sm"
              onClick={() => setSelectedTab(type)}
              className="capitalize"
            >
              {type}
            </Button>
          ))}
        </div>

        {/* Available Items */}
        <div className="grid grid-cols-2 gap-2">
          {AVAILABLE_ITEMS[selectedTab]?.map((item) => {
            const isOwned = ownedItems.some(i => i.item_name === item.name);
            const canAfford = totalPoints >= item.points;
            const isEquipped = equippedItems.some(i => i.item_name === item.name);

            return (
              <motion.div
                key={item.name}
                whileHover={{ scale: 1.05 }}
                className={`bg-white rounded-lg p-3 text-center border-2 ${
                  isEquipped ? 'border-purple-500' : 'border-slate-200'
                }`}
              >
                <div className="text-3xl mb-1">{item.emoji}</div>
                <p className="text-xs font-medium text-slate-700">{item.name}</p>
                {isOwned ? (
                  <Button
                    size="sm"
                    variant={isEquipped ? "secondary" : "outline"}
                    onClick={() => {
                      const ownedItem = ownedItems.find(i => i.item_name === item.name);
                      if (ownedItem && !isEquipped) equipItemMutation.mutate(ownedItem.id);
                    }}
                    className="w-full mt-2 text-xs"
                  >
                    {isEquipped ? "Equipped" : "Equip"}
                  </Button>
                ) : (
                  <Button
                    size="sm"
                    disabled={!canAfford}
                    onClick={() => unlockItemMutation.mutate({ 
                      itemType: selectedTab, 
                      itemName: item.name, 
                      points: item.points 
                    })}
                    className="w-full mt-2 text-xs"
                  >
                    {canAfford ? (
                      `Unlock ${item.points}pts`
                    ) : (
                      <span className="flex items-center gap-1 justify-center">
                        <Lock className="w-3 h-3" /> {item.points}pts
                      </span>
                    )}
                  </Button>
                )}
              </motion.div>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
}