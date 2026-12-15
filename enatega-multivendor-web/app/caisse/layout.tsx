import '../(localized)/global.css';
import "../service/receipt.css";
export const metadata = {
  title:'Caisse BOUFF',
  description:"Caisse BOUFF : commandes, tickets et encaissement — réservée à l'équipe.",
  robots:{index:false,follow:false},
  openGraph:{title:'Caisse BOUFF',description:'Commandes et encaissement BOUFF.',type:'website'},
  twitter:{card:'summary'},
};
export default function Layout({children}:{children:React.ReactNode}) {
  return <div className="dark min-h-screen bg-bouff-background font-bouff-body text-bouff-text">{children}</div>;
}