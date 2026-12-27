// BOUFF : phrases montrées au client pour l'état de sa commande (carte
// d'accueil et page de suivi). Français par défaut, sans notion de livreur.
import { tr } from '../utils/tr'

export const clock = (value) => new Date(value).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })

export const orderTexts = (state) => {
  switch (state.key) {
    case 'awaiting_payment':
      return [tr('Paiement en attente', 'Payment pending'), tr('Termine le paiement pour envoyer ta commande en cuisine.', 'Complete the payment to send your order to the kitchen.')]
    case 'preparing':
      return [
        tr('Ta commande est en préparation', 'Your order is being prepared'),
        state.minutesLeft
          ? tr(`Prête dans environ ${state.minutesLeft} min (vers ${clock(state.to)})`, `Ready in about ${state.minutesLeft} min (around ${clock(state.to)})`)
          : tr('La cuisine s’en occupe.', 'The kitchen is on it.')
      ]
    case 'preparing_late':
      return [tr('Ta commande est en préparation', 'Your order is being prepared'), tr('Encore quelques minutes, c’est presque prêt.', 'A few more minutes, almost ready.')]
    case 'ready_pickup':
      return [tr('Ta commande est prête', 'Your order is ready'), tr('Tu peux la retirer au comptoir BOUFF.', 'You can collect it at the BOUFF counter.')]
    case 'ready_delivery':
      return [tr('Ta commande est prête', 'Your order is ready'), tr('Le coursier passe la récupérer.', 'The courier is coming to collect it.')]
    case 'on_the_way':
      return [
        tr('Ta commande est en route', 'Your order is on the way'),
        state.from && state.to
          ? tr(`Arrivée estimée entre ${clock(state.from)} et ${clock(state.to)}`, `Estimated arrival between ${clock(state.from)} and ${clock(state.to)}`)
          : tr('Elle arrive bientôt.', 'It will arrive soon.')
      ]
    case 'done_pickup':
      return [tr('Commande récupérée', 'Order collected'), tr('Merci et bon appétit !', 'Thank you, enjoy!')]
    case 'done_estimated':
      return [tr('Commande terminée automatiquement', 'Order automatically completed'), tr('La remise n’a pas été confirmée.', 'Handover has not been confirmed.')]
    case 'done_delivery':
      return [tr('Commande livrée', 'Order delivered'), tr('Merci et bon appétit !', 'Thank you, enjoy!')]
    case 'cancelled':
      return [tr('Commande annulée', 'Order cancelled'), tr('Cette commande a été annulée.', 'This order was cancelled.')]
    default:
      return [tr('Commande envoyée', 'Order sent'), tr('En attente de confirmation du restaurant.', 'Waiting for the restaurant to confirm.')]
  }
}

// Ce que le client doit faire maintenant ; rien quand il n'a qu'à attendre.
export const orderHint = (state, isPickup) => {
  switch (state.key) {
    case 'awaiting_payment':
      return tr('Sans paiement, la cuisine ne commence pas.', 'The kitchen will not start without payment.')
    case 'sent':
      return tr('Garde ton téléphone près de toi : on te prévient dès que la cuisine accepte.', 'Keep your phone close: we will tell you as soon as the kitchen accepts.')
    case 'preparing':
    case 'preparing_late':
      return isPickup
        ? tr('Pas besoin de venir tout de suite : on te prévient quand c’est prêt.', 'No need to come yet: we will tell you when it is ready.')
        : tr('Reste joignable : le coursier t’appellera en arrivant.', 'Stay reachable: the courier will call you on arrival.')
    case 'ready_pickup':
      return tr('Donne ton numéro de commande au comptoir.', 'Give your order number at the counter.')
    case 'ready_delivery':
    case 'on_the_way':
      return tr('Reste joignable et prépare le montant si tu paies à la livraison.', 'Stay reachable and have the amount ready if you pay on delivery.')
    default:
      return null
  }
}
