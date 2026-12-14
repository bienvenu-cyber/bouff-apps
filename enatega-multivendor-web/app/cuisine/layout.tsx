import '../(localized)/global.css';
import "../caisse/receipt.css";
export const metadata = {
  title:'Cuisine BOUFF — Commandes en direct',
  description:'Espace cuisine BOUFF : réception et préparation des commandes du restaurant.',
  robots:{index:false,follow:false},
  openGraph:{title:'Cuisine BOUFF',description:'Commandes et préparation BOUFF.',type:'website'},
  twitter:{card:'summary'},
};
export default function Layout({children}:{children:React.ReactNode}) {
  return <div className="dark min-h-screen bg-bouff-background font-bouff-body text-bouff-text">{children}</div>;
}