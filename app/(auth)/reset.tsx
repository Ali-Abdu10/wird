import { router } from "expo-router";
import { useState } from "react";
import { Text, View } from "react-native";

import { AppScreen } from "@/components/ui/app-screen";
import { InputField, PrimaryButton, SecondaryButton } from "@/components/ui/wird-ui";
import { validatePassword } from "@/features/auth/validation";
import { useAuth } from "@/lib/auth-provider";
import { updatePassword } from "@/services/supabase/auth";

export default function ResetPasswordScreen() {
  const { session, status } = useAuth();
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [message, setMessage] = useState("");
  const [isError, setIsError] = useState(false);

  if (status !== "loading" && !session) {
    return (
      <AppScreen>
        <View className="flex-1 justify-center gap-6 pt-8">
          <View className="gap-2">
            <Text className="text-sm font-bold uppercase tracking-[2px] text-error">
              Recovery session missing
            </Text>
            <Text className="text-3xl font-bold text-foreground">Reset link expired.</Text>
            <Text className="text-base leading-6 text-muted">
              Open a valid password reset link from your email to choose a new password.
            </Text>
          </View>
          <PrimaryButton
            title="Request new reset link"
            onPress={() => router.replace("/(auth)/forgot" as never)}
          />
          <SecondaryButton
            title="Back to login"
            onPress={() => router.replace("/(auth)/login" as never)}
          />
        </View>
      </AppScreen>
    );
  }

  const submit = async () => {
    if (!validatePassword(password)) {
      setIsError(true);
      setMessage("Use at least 8 characters with a letter and a number.");
      return;
    }
    if (password !== confirmation) {
      setIsError(true);
      setMessage("Passwords do not match.");
      return;
    }
    const result = await updatePassword(password);
    if (result.error) {
      setIsError(true);
      setMessage(result.error);
      return;
    }
    setIsError(false);
    setMessage("Password updated. You can log in with your new password.");
    setTimeout(() => router.replace("/(auth)/login" as never), 700);
  };

  return (
    <AppScreen>
      <View className="gap-7 pt-8">
        <View className="gap-2">
          <Text className="text-sm font-bold uppercase tracking-[2px] text-primary">
            New password
          </Text>
          <Text className="text-4xl font-bold text-foreground">Choose a fresh start.</Text>
          <Text className="text-base leading-6 text-muted">
            Use a password you haven&apos;t used here before.
          </Text>
        </View>
        <InputField
          label="New password"
          value={password}
          onChangeText={setPassword}
          placeholder="At least 8 characters"
          secureTextEntry
        />
        <InputField
          label="Confirm password"
          value={confirmation}
          onChangeText={setConfirmation}
          placeholder="Repeat your password"
          secureTextEntry
        />
        {message ? (
          <Text
            className={`rounded-2xl p-3 text-sm leading-5 ${
              isError ? "bg-error/10 text-error" : "bg-primary/10 text-primary"
            }`}
          >
            {message}
          </Text>
        ) : null}
        <PrimaryButton title="Update password" onPress={submit} />
      </View>
    </AppScreen>
  );
}
