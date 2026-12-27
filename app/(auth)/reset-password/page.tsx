import { AuthForm } from "@/components/auth/AuthForm";

export const metadata = {
  title: "Set a new password",
  robots: { index: false, follow: false },
};

export default function ResetPasswordPage() {
  return <AuthForm mode="reset" />;
}
