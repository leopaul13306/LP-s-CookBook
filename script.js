// Variables globales UNIQUES
let data;
let jsonScript;

// Fonction pour initialiser les données
function initData() {
    jsonScript = document.getElementById('recettes-data');
    if (jsonScript) {
        // On est sur index.html : charger depuis la balise
        data = JSON.parse(jsonScript.textContent);
        localStorage.setItem('recettesData', JSON.stringify(data));
    } else {
        // On est sur recette.html : charger depuis localStorage
        const storedData = localStorage.getItem('recettesData');
        if (!storedData) {
            alert("Erreur : Ouvre d'abord index.html pour charger les données.");
            window.location.href = "index.html";
            return false;
        }
        data = JSON.parse(storedData);
    }
    return true;
}

// Initialiser au chargement
document.addEventListener('DOMContentLoaded', () => {
    if (initData()) {
        chargerFiltres();
        afficherRecettes();
        setupEventListeners();
    }
});

function chargerFiltres() {
    if (!data) return;
    const ingredients = [...new Set(
        data.cuisine.filter(item => item.type === 'ingrédient').map(item => item.nom)
    )].sort();
    const ustensiles = [...new Set(
        data.cuisine.filter(item => item.type === 'ustensile').map(item => item.nom)
    )].sort();

    document.getElementById('ingredient-filter').innerHTML =
        '<option value="">Filtrer par ingrédient...</option>' +
        ingredients.map(ing => `<option value="${ing}">${ing}</option>`).join('');
    document.getElementById('ustensile-filter').innerHTML =
        '<option value="">Filtrer par ustensile...</option>' +
        ustensiles.map(ust => `<option value="${ust}">${ust}</option>`).join('');
}

function parseDuree(dureeStr) {
    if (!dureeStr) return 0;
    if (dureeStr.includes('h')) {
        const parts = dureeStr.split('h');
        const heures = parseInt(parts[0]) || 0;
        const minutes = parseInt(parts[1]) || 0;
        return heures * 60 + minutes;
    } else if (dureeStr.includes('min')) {
        return parseInt(dureeStr) || 0;
    }
    return 0;
}

function afficherRecettes() {
    if (!data) return;

    // Récupérer les valeurs des filtres
    const recherche = document.getElementById('search').value.toLowerCase();
    const ingredient = document.getElementById('ingredient-filter').value;
    const excludeIngredient = document.getElementById('exclude-ingredient').checked;
    const ustensile = document.getElementById('ustensile-filter').value;
    const excludeUstensile = document.getElementById('exclude-ustensile').checked;
    const duree = document.getElementById('duree-filter').value;
    const type = document.getElementById('type-filter').value;
    const regime = document.getElementById('regime-filter').value;

    let recettesFiltrees = data.recettes;

    // Filtre par recherche (titre/description)
    if (recherche) {
        recettesFiltrees = recettesFiltrees.filter(r =>
            r.titre.toLowerCase().includes(recherche) ||
            (r.description && r.description.toLowerCase().includes(recherche))
        );
    }

    // Filtre par ingrédient (inclusif ou exclusif)
    if (ingredient) {
        const recettesAvecIngredient = data.ingredients
            .filter(i => i.nom === ingredient)
            .map(i => i.recette_id);
        recettesFiltrees = recettesFiltrees.filter(r =>
            excludeIngredient ?
                !recettesAvecIngredient.includes(r.id) :  // Exclure
                recettesAvecIngredient.includes(r.id)    // Inclure
        );
    }

    // Filtre par ustensile (inclusif ou exclusif)
    if (ustensile) {
        const recettesAvecUstensile = data.ustensiles
            .filter(u => u.nom === ustensile)
            .map(u => u.recette_id);
        recettesFiltrees = recettesFiltrees.filter(r =>
            excludeUstensile ?
                !recettesAvecUstensile.includes(r.id) :  // Exclure
                recettesAvecUstensile.includes(r.id)    // Inclure
        );
    }

    // Filtre par durée
    if (duree) {
        recettesFiltrees = recettesFiltrees.filter(r => {
            if (!r.temps_preparation) return false;
            const dureeMin = parseDuree(r.temps_preparation);
            if (duree === '<30') return dureeMin <= 30;
            if (duree === '<45') return dureeMin <= 45;
            if (duree === '<60') return dureeMin <= 60;
            return true;
        });
    }

	// Filtre par type et régime
    if (type) {
        recettesFiltrees = recettesFiltrees.filter(r => r.type === type);
    }
    if (regime) {
        recettesFiltrees = recettesFiltrees.filter(r => r.regime === regime);
    }

    // Afficher les recettes
    const listElement = document.getElementById('recettes-list');
    listElement.innerHTML = recettesFiltrees.length === 0 ?
        '<p>Aucune recette trouvée.</p>' :
        recettesFiltrees.map(recette => `
            <div class="recette">
                <h2 class="recette-titre" data-id="${recette.id}">${recette.titre}</h2>
                ${recette.description ? `<p>${recette.description}</p>` : ''}
                ${recette.calories_par_personne ? `<p>🔥 ${recette.calories_par_personne} kcal/pers.</p>` : ''}
                ${recette.image_path ? `<img src="${recette.image_path}" alt="${recette.titre}" style="max-width: 100%;">` : ''}
                <a href="recette.html?id=${recette.id}">Voir la recette →</a>
            </div>
        `).join('');

    // Ajouter un écouteur pour cliquer sur le titre
    document.querySelectorAll('.recette-titre').forEach(titre => {
        titre.addEventListener('click', () => {
            window.location.href = `recette.html?id=${titre.getAttribute('data-id')}`;
        });
    });
}

function platAleatoire() {
    if (!data || data.recettes.length === 0) {
        alert("Aucune recette disponible.");
        return;
    }
    const randomIndex = Math.floor(Math.random() * data.recettes.length);
    window.location.href = `recette.html?id=${data.recettes[randomIndex].id}`;
}

function setupEventListeners() {
    document.getElementById('search').addEventListener('input', afficherRecettes);
    document.getElementById('ingredient-filter').addEventListener('change', afficherRecettes);
    document.getElementById('ustensile-filter').addEventListener('change', afficherRecettes);
    document.getElementById('random-btn').addEventListener('click', platAleatoire);
	document.getElementById('duree-filter').addEventListener('change', afficherRecettes);
    document.getElementById('exclude-ingredient').addEventListener('change', afficherRecettes);
    document.getElementById('exclude-ustensile').addEventListener('change', afficherRecettes);
	document.getElementById('type-filter').addEventListener('change', afficherRecettes);
    document.getElementById('regime-filter').addEventListener('change', afficherRecettes);
}

// Initialiser
document.addEventListener('DOMContentLoaded', () => {
    chargerFiltres();
    afficherRecettes();
    setupEventListeners();
});