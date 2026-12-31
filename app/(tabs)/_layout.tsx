import { Redirect } from "expo-router";
import { useMemo } from "react";

import { BottomNavigation, type BottomNavItem } from "@/components/ui";
import { useAuth } from "@/lib/auth-provider";
import { useLocalization } from "@/lib/localization-provider";

export default function TabLayout() {
  const { status } = useAuth();
  const { language } = useLocalization();
  const isAr = language === "ar";

  const items = useMemo<BottomNavItem[]>(
    () => [
      {
        name: "index",
        title: isAr ? "وِرد" : "WIRD",
        activeIcon: "home",
        inactiveIcon: "home-outline",
      },
      {
        name: "friends",
        title: isAr ? "الأصدقاء" : "Friends",
        activeIcon: "people",
        inactiveIcon: "people-outline",
      },
      {
        name: "groups",
        title: isAr ? "المجموعات" : "Groups",
        activeIcon: "people-circle",
        inactiveIcon: "people-circle-outline",
      },
      {
        name: "activity",
        title: isAr ? "النشاط" : "Activity",
        activeIcon: "calendar",
        inactiveIcon: "calendar-outline",
      },
      {
        name: "profile",
        title: isAr ? "حسابي" : "Profile",
        activeIcon: "person",
        inactiveIcon: "person-outline",
      },
    ],
    [isAr],
  );

  if (status === "loading") return null;
  if (status !== "authenticated") return <Redirect href="/(auth)/welcome" />;

  return <BottomNavigation items={items} hiddenRoutes={["profile-edit"]} />;
}
