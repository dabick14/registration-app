import { redirect } from "next/navigation";
import { getSession } from "@/lib/session";
import RegisterForm from "@/components/RegisterForm";
import LogoutButton from "@/components/LogoutButton";

export const dynamic = "force-dynamic";

export default async function Home() {
  const session = await getSession();
  if (!session) redirect("/login");

  return (
    <main>
      <div className="bar">
        <h1>New registration</h1>
        <span>
          {session.role === "admin" && <><a href="/records">Records</a> · </>}
          <LogoutButton />
        </span>
      </div>
      <p className="sub">Signed in as {session.name}</p>
      <RegisterForm />
    </main>
  );
}
