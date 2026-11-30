# Règles métier

Chaque règle a un identifiant stable, référencé dans la spec, le code et les tests. Les termes sont définis dans `glossary.md`.

## Arrondis

**R1.** Tout montant affiché ou calculé est exact au centime.

**R2.** Les budgets des enveloppes en pourcentage sont arrondis au centime inférieur. Les cibles des provisions sont arrondies au centime supérieur ; le recalcul mensuel (R18) absorbe l'écart au dernier mois.

## Mois

**R3.** Une dépense ou un versement est rattaché au mois budgétaire de sa date.

**R4.** Le revenu est affecté au mois pour lequel il est perçu, pas au mois de réception : un salaire versé fin octobre finance novembre. Un mois ne peut être ouvert que si le mois précédent est clôturé ou n'a jamais été ouvert.

**R5.** À l'ouverture, l'instantané fige pour le mois : le montant de chaque poste fixe, le mode et la valeur de chaque enveloppe variable, et la cible de chaque provision active.

**R6.** Un mois clôturé n'est plus modifiable, sauf après réouverture (R29).

## Paramétrage

**R7.** Une modification d'un poste fixe (libellé et/ou montant) ou d'une enveloppe variable (libellé et/ou mode/valeur) demande sa date d'effet : le mois en cours ou le mois suivant. Le libellé est versionné au même titre que le montant/mode/valeur (`docs/domain/model.md`) : renommer suit exactement la même mécanique qu'une modification de montant, dans le même formulaire.
- Mois en cours : l'instantané du mois ouvert est recalculé.
- Mois suivant : le mois ouvert n'est pas touché.
- Les mois clôturés ne sont jamais affectés (R6).

**R8.** Supprimer un poste fixe, une enveloppe variable ou une provision qui apparaît dans un mois existant l'archive au lieu de l'effacer ; un élément sans historique est réellement supprimé. L'archivage fixe une date d'effet `archivedFrom`, choisie comme pour une modification de paramétrage (R7) : le mois en cours, seulement si l'élément n'a encore aucune opération (dépense, versement ou pointage) ce mois-là, sinon le mois suivant. *Tant que `BudgetMonth` n'existe pas, cette vérification est toujours vraie : l'archivage au mois en cours reste donc toujours autorisé.* À partir d'`archivedFrom`, l'élément n'est plus proposé pour de nouvelles opérations, mais les mois antérieurs restent inchangés. Il peut être désarchivé (`unarchive()`) tant qu'`archivedFrom` est postérieur au mois en cours, ce qui annule simplement la date d'archivage.

**R34.** Une provision nouvellement active ce mois-ci (création, ou désarchivage avant son `archivedFrom`) voit sa cible ajoutée à l'instantané du mois déjà ouvert, calculée comme à l'ouverture (R5, R18/R21). Une cible déjà présente dans l'instantané n'est jamais recalculée en cours de mois, même si le solde de la provision a changé depuis (R19) ; une provision archivée ce mois-ci en sort symétriquement (R8).

## Reste à vivre et enveloppes variables

**R9.** `reste à vivre = revenu du mois + report + total des remboursements + total des entrées exceptionnelles − Σ postes fixes − total des transferts vers l'épargne − total des versements prélevés sur le reste à vivre`, charges et épargne programmée comprises. Les cibles des provisions ne sont pas déduites : ce sont des objectifs, financés par ce que l'utilisatrice met de côté, et seuls les versements effectivement prélevés (R37) réduisent le reste à vivre. Le report (R32), les remboursements (R35), les entrées exceptionnelles (R36), les transferts et les versements prélevés (R37) valent 0 si rien n'a été enregistré.

**R10.** Une enveloppe en mode montant reçoit sa valeur telle quelle.

**R11.** `base de répartition = (reste à vivre − total des remboursements − total des entrées exceptionnelles + total des transferts vers l'épargne + total des versements prélevés sur le reste à vivre) − Σ enveloppes en mode montant`. Ces opérations en cours de mois (R35, R36, R37) n'entrent pas dans la base : elles ne modifient jamais les budgets des enveloppes en pourcentage.

**R12.** Une enveloppe en mode pourcentage reçoit `base de répartition × pourcentage`. La somme des pourcentages ne peut pas dépasser 100 %. La part restante est affichée comme non attribuée.

**R13.** Si la base de répartition est négative, les enveloppes en pourcentage valent 0 et l'écart est signalé.

**R14.** `marge prévisionnelle = reste à vivre − Σ budgets des enveloppes variables − Σ cibles restantes des provisions`, où la cible restante d'une provision est `max(0, cible − versements du mois prélevés sur le reste à vivre)` (R37), pour ne pas compter deux fois un versement déjà déduit du reste à vivre. Purement indicative : une marge négative déclenche un avertissement, jamais un blocage.

## Consommation des enveloppes variables

**R15.** `restant = budget − Σ dépenses du mois`. Le restant peut être négatif.

**R16.** Niveau d'alerte selon le taux de consommation (`consommé / budget`) :

| Taux | Niveau | Couleur |
|---|---|---|
| moins de 50 % | `ok` | vert |
| 50 à moins de 60 % | `watch` | vert-jaune |
| 60 à moins de 75 % | `caution` | jaune |
| 75 à moins de 85 % | `warning` | orange foncé |
| 85 à 100 % | `critical` | rouge |
| plus de 100 % | `exceeded` | violet |

Chaque niveau s'affiche avec un libellé ou une icône, jamais par la couleur seule.

## Provisions à échéance

**R17.** `mois d'échéance = mois de début + durée − 1`. La dépense prévue a lieu pendant le mois d'échéance.

**R18.** La cible du mois est calculée à l'ouverture (R5) :
`cible = (objectif − solde) / mois restants`, où les mois restants comptent le mois en cours et le mois d'échéance. Elle vaut 0 si le solde atteint l'objectif.

**R19.** Des versements du mois supérieurs à la cible produisent une avance, affichée en vert. La cible du mois en cours ne change pas ; l'avance est prise en compte à l'ouverture suivante via le solde.

**R20.** Une provision dont le mois d'échéance est clôturé sans qu'elle soit complète ni consommée passe en retard. Tant qu'elle est en retard, sa cible vaut le reste à constituer. Elle en sort si l'utilisatrice la prolonge, la consomme ou la clôture.

## Réserves

**R21.** `cible = min(mensualité, objectif − solde)`, et 0 si le solde atteint l'objectif. Une réserve n'a pas d'échéance et n'est jamais en retard.

## Consommation des provisions

**R22.** Une dépense sur une provision diminue son solde. Si elle dépasse le solde, le solde passe à 0 et l'excédent est enregistré comme financé par l'épargne. Un solde n'est jamais négatif. La date de la dépense est conservée comme date de consommation.

**R23.** Quand une dépense vide une provision à échéance, l'app propose :
- **Clôturer** : la provision disparaît des mois suivants.
- **Renouveler** : la provision est clôturée et un nouveau cycle démarre le mois suivant, avec le même objectif et la même durée.
- **Conserver** : la provision reste active avec un solde à 0, et son provisionnement reprend à l'ouverture suivante (R18, ou R20 si l'échéance est passée).

Une réserve vidée ne déclenche aucune question : elle se réalimente selon R21.

## Remboursements

**R35.** Un remboursement (mutuelle, Sécu…) est une entrée d'argent rattachée au mois de sa **date de réception** (R3), pas à celui de la dépense qu'il rembourse. Il s'ajoute au reste à vivre (R9) et à la marge prévisionnelle (R14), mais ni à la base de répartition (R11), ni aux budgets des enveloppes ; il augmente le reliquat (R24), via le reste à vivre : l'argent reste non attribué. Il ne modifie jamais la dépense d'origine ni le mois de celle-ci (R6). Il n'est pas un revenu (R4).
- Il porte une catégorie obligatoire, sans effet sur les calculs.
- Il peut renvoyer à une seule dépense d'origine, facultative, y compris d'un mois clôturé ; le lien est informatif. Si la somme des remboursements liés à une dépense dépasse son montant, un avertissement s'affiche sans bloquer.
- Comme une dépense, il n'est saisi, modifié ou supprimé que dans le mois actif ouvert (ou lors d'une réouverture, R29), sa date devant tomber dans ce mois.

## Entrées exceptionnelles, transferts et versements

**R36.** Une entrée exceptionnelle (chèque cadeau, prime ponctuelle…) est une entrée d'argent rattachée au mois de sa **date de réception** (R3). Elle s'ajoute au reste à vivre (R9) et à la marge prévisionnelle (R14), mais ni à la base de répartition (R11), ni aux budgets des enveloppes ; elle augmente le reliquat (R24), via le reste à vivre : l'argent reste non attribué. Elle n'est pas un revenu (R4) ni un remboursement (R35).
- Elle porte un libellé, sans catégorie ni lien vers une dépense.
- Comme une dépense, elle n'est saisie, modifiée ou supprimée que dans le mois actif ouvert (ou lors d'une réouverture, R29), sa date devant tomber dans ce mois.

**R37.** Un transfert vers l'épargne et un versement sur provision saisi en cours de mois sont **prélevés sur le reste à vivre** (R9) : ils le diminuent de leur montant.
- Le transfert vers l'épargne est libre (non lié à une entrée exceptionnelle) ; l'épargne n'a pas de solde dans l'app. Il est distinct de la répartition du reliquat vers l'épargne (R25), qui n'a aucun effet sur le reste à vivre.
- Un versement saisi à la main est toujours prélevé sur le reste à vivre (`Contribution.origin = disposableIncome`). Les versements antérieurs (`manual`) et ceux de la clôture (`closing`, R25) ne le modifient pas.
- Ni l'un ni l'autre ne modifient la base de répartition (R11) ni les budgets. Un versement ne compte qu'une fois dans la marge (R14).
- Un reste à vivre négatif après l'opération déclenche un avertissement, jamais un blocage.
- Mêmes garde-fous que R36 : mois actif ouvert (ou réouverture, R29), date dans ce mois ; ils diminuent le reliquat (R24), via le reste à vivre.

**R38.** Une envie convertie est un transfert vers l'épargne (R37) de nature `SavingsTransfer.kind = convertedUrge` : l'utilisatrice renonce à un achat et met le même montant de côté. Le transfert libre (`kind = free`) reste la valeur par défaut.
- Le libellé, qui dit à quoi elle renonce, est obligatoire pour une envie convertie ; il reste facultatif pour un transfert libre. Il n'y a ni catégorie, ni lien vers une enveloppe.
- Il n'y a pas d'envie convertie sans argent mis de côté : le montant est toujours transféré, et prélevé sur le reste à vivre comme tout transfert (R37). Il ne consomme aucune enveloppe et ne modifie ni la base de répartition (R11) ni les budgets.
- Les envies converties restent incluses dans le total des transferts vers l'épargne ; elles sont en plus valorisées par un total et un nombre par mois (`convertedUrgesTotal`, `convertedUrgesCount`), affichés sur le dashboard et dans l'historique (total annuel).
- `kind` se modifie comme les autres champs ; suppression et modification suivent R37 (mois actif ouvert, ou réouverture R29).

## Statistiques

**R39.** La page Statistiques ventile les dépenses par catégorie sur une période d'analyse (`StatsPeriod`). Rien n'est stocké (ADR-0005) et aucune opération n'est modifiée.
- Période : les 3, 6 ou 12 derniers mois budgétaires existants, ou tous. Un mois jamais ouvert n'existe pas et n'est ni compté ni affiché ; s'il existe moins de mois que demandé, la période prend ceux qui existent. Le mois actif est inclus par défaut et peut être exclu ; les autres mois sont tous clôturés. Un mois rouvert (R29) est le mois actif.
- `dépense nette d'une catégorie = Σ dépenses de la catégorie − remboursements déduits`, sur les mois de la période. Les dépenses sur provision comptent, comme celles sur enveloppe. Les postes fixes, transferts vers l'épargne, envies converties, versements et entrées exceptionnelles n'entrent pas.
- Un remboursement lié à une dépense d'origine (R35) se déduit de **cette dépense** : sa catégorie et son mois, quelle que soit la date de réception, y compris après la période. La déduction est plafonnée au montant de la dépense. Si la dépense d'origine est hors période, le remboursement est ignoré.
- Un remboursement sans dépense d'origine se déduit de **sa propre catégorie** s'il est reçu dans la période. Une catégorie ne descend jamais sous 0 €.
- Le brut (dépenses seules) et le montant remboursé sont affichés en secondaire, seulement quand la catégorie a un remboursement déduit.
- `part = dépense nette de la catégorie / total net de la période`. `moyenne mensuelle = dépense nette de la catégorie / nombre de mois de la période`, mois actif compris quand il est inclus (moyenne alors approximative, signalée à l'affichage).
- Les catégories archivées apparaissent si leur net est non nul sur la période ; les catégories à 0 € sont masquées. Tri par net décroissant, ligne de total en bas.

## Clôture du mois

**R24.** `reliquat = reste à vivre (R9) − Σ dépenses des enveloppes variables`, négatif possible. Une enveloppe dépassée ne réduit le reliquat que de ce qu'elle a réellement dépensé : tant que le reste à vivre couvre les dépenses (part non attribuée, autres enveloppes peu consommées), le reliquat reste positif. Les dépenses sur provision n'y entrent pas.

**R25.** Le reliquat peut être réparti vers l'épargne, vers des provisions, vers des enveloppes variables, ou laissé sans destination (report). Une répartition vers une provision crée un versement daté du jour de la clôture ; une répartition vers une enveloppe variable ou un report ne prend effet qu'à l'ouverture du mois suivant (R31, R32). Si le total réparti dépasse le reliquat, un avertissement s'affiche sans bloquer.

**R31.** Une répartition du reliquat vers une enveloppe variable ajoute son montant au budget de cette enveloppe pour le mois suivant uniquement (bonus d'enveloppe), affiché séparément du budget normal ; elle ne modifie pas le paramétrage de l'enveloppe. L'enveloppe cible doit être active au mois suivant (non archivée à cette date), indépendamment de sa présence dans l'instantané du mois clôturé.

**R32.** Une répartition du reliquat sans destination (report) s'ajoute au revenu disponible du mois suivant : elle entre dans le calcul du reste à vivre (R9), de la base de répartition (R11) et de la marge prévisionnelle (R14), sans modifier `BudgetMonth.income`.

**R26.** Une fois la répartition validée, le mois est clôturé (R6).

**R30.** Si le reliquat (R24) est négatif, c'est-à-dire si les dépenses des enveloppes dépassent le reste à vivre, le manque est enregistré comme financé par l'épargne pour le mois. Un dépassement de budget d'enveloppe couvert par le reste à vivre n'est pas financé par l'épargne. Toute répartition déclenche alors l'avertissement de R25. En cas de réouverture puis de nouvelle clôture (R29), ce montant est recalculé.

## Pointage

**R27.** Chaque poste fixe d'un mois est programmé à l'ouverture et passe à effectué quand l'utilisatrice le pointe.

**R28.** Une provision est effectuée pour le mois quand les versements du mois atteignent sa cible.

## Réouverture

**R29.** Seul le dernier mois clôturé peut être rouvert, même si le mois suivant est déjà ouvert.
- Sont modifiables : le revenu, les dépenses, les versements et le pointage. L'instantané du mois n'est pas modifié par R7.
- La répartition du reliquat est conservée, puis revalidée à la nouvelle clôture, le reliquat ayant pu changer (R24, R25).
- Les instantanés des mois suivants ne sont pas modifiés : une correction qui change le solde d'une provision se répercute sur sa cible à la prochaine ouverture (R18).

**R33.** Si le mois suivant est déjà ouvert, les lignes de répartition du reliquat vers une enveloppe variable ou un report ne sont plus modifiables lors d'une reclôture : leur effet est déjà figé dans l'instantané du mois suivant (R5/R6, R31, R32). Les répartitions vers l'épargne ou une provision restent modifiables normalement.

## Exemples

Données de référence : revenu 2 800 € ; charges 1 400 € (loyer 1 000, internet 50, téléphone 20, salle 30, coaching 200, Netflix 20, mutuelle 35, transports 45) ; épargne programmée 400 € (assurance vie 100, livret A 300) ; Vie quotidienne 150 € ; Sorties et loisirs 15 % ; Achats plaisir 15 % ; Orthodontie à échéance, 400 € sur 6 mois ; Vacances à échéance, 700 € sur 10 mois ; Imprévus en réserve, plafond 250 €, mensualité 50 €.

| # | Règles | Situation | Résultat attendu |
|---|---|---|---|
| E1 | R9 | Ouverture du mois | Reste à vivre 1 000 € |
| E2 | R10, R11, R12 | Enveloppes | Base 850 € ; Sorties 127,50 € ; Plaisir 127,50 € ; non attribué 595 € |
| E3 | R18 | Cibles au premier mois | Orthodontie 66,67 € ; Vacances 70 € |
| E4 | R14 | Marge | 1 000 − 405 − 186,67 = 408,33 € |
| E5 | R19 | Versement de 100 € sur Orthodontie | Avance 33,33 € ; cible du mois inchangée |
| E6 | R18 | Mois suivant, solde 100 € | Cible Orthodontie = 300 / 5 = 60 € |
| E7 | R2, R18 | Versements exacts de 66,67 € pendant 5 mois | Cible du 6e mois = 66,65 € |
| E8 | R15, R16 | 100 € dépensés sur Plaisir | Taux 78,4 %, niveau `warning`, restant 27,50 € |
| E9 | R15, R16 | 140 € dépensés sur Plaisir | Niveau `exceeded`, restant −12,50 € |
| E10 | R22 | Imprévu de 300 € sur Imprévus, solde 250 € | Solde 0 € ; 50 € financés par l'épargne |
| E11 | R21 | Mois suivant | Cible Imprévus 50 € |
| E12 | R23 | Paiement de 400 € sur Orthodontie, solde 400 € | Solde 0 € ; choix clôturer / renouveler / conserver |
| E13 | R25 | Reliquat 150 €, répartition 225 € | Avertissement, clôture possible |
| E14 | R7 | Vie quotidienne passe à 180 € avec effet au mois suivant | Mois en cours inchangé ; mois suivant à 180 € |
| E15 | R29 | Octobre rouvert, novembre ouvert ; ajout d'un versement oublié de 30 € sur Vacances en octobre | Solde Vacances +30 € ; cible de novembre inchangée ; cible de décembre recalculée avec ce solde |
| E16 | R24, R30 | Reste à vivre 1 000 €, dépenses des enveloppes 1 040 € | Reliquat −40 € ; 40 € financés par l'épargne |
| E23 | R24, R30 | Reste à vivre 1 000 €, dépenses des enveloppes 300 € dont Sorties à 187,50 € (budget 127,50 €, restant −60 €) | Reliquat 700 € ; rien financé par l'épargne |
| E17 | R9, R11, R14, R35 | Mutuelle : remboursement de 42 € reçu en cours de mois, enveloppes inchangées | Reste à vivre 1 042 € ; base de répartition 850 € ; budgets inchangés ; marge 408,33 + 42 = 450,33 € |
| E18 | R9, R11, R14, R36, R37 | Chèque cadeau de 100 € reçu, 40 € transférés à l'épargne, 66,67 € versés sur Orthodontie (cible du mois 66,67 €) | Reste à vivre 1 000 + 100 − 40 − 66,67 = 993,33 € ; base de répartition 850 € ; budgets inchangés ; cible restante Orthodontie 0 € ; marge 468,33 € (408,33 + 100 − 40, le versement égal à la cible est neutre) |
| E19 | R9, R11, R14, R37, R38 | Envie convertie : pull à 40 € auquel elle renonce (« Pull en solde »), transféré vers l'épargne | Reste à vivre 1 000 − 40 = 960 € ; base de répartition 850 € ; budgets inchangés ; marge 408,33 − 40 = 368,33 € ; total des transferts 40 € dont 40 € d'envies converties (1 envie convertie) |
| E20 | R39, R35 | Catégorie Santé : dépenses de 50 € (enveloppe) et de 20 € (provision Orthodontie), remboursement mutuelle de 42 € lié à la dépense de 50 € | Dépense nette 28 € (70 € dépensés, 42 € remboursés) |
| E21 | R39 | Produits d'entretien : 40 € (mois clôturé A), 20 € (mois clôturé B), 10 € (mois actif C) ; total net de tous les mois 200 € | Avec le mois actif : 70 €, part 35 %, moyenne 23,33 € (approximative). Sans : 60 €, moyenne 30 € |
| E22 | R39 | Catégorie Santé : dépenses de 10 €, remboursement non lié de 42 € reçu dans la période | Net plafonné à 0 € ; la catégorie est masquée |
