import { redirect } from "next/navigation";

// Ancien nom de l'écran du caissier : /cuisine est devenu /caisse.
export default function CuisineRedirect() {
  redirect("/caisse");
}
