/**
 * Interrupteur de l'offre premium, seul endroit à changer pour la mettre en vente.
 *
 * `true` (version publiée aujourd'hui) : seuls les thèmes gratuits existent pour l'utilisateur, aucun
 *   écran d'achat, et l'app ne contacte pas le store.
 * `false` : les 8 thèmes premium sont montrés verrouillés, avec l'écran d'achat « +1 Premium » et
 *   « Restaurer mes achats ». Ne le passer à `false` qu'une fois le produit créé dans App Store Connect
 *   et la Play Console (voir « Free and premium » dans le README), puis tester l'achat en bac à sable.
 */
export const PREMIUM_THEMES_HIDDEN = true;
