import React from "react";

const UPDATED = "9 décembre 2026";
const sections: { title: string; body: React.ReactNode }[] = [
  { title: "Qui sommes-nous", body: <p>BOUFF est un restaurant fast-food situé route de Tranza, face ancien SBEE, à Parakou (Bénin), exploité par SILKORP SARL. Cette politique s’applique à l’appli BOUFF (Android), au site bouff-apps.vercel.app et à l’appli BOUFF Cuisine utilisée par notre équipe.</p> },
  { title: "Données que nous collectons", body: <ul className="list-disc pl-6 space-y-1">
    <li><b>Compte :</b> nom, e-mail, numéro de téléphone et identifiant de compte. Notre service d’authentification gère la connexion par mot de passe ou via Google lorsqu’elle est disponible.</li>
    <li><b>Commandes :</b> plats choisis, montants, mode de paiement, historique, notes pour la cuisine ou le livreur, avis et messages liés à la commande.</li>
    <li><b>Livraison :</b> adresses saisies ou enregistrées, et coordonnées associées. L’accès à la position de l’appareil dépend de votre autorisation et peut être approximatif ou précis.</li>
    <li><b>Fidélité :</b> points, portefeuille, pays « Escale » découverts, date d’anniversaire si vous la donnez.</li>
    <li><b>Appareil :</b> identifiant d’installation et jeton de notification pour vous prévenir de l’état de votre commande et, selon vos préférences, vous envoyer des offres.</li>
  </ul> },
  { title: "Pourquoi nous les utilisons", body: <ul className="list-disc pl-6 space-y-1">
    <li>Préparer, livrer et suivre vos commandes, et vous contacter à l’arrivée du livreur.</li>
    <li>Gérer votre compte, vos points et vos récompenses.</li>
    <li>Vous envoyer des offres, seulement si vous les acceptez ; jamais pendant une commande en cours.</li>
    <li>Prévenir la fraude et améliorer notre service.</li>
  </ul> },
  { title: "Paiement", body: <p>Les paiements Mobile Money (MTN, Moov, Celtiis) et par carte sont traités par FeexPay. Nous ne voyons ni ne conservons jamais votre code secret ni les numéros complets de carte.</p> },
  { title: "Partage", body: <p>Nous ne vendons aucune donnée. FeexPay traite les paiements en ligne. Les livreurs chargés de votre commande, y compris nos partenaires de livraison, reçoivent votre nom, votre téléphone et l’adresse de livraison. Nos prestataires techniques traitent les données nécessaires à l’hébergement, à l’authentification et aux notifications. Les services cartographiques reçoivent les données décrites ci-dessous. Nous pouvons aussi communiquer des données aux autorités si la loi l’exige.</p> },
  { title: "Cartes et géolocalisation", body: <div className="space-y-3">
    <ul className="list-disc pl-6 space-y-1">
      <li><a className="text-orange-500 underline" href="https://osmfoundation.org/wiki/Privacy_Policy">Nominatim (Fondation OpenStreetMap)</a> reçoit le texte que vous saisissez lors d’une recherche d’adresse et les coordonnées de la position utilisée pour trouver une adresse.</li>
      <li><a className="text-orange-500 underline" href="https://routing.openstreetmap.de/about.html#privacy">OSRM (FOSSGIS)</a> reçoit les coordonnées de départ et d’arrivée pour calculer un itinéraire et estimer le trajet de livraison.</li>
      <li><a className="text-orange-500 underline" href="https://openfreemap.org/privacy/">OpenFreeMap</a> reçoit les requêtes nécessaires à l’affichage de la zone consultée sur la carte.</li>
    </ul>
    <p>Ces services peuvent recevoir des données de connexion, comme l’adresse IP, et conserver des journaux selon leurs propres politiques de confidentialité.</p>
  </div> },
  { title: "Sécurité et conservation", body: <p>Les données sont chiffrées pendant leur transfert et l’accès aux données chez BOUFF est limité à l’équipe concernée. Les données de votre compte sont conservées dans nos systèmes tant qu’il est actif. Après suppression, les données comptables des commandes sont gardées le temps exigé par la loi, sans lien avec votre identité.</p> },
  { title: "Vos droits", body: <p>Vous pouvez consulter, corriger ou supprimer vos données, et retirer votre accord aux offres à tout moment. Pour supprimer votre compte, utilisez le menu <b>Profil → Supprimer le compte</b> dans l’appli ou notre <a className="text-orange-500 underline" href="/suppression-compte">formulaire de suppression</a>. Ce formulaire permet aussi de demander la suppression de certaines données tout en conservant votre compte. Nous traitons chaque demande sous 30 jours.</p> },
  { title: "Enfants", body: <p>Nos services s’adressent aux personnes de 18 ans et plus.</p> },
  { title: "Contact", body: <p>SILKORP SARL – BOUFF, route de Tranza, face ancien SBEE, Parakou, Bénin.<br />E-mail : <a className="text-orange-500 underline" href="mailto:bienvenu082003@gmail.com">bienvenu082003@gmail.com</a> · Téléphone : <a className="text-orange-500 underline" href="tel:+2290199927442">+229 01 99 92 74 42</a></p> },
];

export default function Privacy() {
  return (
    <main className="mx-auto max-w-3xl px-5 py-12 leading-relaxed dark:text-gray-300">
      <h1 className="text-3xl md:text-4xl font-bold">Politique de confidentialité</h1>
      <p className="mt-2 text-sm opacity-70">BOUFF · Dernière mise à jour : {UPDATED}</p>
      {sections.map((s) => (
        <section key={s.title} className="mt-8">
          <h2 className="text-xl font-semibold mb-2">{s.title}</h2>
          {s.body}
        </section>
      ))}
    </main>
  );
}
