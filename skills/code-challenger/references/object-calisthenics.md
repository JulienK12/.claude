# Object Calisthenics — Les 9 règles

Ces règles sont des **guides flexibles**, pas des lois strictes. L'objectif est de challenger le code pour améliorer sa lisibilité, sa maintenabilité (facilité de modification) et sa testabilité (facilité de vérification). Adapter le niveau de critique au contexte.

---

## Règle 1 — Un seul niveau d'indentation par méthode

**Principe :** Chaque méthode ne devrait avoir qu'un seul niveau d'imbrication (pas de `if` dans un `for` dans un `if`).

**Pourquoi :** Chaque niveau supplémentaire rend le code plus difficile à lire et à comprendre mentalement.

**Technique :** Extraire les blocs imbriqués dans des méthodes séparées ("Extract Method").

```
// Problématique
function processOrders(orders) {
  for (const order of orders) {
    if (order.isValid()) {
      for (const item of order.items) {
        if (item.inStock()) {
          // traitement...
        }
      }
    }
  }
}

// Amélioré
function processOrders(orders) {
  for (const order of orders) {
    processValidOrder(order)
  }
}

function processValidOrder(order) {
  if (!order.isValid()) return
  for (const item of order.items) {
    processItemIfInStock(item)
  }
}
```

**Questions à poser :** Cette méthode fait-elle trop de choses ? Peut-on extraire les blocs imbriqués ?

---

## Règle 2 — Pas de mot-clé `else`

**Principe :** Éviter les blocs `else`. Utiliser des retours anticipés ("early return") ou la restructuration de la logique.

**Pourquoi :** Les `else` créent des branches parallèles qui alourdissent la lecture. On doit garder deux chemins en tête simultanément.

```
// Problématique
function getDiscount(user) {
  if (user.isPremium()) {
    return 0.20
  } else {
    return 0.05
  }
}

// Amélioré
function getDiscount(user) {
  if (user.isPremium()) return 0.20
  return 0.05
}
```

**Questions à poser :** Ce `else` est-il nécessaire ? Peut-on gérer le cas d'erreur en premier et retourner tôt ?

---

## Règle 3 — Encapsuler les primitives et les chaînes

**Principe :** Ne pas utiliser les types de base bruts (nombres, textes, booléens) directement dans la logique métier. Créer des classes spécifiques (appelées "Value Objects", ou objets-valeur).

**Pourquoi :** Un `string` ne sait pas s'il est un email valide. Un `number` ne sait pas s'il représente un prix positif. L'encapsulation porte ces règles.

```
// Problématique
function createUser(email: string, age: number) { ... }

// Amélioré
class Email {
  constructor(private value: string) {
    if (!value.includes('@')) throw new Error('Email invalide')
  }
}
class Age {
  constructor(private value: number) {
    if (value < 0) throw new Error('Age invalide')
  }
}
function createUser(email: Email, age: Age) { ... }
```

**Questions à poser :** Ce `string` ou `number` a-t-il des règles métier ? Est-il passé partout dans le code sans validation ?

---

## Règle 4 — Collections de première classe

**Principe :** Si une classe contient une collection (liste, tableau, dictionnaire), cette classe ne devrait contenir que cette collection et les opérations qui lui sont propres.

**Pourquoi :** Regroupe la logique liée à la collection au même endroit, évite la duplication.

```
// Problématique
class Order {
  items: Item[]
  customer: Customer
  // méthodes sur items mélangées avec d'autres...
}

// Amélioré
class ItemCollection {
  private items: Item[]
  totalPrice(): number { ... }
  hasOutOfStock(): boolean { ... }
}
class Order {
  items: ItemCollection
  customer: Customer
}
```

**Questions à poser :** Cette collection a-t-elle sa propre logique ? Est-elle manipulée depuis plusieurs endroits du code ?

---

## Règle 5 — Un seul point par ligne (Loi de Déméter)

**Principe :** Ne pas enchaîner plusieurs appels de méthodes sur une même ligne : `a.b().c().d()`.

**Pourquoi :** Chaque point représente une dépendance. Enchaîner les points signifie qu'on s'appuie sur la structure interne d'objets lointains — fragile et difficile à changer.

**Exception acceptée :** Les interfaces "fluentes" (builder pattern, requêtes SQL, etc.) sont généralement acceptables.

```
// Problématique
const city = user.getAddress().getCity().getName()

// Amélioré
const city = user.getCityName()
// (user encapsule l'accès à son adresse)
```

**Questions à poser :** Est-ce qu'on "fouille" dans la structure interne d'un objet ? L'objet pourrait-il exposer directement ce dont on a besoin ?

---

## Règle 6 — Pas d'abréviations

**Principe :** Utiliser des noms complets et descriptifs pour les variables, méthodes et classes.

**Pourquoi :** Les abréviations obligent le lecteur à deviner. Un nom trop long signale souvent que la classe fait trop de choses.

```
// Problématique
const custId = getCustData(usr)

// Amélioré
const customerId = getCustomerData(user)
```

**Questions à poser :** Ce nom est-il immédiatement compréhensible par quelqu'un qui découvre le code ? Y a-t-il une abréviation non évidente ?

---

## Règle 7 — Garder les entités petites

**Principe :**
- Classes : moins de 50 à 150 lignes
- Packages / modules : moins de 10 fichiers
- Méthodes : idéalement moins de 10 lignes

**Pourquoi :** Les petites entités ont une responsabilité unique, sont plus faciles à comprendre, tester et modifier.

**Questions à poser :** Cette classe fait-elle plusieurs choses distinctes ? Peut-on la découper ? Cette méthode est-elle plus longue que nécessaire ?

---

## Règle 8 — Pas plus de 2 variables d'instance par classe

**Principe :** Une classe ne devrait gérer que 1 ou 2 variables membres (attributs d'instance).

**Pourquoi :** Forcer cette limite pousse à décomposer les classes complexes en classes plus ciblées, chacune avec une responsabilité claire.

```
// Problématique
class User {
  name: string
  email: string
  address: string
  phone: string
  birthdate: Date
}

// Amélioré
class User {
  identity: UserIdentity    // contient name, email
  contact: ContactInfo      // contient address, phone
}
```

**Questions à poser :** Cette classe a-t-elle plus de 2 attributs ? Peut-on regrouper certains attributs dans des sous-objets cohérents ?

---

## Règle 9 — Pas de getters/setters

**Principe :** Ne pas exposer les données internes d'un objet via des méthodes `get`/`set`. Dire à l'objet quoi faire, pas lui demander ses données.

**Pourquoi :** Les getters/setters transforment les objets en simples conteneurs de données. On déplace alors la logique métier à l'extérieur de l'objet, là où elle n'appartient pas.

**Principe associé :** "Tell, Don't Ask" — dire à l'objet d'agir, ne pas lui demander son état pour décider à sa place.

```
// Problématique
if (order.getStatus() === 'pending') {
  order.setStatus('confirmed')
}

// Amélioré
order.confirm()
// (l'objet Order gère lui-même sa transition d'état)
```

**Questions à poser :** Est-ce qu'on lit l'état d'un objet pour décider quoi faire avec lui ? Cette logique ne devrait-elle pas être dans l'objet lui-même ?
