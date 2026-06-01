import { SavingsGoalDetailScreen } from "@/components/SavingsGoalDetailScreen";
import { Heart } from "lucide-react-native";

export default function WeddingSavingsScreen() {
  return (
    <SavingsGoalDetailScreen
      title="Wedding"
      keywords={["wedding"]}
      icon={<Heart size={44} color="#1A3B34" />}
    />
  );
}
