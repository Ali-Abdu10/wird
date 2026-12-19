import { Redirect, type Href } from "expo-router";

export default function EntryRoute() {
  return <Redirect href={"/(auth)/welcome" as Href} />;
}
