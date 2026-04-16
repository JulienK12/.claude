# Conventions de nommage

Priorité absolue : **la clarté et l'intention sur la brièveté**. Un nom doit s'expliquer seul, sans commentaire.

## Règles fondamentales

**Mots complets, jamais d'abréviations**
```
// Interdit
usr, repo, cfg, btn, idx, tmp, val, res, req, mgr, calc

// Correct
user, repository, configuration, button, index, temporaryFile, value, response, request, manager, calculate
```

**Le nom révèle l'intention, pas le type ou l'implémentation**
```
// Interdit — dit quoi, pas pourquoi
data, info, result, stuff, thing, item, object, list, array

// Correct — dit ce que c'est vraiment
invoiceLines, activeSubscriptions, failedLoginAttempts
```

**Pas de lettres seules ni de noms cryptiques**
```
// Interdit
x, y, i, j, k, n, d, fn, cb, e (sauf exception standard : i dans une boucle courte)

// Correct
rowIndex, columnIndex, userEmail, onSuccess, onError
```

**Pas d'humour, de jeux de mots, ni de références culturelles**
```
// Interdit
theChosenOne, doMagic, killItWithFire, ninjaParser

// Correct
selectedUser, processInput, terminateProcess, xmlParser
```

## Nommer selon le rôle

**Variables et propriétés** → substantif ou groupe nominal
```
monthlyRevenue, shippingAddress, passwordExpirationDate
```

**Booléens** → question qui se lit comme oui/non
```
isAuthenticated, hasUnsavedChanges, canEditInvoice, isLoading
// Interdit : authenticated, changed, edit, loading
```

**Fonctions et méthodes** → verbe + complément
```
createInvoice(), fetchUserById(), validateEmailFormat(), sendConfirmationEmail()
// Interdit : invoice(), user(), email()
```

**Interfaces / traits / types** → ce qu'ils représentent, sans préfixe I ni suffixe Interface
```
UserRepository, PaymentGateway, EmailSender
// Interdit : IUserRepository, UserRepositoryInterface
```

**Événements** → ce qui s'est passé (passé) ou ce qui va se passer (présent)
```
onUserCreated, onFormSubmit, orderPlaced, invoicePaid
```

## Longueur proportionnelle à la portée

Plus un nom est visible loin dans le code, plus il doit être explicite.
- Variable locale dans 3 lignes : `index` acceptable
- Propriété d'une classe exportée : `currentPageIndex` obligatoire
- Paramètre de fonction publique : toujours complet et explicite

## Vocabulaire du domaine métier

Utiliser les mots exacts du domaine (langage ubiquitaire — les mots qu'utilise l'utilisateur final ou le client).
- Si le client parle de "devis" → `quote`, pas `priceDocument` ni `estimate`
- Si le client parle de "ligne de commande" → `orderLine`, pas `item` ni `entry`

## Langue du nommage

Par défaut, nommer en anglais (standard universel du code). Mais si l'une de ces conditions est vraie, utiliser la langue indiquée :
- Le CLAUDE.md ou les règles du projet le précisent explicitement
- Le code existant utilise déjà un nommage dans une autre langue (ex : variables en français)
- L'utilisateur le demande explicitement

Dans ce cas, appliquer toutes les règles ci-dessus dans cette langue : mots complets, intention claire, vocabulaire du domaine.

Les caractères accentués et spéciaux sont interdits dans les identifiants, même en français : utiliser uniquement les 26 lettres ASCII (a-z, A-Z).

```
// Correct — français sans accents
const lignesDeFacture = [];
function calculerTotalTTC(lignes: LigneDeFacture[]): number { ... }
const estAuthentifie = ref(false);  // pas estAuthentifié

// Interdit
const données = [];         // è interdit
const estCrée = ref(false); // é interdit
```

Ne jamais mélanger les langues dans un même fichier sauf si le projet le fait déjà.

## Mots à éviter systématiquement

Ces mots seuls ne veulent rien dire — toujours les préciser ou les remplacer :
`data`, `info`, `result`, `value`, `item`, `thing`, `stuff`, `object`,
`process` (verbe ou nom ?), `handle`, `manage`, `do`, `run`, `execute` (sans complément)
