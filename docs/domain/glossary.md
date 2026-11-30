# Glossaire

Langage commun du projet. L'interface parle français, le code utilise les noms de la colonne **Code**. Les formules sont dans `rules.md`, la structure dans `model.md`.

## Natures

| Nature | Convention de code | Rôle |
|---|---|---|
| Entité | `PascalCase` | Objet métier doté d'une identité, stocké. |
| Objet valeur | `PascalCase` | Objet sans identité propre, qui n'existe qu'à l'intérieur d'une entité. |
| Énumération | `PascalCase` | Ensemble fermé de valeurs possibles. |
| Valeur d'énumération | `Type.champ = valeur` | Une des valeurs possibles d'un champ. |
| Attribut | `Type.champ` | Donnée stockée d'une entité ou d'un objet valeur. |
| Valeur dérivée | `camelCase` | Donnée calculée à partir d'autres, jamais stockée (ADR-0005), sauf mention « figée ». |
| Action | `camelCase()` | Opération métier, qui deviendra une fonction du domaine. |

## Temps

| Terme | Code | Nature | Définition |
|---|---|---|---|
| Mois budgétaire | `BudgetMonth` | Entité | Mois calendaire servant d'unité de budget, identifié par `AAAA-MM`. |
| Mois actif | `activeMonth` | Valeur dérivée | Plus ancien mois non clôturé : le mois ouvert, ou à défaut celui qui suit le dernier mois clôturé. C'est le mois affiché par « Ce mois-ci ». Il ne dépend pas de la date du jour, qui sert seulement à rappeler qu'une clôture est due. |
| Instantané | `MonthSnapshot` | Objet valeur | Copie, pour un mois, des montants de paramétrage en vigueur. Créé à l'ouverture, mis à jour tant que le mois est ouvert par les modifications qui prennent effet au mois en cours (R7), figé à la clôture. Assemblé à partir des trois types de lignes ci-dessous. |
| Ligne de poste fixe | `SnapshotFixedEntry` | Entité | Montant d'un poste fixe pour un mois, avec son pointage (voir Instantané pour sa mise à jour). |
| Budget d'enveloppe | `SnapshotEnvelopeBudget` | Entité | Budget d'une enveloppe variable pour un mois (voir Instantané pour sa mise à jour). |
| Cible de provision | `SnapshotProvisionTarget` | Entité | Cible figée d'une provision pour un mois. |
| Ouverture | `openMonth()` | Action | Démarre un mois : saisie du revenu et création de l'instantané. |
| Clôture | `closeMonth()` | Action | Répartit le reliquat et verrouille le mois. |
| Réouverture | `reopenMonth()` | Action | Déverrouille le dernier mois clôturé pour corriger ses opérations. |
| Version | `FixedEntryVersion`, `VariableEnvelopeVersion` | Entité | Valeur d'un poste fixe ou d'une enveloppe variable à partir d'un mois donné. |
| Date d'effet | `effectiveFrom` | Attribut | Premier mois auquel s'applique une version. |
| Date d'archivage | `archivedFrom` | Attribut | Premier mois à partir duquel un poste fixe, une enveloppe variable ou une provision archivé n'est plus proposé pour de nouvelles opérations (R8). |

## Revenus et postes fixes

| Terme | Code | Nature | Définition |
|---|---|---|---|
| Revenu du mois | `BudgetMonth.income` | Attribut | Salaire affecté à un mois budgétaire. |
| Poste fixe | `FixedEntry` | Entité | Montant récurrent chaque mois, sans saisie de dépense. |
| Charge | `FixedEntry.type = charge` | Valeur d'énumération | Poste fixe de dépense : loyer, abonnements, mutuelle, assurance. |
| Épargne programmée | `FixedEntry.type = scheduledSaving` | Valeur d'énumération | Poste fixe de versement vers l'épargne : assurance vie, livret. |
| Pointage | `SnapshotFixedEntry.status` | Attribut | État d'un poste fixe dans un mois : programmé (`planned`) ou effectué (`done`). Pour une provision, le pointage est dérivé de ses versements (R28). |
| Reste à vivre | `disposableIncome` | Valeur dérivée | Ce qui reste du revenu une fois les postes fixes déduits, en tenant compte des entrées d'argent et des sommes mises de côté en cours de mois (R9). |

## Enveloppes variables

| Terme | Code | Nature | Définition |
|---|---|---|---|
| Enveloppe variable | `VariableEnvelope` | Entité | Budget mensuel consommé par les dépenses : Vie quotidienne, Sorties et loisirs, Achats plaisir. |
| Mode | `VariableEnvelopeVersion.mode` | Attribut | Manière de fixer le budget : montant (`amount`) ou pourcentage (`percentage`). |
| Base de répartition | `allocationBase` | Valeur dérivée | Montant auquel s'appliquent les pourcentages. |
| Non attribué | `unallocated` | Valeur dérivée | Part de la base de répartition non couverte par les pourcentages. |
| Marge prévisionnelle | `forecastMargin` | Valeur dérivée | Indicateur de faisabilité des objectifs du mois. |
| Taux de consommation | `usageRate` | Valeur dérivée | Part du budget d'une enveloppe déjà dépensée. |
| Niveau d'alerte | `AlertLevel` | Énumération | Palier coloré dérivé du taux de consommation : `ok`, `watch`, `caution`, `warning`, `critical`, `exceeded`. |
| Reliquat | `leftover` | Valeur dérivée | Reste à vivre moins les dépenses des enveloppes variables, à la clôture. |
| Report | `carriedOver` | Valeur dérivée | Part du reliquat du mois précédent, répartie sans destination à la clôture, qui s'ajoute au revenu disponible du mois (reste à vivre, base de répartition, marge), sans modifier `BudgetMonth.income`. |
| Bonus d'enveloppe | `envelopeBonus` | Valeur dérivée | Part du reliquat du mois précédent, répartie à la clôture vers une enveloppe variable, qui s'ajoute au budget de cette enveloppe pour ce seul mois, affichée séparément du budget normal. |

## Provisions

| Terme | Code | Nature | Définition |
|---|---|---|---|
| Provision | `Provision` | Entité | Cagnotte alimentée par des versements pour financer une dépense future. |
| Provision à échéance | `Provision.type = deadline` | Valeur d'énumération | Provision à constituer sur une durée donnée, pour une dépense datée. Ex. : orthodontie, vacances. |
| Réserve | `Provision.type = reserve` | Valeur d'énumération | Provision sans échéance, maintenue à un plafond et réalimentée après usage. Ex. : Imprévus, coussin vétérinaire. |
| Objectif | `Provision.target` | Attribut | Montant à atteindre (échéance) ou plafond (réserve). |
| Durée | `Provision.durationMonths` | Attribut | Nombre de mois de constitution d'une provision à échéance. |
| Mois de début | `startMonth` | Attribut | Premier mois de constitution d'une provision à échéance (R17). Libellé affiché : « Début de la constitution ». |
| Mensualité | `Provision.monthlyAmount` | Attribut | Montant mensuel choisi pour réalimenter une réserve. |
| Mois d'échéance | `dueMonth` | Valeur dérivée | Dernier mois de constitution, qui est aussi le mois de la dépense prévue. |
| Cible du mois | `monthlyTarget` | Valeur dérivée, figée | Montant à verser sur une provision pendant un mois ; calculée à l'ouverture et conservée dans `SnapshotProvisionTarget.target`. |
| Solde | `balance` | Valeur dérivée | Montant actuellement disponible dans une provision. |
| Avance | `surplus` | Valeur dérivée | Part des versements du mois qui dépasse la cible. |
| En retard | `Provision.status = late` | Valeur d'énumération | Provision à échéance dont le mois d'échéance est passé sans qu'elle soit complète ni consommée. |
| Prolonger | `extend()` | Action | Repousse le mois d'échéance d'une provision. |
| Renouveler | `renew()` | Action | Démarre un nouveau cycle identique à la suite d'une provision consommée. Ex. : orthodontie semestre 4. |

## Opérations

| Terme | Code | Nature | Définition |
|---|---|---|---|
| Dépense | `Expense` | Entité | Sortie d'argent imputée à une enveloppe variable ou à une provision. |
| Lieu | `Expense.place` | Attribut | Commerce ou endroit de la dépense, utilisé pour l'autocomplétion. |
| Catégorie | `Category` | Entité | Axe d'analyse d'une dépense (maison, restaurant, vêtements…), indépendant de l'enveloppe. |
| Couleur | `Category.color` | Attribut | Code hexadécimal (`#RRGGBB`) qui identifie visuellement une catégorie ; toujours affiché avec son libellé. |
| Enveloppe par défaut | `Category.defaultEnvelopeId` | Attribut | Enveloppe proposée automatiquement pour une catégorie. |
| Catégorie archivée | `Category.archived` | Attribut | Catégorie retirée de la saisie de nouvelles dépenses ; sans date d'effet, contrairement à `archivedFrom` (R7/R8 ne s'appliquent pas à `Category`). |
| Versement | `Contribution` | Entité | Somme mise de côté dans une provision. Un versement saisi à la main est prélevé sur le reste à vivre (`Contribution.origin = disposableIncome`, R37) ; `manual` désigne les versements historiques, sans effet sur le reste à vivre. |
| Remboursement | `Reimbursement` | Entité | Somme reçue en retour d'une dépense déjà payée (ex. : mutuelle). Rattaché au mois de sa date de réception (pas à celui de la dépense), il s'ajoute au reste à vivre de ce mois sans modifier les budgets des enveloppes. N'est pas un revenu (`BudgetMonth.income`). Porte une catégorie et peut renvoyer à la dépense d'origine. |
| Total des remboursements | `reimbursementsTotal` | Valeur dérivée | Σ des remboursements d'un mois. |
| Entrée exceptionnelle | `ExtraIncome` | Entité | Somme reçue qui n'est ni le salaire (`BudgetMonth.income`) ni un remboursement : chèque cadeau, prime ponctuelle. Rattachée au mois de sa date de réception, elle s'ajoute au reste à vivre de ce mois sans modifier les budgets des enveloppes. Porte un libellé, pas de catégorie ni de dépense d'origine. |
| Total des entrées exceptionnelles | `extraIncomeTotal` | Valeur dérivée | Σ des entrées exceptionnelles d'un mois. |
| Total des transferts vers l'épargne | `savingsTransfersTotal` | Valeur dérivée | Σ des transferts vers l'épargne d'un mois. |
| Transfert vers l'épargne | `SavingsTransfer` | Entité | Somme retirée du reste à vivre du mois pour être mise de côté hors de l'app. Libre : non liée à une entrée exceptionnelle précise. L'épargne n'a pas de solde dans l'app. |
| Nature d'un transfert | `SavingsTransfer.kind` | Attribut | `free` (transfert libre, défaut) ou `convertedUrge` (envie convertie, R38). |
| Envie convertie | `SavingsTransfer.kind = convertedUrge` | Valeur d'énumération | Transfert vers l'épargne qui correspond à un achat auquel l'utilisatrice a renoncé : même montant, libellé obligatoire (ce à quoi elle renonce). Valorisé sur le dashboard et dans l'historique (R38). Ne pas dire « renoncement d'achat », « refus d'achat » ni « dépense évitée ». |
| Total des envies converties | `convertedUrgesTotal` | Valeur dérivée | Σ des envies converties d'un mois (inclus dans `savingsTransfersTotal`). |
| Nombre d'envies converties | `convertedUrgesCount` | Valeur dérivée | Nombre d'envies converties d'un mois. |
| Financé par l'épargne | `Expense.savingsDraw` / `savingsDraw` | Attribut / Valeur dérivée | Part d'une dépense sur provision qui excède son solde (attribut de la dépense), ou manque d'un mois à sa clôture quand le reliquat est négatif (valeur dérivée du mois). |
| Répartition du reliquat | `LeftoverAllocation` | Entité | Affectation du reliquat, à la clôture, vers l'épargne, une provision, une enveloppe variable (bonus, voir Bonus d'enveloppe) ou sans destination (report, voir Report). |
| Archiver | `archive()` | Action | Fixe la date d'archivage (`archivedFrom`) d'un poste fixe, d'une enveloppe variable ou d'une provision, sans effacer son historique (R8). |
| Désarchiver | `unarchive()` | Action | Annule l'archivage d'un élément tant que sa date d'archivage (`archivedFrom`) n'a pas encore pris effet (R8). |

## Statistiques

| Terme | Code | Nature | Définition |
|---|---|---|---|
| Période d'analyse | `StatsPeriod` | Objet valeur | Les X derniers mois budgétaires existants (3, 6, 12) ou tous, avec ou sans le mois actif. Ne compte que des `BudgetMonth`, jamais des mois calendaires. |
| Dépense nette d'une catégorie | `categoryNetSpending` | Valeur dérivée | Σ des dépenses de la catégorie sur la période, sur enveloppes comme sur provisions, remboursements déduits (R39). Jamais négative. |
| Part d'une catégorie | `categoryShare` | Valeur dérivée | `categoryNetSpending` rapportée au total net de la période. |
| Moyenne mensuelle d'une catégorie | `categoryMonthlyAverage` | Valeur dérivée | `categoryNetSpending` divisée par le nombre de mois de la période. |
