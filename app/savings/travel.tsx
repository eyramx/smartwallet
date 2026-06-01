import { SavingsGoalDetailScreen } from "@/components/SavingsGoalDetailScreen";
import { Plane } from "lucide-react-native";

export default function TravelSavingsScreen() {
  return (
    <SavingsGoalDetailScreen
      title="Travel"
      keywords={["travel"]}
      icon={<Plane size={44} color="#1A3B34" />}
    />
  );
}
