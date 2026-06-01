import { SavingsGoalDetailScreen } from "@/components/SavingsGoalDetailScreen";
import { Car } from "lucide-react-native";

export default function CarSavingsScreen() {
  return (
    <SavingsGoalDetailScreen
      title="Car"
      keywords={["car"]}
      icon={<Car size={44} color="#1A3B34" />}
    />
  );
}
