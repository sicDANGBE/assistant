# Après un décès : prototype

Site d'aide, pensé pour le téléphone, qui dit à une personne en deuil quoi demander, à qui, dans quel ordre et avant quelle date.
Prototype indépendant. Ce n'est pas un site officiel. Seuls les organismes décident des droits.

## Ouvrir

Ouvrez `index.html` dans un navigateur. Il n'y a rien à installer. Le bouton « Voir un exemple » charge le cas de test.

## Fichiers

| Fichier | Rôle |
| --- | --- |
| `js/regles.js` | Tous les montants, sources, dates de vérification et règles |
| `js/lettres.js` | Lettres types |
| `js/app.js` | Écrans, agenda (.ics), impression |
| `css/style.css` | Mise en forme |
| `tests/regles.test.js` | Tests des règles et du cas de test |

## Mettre à jour les montants

1. Vérifiez chaque chiffre sur la page officielle indiquée dans `SOURCES`.
2. Modifiez `CHIFFRES`, puis la date `verifie` de la source, dans `js/regles.js`.
3. Lancez `node --test tests/regles.test.js`. Les résultats attendus du cas de test sont à recalculer.

Les montants changent surtout au 1er janvier et au 1er avril. Un bandeau « Montants à vérifier » s'affiche dès le 1er janvier 2027.
Une source marquée `partielle` n'a pas été entièrement confirmée : sa `note` dit pourquoi.

## Vie privée

Les réponses restent dans le navigateur (`localStorage`). Le contenu des lettres n'est pas enregistré. Le site n'envoie aucune requête extérieure.

Police : Atkinson Hyperlegible, licence OFL (voir `fonts/`).
