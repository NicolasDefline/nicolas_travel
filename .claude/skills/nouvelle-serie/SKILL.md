---
name: nouvelle-serie
description: Démarre une nouvelle grosse série de modifications du site sur une branche propre, tirée de main à jour. À utiliser dès que l'utilisateur annonce une nouvelle série / un nouveau batch de modifications (« nouvelle série », « nouveau batch », « on attaque une nouvelle série de modifs », « je veux faire une grosse série de changements sur… »), ou tape /nouvelle-serie.
---

# Nouvelle série de modifications

Chaque grosse série de modifications du site part d'une branche neuve, créée depuis `main` à jour. Suis ces étapes dans l'ordre.

## 1. Demander le type de modifications

Si l'utilisateur ne l'a pas déjà dit, demande-lui (avec AskUserQuestion si disponible) quel type de modifications il veut faire. Exemples d'options :

- Nouveau voyage / nouvelle page de destination
- Amélioration de voyages existants (passés ou à venir)
- Nouvel outil ou page de liste (footer)
- Design / mise en page de tout le site

Demande aussi, en une phrase, le sujet précis de la série (par ex. « GR20 », « voyages passés », « cartes ») : il sert à nommer la branche.

## 2. Vérifier l'état du dépôt

Lance `git status --short` et `git branch --show-current`.

- S'il y a des modifications non commitées, **ne bascule pas de branche** : montre-les à l'utilisateur et demande s'il faut les committer sur la branche actuelle, les mettre de côté (`git stash`) ou les abandonner. N'abandonne jamais de changements sans son accord explicite.
- Si la branche actuelle a des commits non poussés, signale-le avant de continuer.

## 3. Repartir de main à jour

```bash
git checkout main
git pull origin main
```

Si le pull échoue (conflit, pas de réseau), arrête-toi et explique le problème.

## 4. Créer la branche de la série

Nom de branche : en minuscules, mots séparés par `_`, sans accents ni espaces, qui commence par un verbe décrivant la série. Exemples dans ce dépôt : `add_gr54_gr52_gr58`, `add_map_scotland`, `improve_past_travels`, `fix_deployment`.

- `add_…` pour ajouter (voyage, page, outil)
- `improve_…` pour améliorer l'existant
- `fix_…` pour corriger

Vérifie que le nom n'existe pas déjà (`git branch -a --list '*<nom>*'`), puis :

```bash
git checkout -b <nom_de_branche>
```

## 5. Confirmer

Dis à l'utilisateur en une ou deux lignes : la branche créée, le commit de `main` dont elle part (`git log --oneline -1`), et demande par quoi il veut commencer.

## Pendant la série

- Ne committe et ne pousse que quand l'utilisateur le demande.
- Une fois la PR de la série mergée, la prochaine série repasse par cette skill (nouvelle branche depuis `main`), sans réutiliser l'ancienne branche.
