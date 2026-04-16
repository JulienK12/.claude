# Principes SOLID

Appliquer ces 5 principes lors de l'écriture et de la révision de code, tous langages confondus (Rust, TypeScript, Vue, etc.).

## S — Responsabilité unique (Single Responsibility)

> ⚠️ Ce principe est souvent mal compris. La formulation originale "une seule raison de changer" est trop vague — chaque développeur l'interprète différemment.

**Formulation révisée :** Une unité de code (classe, module, composant) doit servir **un seul acteur métier** — c'est-à-dire une personne ou un groupe de personnes qui ont le même besoin et la même raison de demander un changement.

**Ce que le principe cherche vraiment à atteindre :**
- **Cohésion forte** : les éléments qui changent pour la même raison restent ensemble.
- **Couplage faible** : les éléments qui changent pour des raisons différentes sont séparés.

**Signes d'alerte :**
- Un nom contenant "AndManager", "Helper", "Utils", ou une fonction qui fait plus d'une chose.
- Une classe que plusieurs équipes/acteurs différents doivent modifier pour des raisons sans rapport.
- À l'inverse : une explosion de toutes petites classes avec une seule méthode chacune — signe de découpage excessif qui rend le code difficile à suivre.

**Correctif :**
- Identifier qui demande le changement (quel acteur métier). Si deux acteurs différents ont besoin de modifier la même classe, séparer leurs responsabilités.
- Ne pas découper pour "respecter le principe" sans raison concrète : un regroupement cohérent vaut mieux qu'une fragmentation artificielle.

## O — Ouvert/Fermé (Open/Closed)
Le code est **ouvert à l'extension, fermé à la modification**.
- Signe d'alerte : un `if/else` ou `match` qui grossit à chaque nouvelle fonctionnalité.
- Correctif : utiliser des traits/interfaces ou des stratégies injectables plutôt que de modifier l'existant.

## L — Substitution de Liskov (Liskov Substitution)
Un sous-type peut remplacer son type parent sans casser le programme.
- Signe d'alerte : une implémentation qui lève une erreur ou ignore des méthodes héritées.
- Correctif : revoir la hiérarchie ; préférer la composition à l'héritage si le contrat ne peut pas être respecté.

## I — Ségrégation des interfaces (Interface Segregation)
Ne pas forcer un module à dépendre de méthodes qu'il n'utilise pas.
- Signe d'alerte : une interface/trait avec de nombreuses méthodes dont seule une partie est implémentée.
- Correctif : découper en interfaces plus petites et ciblées.

## D — Inversion des dépendances (Dependency Inversion)
Les modules de haut niveau ne dépendent pas des modules de bas niveau — tous deux dépendent d'**abstractions** (interfaces/traits).
- Signe d'alerte : instanciation directe d'une dépendance concrète (new HttpRepo(), new PostgresRepo()) dans le code métier.
- Correctif : injecter la dépendance via un constructeur, un paramètre ou un système de composition (main.ts, main.rs, etc.).

## Règles d'application

- Appliquer **lors de l'écriture** de nouveau code, pas seulement lors des revues.
- Ne pas sur-ingéniérer : SOLID guide la conception, pas impose la complexité. Sur un CRUD simple, une abstraction forcée viole l'esprit du principe O.
- Signaler une violation SOLID uniquement si elle crée un problème concret (difficulté de test, couplage fort, duplication) — ne pas être dogmatique.
