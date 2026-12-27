import { AuthForm } from "@/components/auth/AuthForm";

export const metadata = {
  title: "Create an account",
  robots: { index: false, follow: false },
};

export default function SignupPage() {
  return <AuthForm mode="signup" />;
}
