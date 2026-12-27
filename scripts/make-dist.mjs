// L'hébergement Lovable publie uniquement le dossier dist/ (fichiers statiques).
// Le site client BOUFF est une application Next.js qui a besoin d'un serveur Node
// (rendu serveur + routes /api). Elle ne peut donc pas être publiée telle quelle ici.
// Ce script publie la vitrine QR statique, sans déployer les routes Next ;
// l'aperçu de développement reste le vrai rendu du site.
import { mkdir, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
process.chdir(fileURLToPath(new URL("..", import.meta.url)));

import { readFile } from "node:fs/promises";
import { qrPage } from "./qr-page.mjs";
const logo = (await readFile("enatega-multivendor-app/assets/home-logo-dark.png")).toString("base64");
const html = qrPage(logo);

if (!process.argv.includes("--web-only")) {
  await mkdir("dist", { recursive: true });
  await writeFile("dist/index.html", html);
}
await writeFile("enatega-multivendor-web/public/bienvenue.html", qrPage(logo, { menuHref: "/discovery" }));
console.log("Vitrine BOUFF générée");
