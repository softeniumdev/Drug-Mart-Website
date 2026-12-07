import { redirect } from "next/navigation";
import { ROUTES } from "@/lib/constants";

export default function ProfileRedirectPage() {
  redirect(ROUTES.home);
}
