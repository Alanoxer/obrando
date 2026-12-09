import { SignIn } from "@clerk/nextjs";

export const metadata = { title: "Ingresar" };

export default function Page() {
  return (
    <div className="grid place-items-center px-4 py-12">
      <SignIn />
    </div>
  );
}
