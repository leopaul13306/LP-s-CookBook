const CACHE_NAME = 'lps-cookbook-v2';

const CORE_ASSETS = [
    './',
    './index.html',
    './recette.html',
    './style.css',
    './script.js',
    './manifest.json',
    './recettes.json',
    './icons/icon-192x192.png',
    './icons/icon-512x512.png'
];

let appData = null;
let recettesFiltrees = [];

async function initApp() {
    // Chargement prioritaire depuis le cache local pour un démarrage instantané,
    // puis synchronisation silencieuse avec recettes.json si disponible
    const cached = localStorage.getItem('recettesData');
    const inlineScript = document.getElementById('recettes-data');

    if (cached) {
        appData = JSON.parse(cached);
    } else if (inlineScript) {
        appData = JSON.parse(inlineScript.textContent);
        localStorage.setItem('recettesData', JSON.stringify(appData));
    }

    try {
        const response = await fetch('./recettes.json');
        if (response.ok) {
            appData = await response.json();
            localStorage.setItem('recettesData', JSON.stringify(appData));
        }
    } catch (e) {
        // Mode hors ligne : on conserve appData chargé depuis localStorage
    }

    if (!appData) return;

    peuplerFiltres(appData);
    attacherEvenements();
    filtrerEtAfficher();
}

function peuplerFiltres(data) {
    const ingSelect = document.getElementById('ingredient-filter');
    const ustSelect = document.getElementById('ustensile-filter');

    const ingredientsUniques = [...new Set(data.ingredients.map((i) => i.nom.trim().toLowerCase()))]
        .sort((a, b) => a.localeCompare(b, 'fr'));

    const ustensilesUniques = [...new Set(data.ustensiles.map((u) => u.nom.trim().toLowerCase()))]
        .sort((a, b) => a.localeCompare(b, 'fr'));

    ingredientsUniques.forEach((nom) => {
        const opt = document.createElement('option');
        opt.value = nom;
        opt.textContent = nom.charAt(0).toUpperCase() + nom.slice(1);
        ingSelect.appendChild(opt);
    });

    ustensilesUniques.forEach((nom) => {
        const opt = document.createElement('option');
        opt.value = nom;
        opt.textContent = nom.charAt(0).toUpperCase() + nom.slice(1);
        ustSelect.appendChild(opt);
    });
}

function convertirDureeEnMinutes(dureeStr) {
    if (!dureeStr) return Infinity;
    const matchHeure = dureeStr.match(/(\d+)\s*h\s*(\d*)/i);
    if (matchHeure) {
        const heures = parseInt(matchHeure[1], 10) || 0;
        const minutes = parseInt(matchHeure[2], 10) || 0;
        return heures * 60 + minutes;
    }
    const matchMin = dureeStr.match(/(\d+)\s*min/i);
    if (matchMin) {
        return parseInt(matchMin[1], 10);
    }
    return Infinity;
}

function filtrerEtAfficher() {
    const search = document.getElementById('search').value.trim().toLowerCase();
    const ingFilter = document.getElementById('ingredient-filter').value;
    const excludeIng = document.getElementById('exclude-ingredient').checked;
    const ustFilter = document.getElementById('ustensile-filter').value;
    const excludeUst = document.getElementById('exclude-ustensile').checked;
    const dureeFilter = document.getElementById('duree-filter').value;
    const typeFilter = document.getElementById('type-filter').value;
    const regimeFilter = document.getElementById('regime-filter').value;

    recettesFiltrees = appData.recettes.filter((recette) => {
        if (search) {
            const matchTitre = recette.titre.toLowerCase().includes(search);
            const matchDesc = (recette.description || '').toLowerCase().includes(search);
            if (!matchTitre && !matchDesc) return false;
        }

        if (ingFilter) {
            const recetteIngs = appData.ingredients
                .filter((i) => i.recette_id === recette.id)
                .map((i) => i.nom.trim().toLowerCase());
            const contient = recetteIngs.includes(ingFilter);
            if (excludeIng ? contient : !contient) return false;
        }

        if (ustFilter) {
            const recetteUsts = appData.ustensiles
                .filter((u) => u.recette_id === recette.id)
                .map((u) => u.nom.trim().toLowerCase());
            const contient = recetteUsts.includes(ustFilter);
            if (excludeUst ? contient : !contient) return false;
        }

        if (dureeFilter) {
            const minutes = convertirDureeEnMinutes(recette.temps_preparation);
            const maxMinutes = parseInt(dureeFilter.replace('<', ''), 10);
            if (minutes >= maxMinutes) return false;
        }

        if (typeFilter && recette.type !== typeFilter) return false;
        if (regimeFilter && recette.regime !== regimeFilter) return false;

        return true;
    });

    afficherListeRecettes(recettesFiltrees);
}

function afficherListeRecettes(recettes) {
    const container = document.getElementById('recettes-list');
    if (recettes.length === 0) {
        container.innerHTML = '<p class="empty-msg">Aucune recette ne correspond à vos critères.</p>';
        return;
    }

    container.innerHTML = recettes.map((recette) => `
        <article class="recette-card" onclick="window.location.href='./recette.html?id=${recette.id}'">
            <img src="./images/${recette.id}.png" alt="${recette.titre}" loading="lazy" onerror="this.style.display='none'">
            <div class="card-body">
                <h2>${recette.titre}</h2>
                <p class="card-meta">
                    <span>⏱ ${recette.temps_preparation || 'N/A'}</span>
                    ${recette.calories_par_personne ? `<span>🔥 ${recette.calories_par_personne} kcal/pers.</span>` : ''}
                    <span class="badge">${recette.regime}</span>
                </p>
                <p class="card-desc">${recette.description || ''}</p>
            </div>
        </article>
    `).join('');
}

async function verifierEtActualiser() {
    const btn = document.getElementById('update-btn');
    const feedback = document.getElementById('update-feedback');

    btn.disabled = true;
    feedback.className = 'update-feedback info';
    feedback.textContent = '🔍 Vérification de la connexion à l\'hébergeur...';

    try {
        // 1. Test réseau direct vers l'hébergeur (contourne le cache navigateur et Service Worker)
        const pingUrl = `./recettes.json?nocache=${Date.now()}`;
        const response = await fetch(pingUrl, { cache: 'no-store' });

        if (!response.ok) {
            throw new Error(`Erreur serveur (${response.status})`);
        }

        feedback.textContent = '⬇️ Hébergeur connecté. Téléchargement des modifications...';

        // 2. Mise à jour des données JSON en localStorage
        const freshData = await response.json();
        localStorage.setItem('recettesData', JSON.stringify(freshData));

        // 3. Vérification d'une nouvelle version du Service Worker lui-même
        if ('serviceWorker' in navigator) {
            const registration = await navigator.serviceWorker.getRegistration();
            if (registration) {
                await registration.update();
            }
        }

        // 4. Actualisation forcée de tous les fichiers et images dans le Cache Storage
        if ('caches' in window) {
            const cache = await caches.open(CACHE_NAME);
            const imageAssets = (freshData.recettes || []).map((r) => `./images/${r.id}.png`);
            const allAssets = [...CORE_ASSETS, ...imageAssets];

            await Promise.allSettled(
                allAssets.map(async (assetUrl) => {
                    const separator = assetUrl.includes('?') ? '&' : '?';
                    const freshResp = await fetch(`${assetUrl}${separator}nocache=${Date.now()}`, {
                        cache: 'no-store'
                    });
                    if (freshResp && freshResp.ok) {
                        await cache.put(assetUrl, freshResp);
                    }
                })
            );
        }

        feedback.className = 'update-feedback success';
        feedback.textContent = '✅ Modifications actualisées ! Rechargement de l\'application...';

        setTimeout(() => {
            window.location.reload();
        }, 900);

    } catch (error) {
        feedback.className = 'update-feedback error';
        feedback.textContent = '❌ Impossible de joindre l\'hébergeur (hors ligne). Vos données actuelles sont conservées.';
        btn.disabled = false;
    }
}

function attacherEvenements() {
    [
        'search',
        'ingredient-filter',
        'exclude-ingredient',
        'ustensile-filter',
        'exclude-ustensile',
        'duree-filter',
        'type-filter',
        'regime-filter'
    ].forEach((id) => {
        const el = document.getElementById(id);
        if (el) {
            el.addEventListener('input', filtrerEtAfficher);
            el.addEventListener('change', filtrerEtAfficher);
        }
    });

    const randomBtn = document.getElementById('random-btn');
    if (randomBtn) {
        randomBtn.addEventListener('click', () => {
            const pool = recettesFiltrees.length > 0 ? recettesFiltrees : appData.recettes;
            const aleatoire = pool[Math.floor(Math.random() * pool.length)];
            if (aleatoire) {
                window.location.href = `./recette.html?id=${aleatoire.id}`;
            }
        });
    }
}

document.addEventListener('DOMContentLoaded', initApp);