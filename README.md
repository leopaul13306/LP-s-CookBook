# 🍳 LP's Cookbook

Application web progressive (PWA) de recettes de cuisine, conçue pour être rapide, installable sur mobile et **100 % fonctionnelle hors ligne**.

## ✨ Fonctionnalités

- **Recherche instantanée** par titre ou mots-clés de description.
- **Filtres combinables** :
  - Par ingrédient (avec option **Exclure** pour écarter un allergène ou un aliment non désiré).
  - Par ustensile (avec option **Exclure**).
  - Par temps de préparation (`< 30 min`, `< 45 min`, `< 1h`).
  - Par type (`Plat`, `Dessert`) et par régime (`Viande`, `Poisson`, `Végétarien`).
- **Sélecteur de portions dynamique** : ajustement automatique des quantités d'ingrédients et des calories de 1 à 12 personnes.
- **Mode aléatoire** (`🎲 Plat aléatoire`) tenant compte des filtres actifs.
- **Mode hors ligne complet (PWA)** : mise en cache automatique des pages, des données JSON et des illustrations via un *Service Worker*.

## 📁 Structure du projet

```text
lps-cookbook/
├── index.html          # Page d'accueil, barre de recherche et filtres
├── recette.html        # Fiche détaillée d'une recette et calculateur de portions
├── style.css           # Feuille de styles responsive
├── script.js           # Logique de filtrage, recherche et rendu des cartes
├── sw.js               # Service Worker pour le pré-cache et le mode hors ligne
├── manifest.json       # Configuration PWA (installation sur écran d'accueil)
├── recettes.json       # Base de données des recettes, ingrédients, ustensiles et étapes
├── icons/              # Icônes de l'application (192x192 et 512x512)
└── images/             # Illustrations des recettes nommées par ID (1.png, 2.png, ...)