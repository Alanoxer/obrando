import { SignUp } from "@clerk/nextjs";

export const metadata = { title: "Crear cuenta" };

export default function Page() {
  return (
    <div className="grid place-items-center px-4 py-12">
      <SignUp />
    </div>
  );
}
