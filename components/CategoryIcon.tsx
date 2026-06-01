import type { ComponentType } from "react";
import {
  Briefcase,
  Car,
  Coffee,
  DollarSign,
  Film,
  Gift,
  HeartPulse,
  Home,
  MoreHorizontal,
  PiggyBank,
  Pill,
  ShoppingBag,
  Tag,
  Utensils,
  Wallet,
  Zap,
} from "lucide-react-native";

type IconComp = ComponentType<{ size?: number; color?: string }>;

/** Icons saved on categories from DB / seed (`database/migrations`). */
const ICON_BY_STORAGE_KEY: Record<string, IconComp> = {
  Wallet,
  Briefcase,
  Utensils,
  Car,
  House: Home,
  ShoppingBag,
  Film,
  PiggyBank,
  Coffee,
  Zap,
  DollarSign,
  HeartPulse,
  Tag,
  Gift,
  Pill,
};

/** Fallback when passing display names instead of Lucide ids (legacy). */
const ICON_BY_CATEGORY_NAME: Record<string, IconComp> = {
  Salary: Wallet,
  Freelance: Briefcase,
  Food: Utensils,
  Transport: Car,
  Rent: Home,
  Groceries: ShoppingBag,
  Entertainment: Film,
  Savings: PiggyBank,
  Health: HeartPulse,
  Utilities: Zap,
  Gifts: Gift,
  Medicine: Pill,
  Income: DollarSign,
  Other: Tag,
};

function resolveIcon(iconName: string | undefined | null): IconComp {
  const raw = iconName?.trim();
  if (!raw) return MoreHorizontal;

  if (ICON_BY_STORAGE_KEY[raw]) return ICON_BY_STORAGE_KEY[raw];

  const titled =
    raw.charAt(0).toUpperCase() + raw.slice(1).toLowerCase();
  if (ICON_BY_STORAGE_KEY[titled]) return ICON_BY_STORAGE_KEY[titled];

  if (ICON_BY_CATEGORY_NAME[raw]) return ICON_BY_CATEGORY_NAME[raw];
  if (ICON_BY_CATEGORY_NAME[titled]) return ICON_BY_CATEGORY_NAME[titled];

  return Tag;
}

interface CategoryIconProps {
  iconName: string;
  color?: string;
  size?: number;
}

export function CategoryIcon({
  iconName,
  color = "#ffffff",
  size = 24,
}: CategoryIconProps) {
  const IconComponent = resolveIcon(iconName);
  return <IconComponent size={size} color={color} />;
}
