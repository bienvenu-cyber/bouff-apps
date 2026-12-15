import "../(localized)/global.css";
import "./receipt.css";

export const metadata = {
  title: "Service BOUFF",
  description: "Prise de commande BOUFF — réservée à l'équipe.",
  robots: { index: false, follow: false },
};

export default function ServiceLayout({ children }: { children: React.ReactNode }) {
  return <div className="dark min-h-screen bg-bouff-background text-bouff-text font-bouff-body">{children}</div>;
}
