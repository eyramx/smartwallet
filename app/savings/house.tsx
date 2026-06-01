import { SavingsGoalDetailScreen } from "@/components/SavingsGoalDetailScreen";
import { Home } from "lucide-react-native";

export default function HouseSavingsScreen() {
  return (
    <SavingsGoalDetailScreen
      title="House"
      keywords={["house", "home"]}
      icon={<Home size={44} color="#1A3B34" />}
    />
  );
}
