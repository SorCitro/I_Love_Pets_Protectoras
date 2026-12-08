import { Suspense } from "react";
import { ShelterSignupForm } from "@/components/AuthForms";

export default function Page() {
  return (
    <Suspense>
      <ShelterSignupForm />
    </Suspense>
  );
}
