import sqlite3
import os
import requests
from ddgs import DDGS  # ✅ Correction ici

def telecharger_images_recettes(db_path, output_dir, start_id=1, end_id=48):
    os.makedirs(output_dir, exist_ok=True)
    conn = sqlite3.connect(db_path)
    cursor = conn.cursor()

    for recette_id in range(start_id, end_id + 1):
        cursor.execute("SELECT titre FROM recettes WHERE id = ?", (recette_id,))
        result = cursor.fetchone()
        if not result:
            print(f"⚠️ Recette ID {recette_id} introuvable")
            continue

        titre = result[0].strip()
        if not titre:
            print(f"⚠️ Recette ID {recette_id} n'a pas de titre")
            continue

        query = f"quitoque {titre}"
        print(f"🔍 Recherche d'image pour: '{query}' (ID: {recette_id})")

        try:
            # ✅ Utilisation de ddg() au lieu de ddg_images()
            results = DDGS().images(query, max_results=1, region='fr-fr', safesearch='off')
            if not results:
                print(f"❌ Aucune image trouvée pour ID {recette_id}")
                continue

            # Récupérer l'URL de l'image (structure différente)
            image_url = results[0]['image'] if 'image' in results[0] else results[0]['thumbnail']

            response = requests.get(image_url, stream=True, timeout=10, headers={'User-Agent': 'Mozilla/5.0'})
            if response.status_code != 200:
                print(f"❌ Échec du téléchargement pour ID {recette_id} (HTTP {response.status_code})")
                continue

            content_type = response.headers.get('content-type', '')
            if 'image/' not in content_type:
                print(f"⚠️ Le fichier pour ID {recette_id} n'est pas une image")
                continue

            output_path = os.path.join(output_dir, f"{recette_id}.png")
            with open(output_path, 'wb') as f:
                for chunk in response.iter_content(1024):
                    f.write(chunk)
            print(f"✅ Image sauvegardée: {output_path}")

        except Exception as e:
            print(f"❌ Erreur pour ID {recette_id}: {str(e)}")

    conn.close()
    print("🎉 Téléchargement terminé!")

if __name__ == "__main__":
    DB_PATH = "D:/Projets/LP's Cooking Book/recettes.db"
    OUTPUT_DIR = "D:/Projets/LP's Cooking Book/site/images"
    telecharger_images_recettes(DB_PATH, OUTPUT_DIR)