import { Image } from "expo-image";
import { User } from "lucide-react-native";
import { View } from "react-native";

type Props = {
  uri?: string | null;
  size: number;
  className?: string;
};

export function ProfileAvatar({ uri, size, className }: Props) {
  const iconSize = Math.round(size * 0.42);

  return (
    <View
      className={`overflow-hidden rounded-full bg-gray-300 dark:bg-dark-surface ${className ?? ""}`}
      style={{ width: size, height: size }}
    >
      {uri ? (
        <Image
          source={{ uri }}
          style={{ width: size, height: size }}
          contentFit="cover"
          transition={200}
          accessibilityIgnoresInvertColors
        />
      ) : (
        <View className="h-full w-full items-center justify-center bg-gray-400 dark:bg-gray-600">
          <User size={iconSize} color="#ffffff" strokeWidth={2} />
        </View>
      )}
    </View>
  );
}
