import { Redirect } from "expo-router";

/** Legacy stack route — Profile tab is the single profile UX. */
export default function ProfileStackRedirect() {
  return <Redirect href="/(tabs)/profile" />;
}
