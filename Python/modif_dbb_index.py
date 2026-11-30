import json
import sqlite3
import time
from pathlib import Path
import re

def convertir_db_en_json(db_path="recettes.db", json_path="recettes.json"):
    """Convertit la base SQLite en JSON pour une utilisation hors ligne."""
    conn = sqlite3.connect(db_path)
    cursor = conn.cursor()

    # Récupérer toutes les données
    def table_to_dict(table_name):
        cursor.execute(f"SELECT * FROM {table_name}")
        columns = [col[0] for col in cursor.description]
        return [dict(zip(columns, row)) for row in cursor.fetchall()]

    # Extraire toutes les tables
    data = {
        "recettes": table_to_dict("recettes"),
        "ingredients": table_to_dict("ingredients"),
        "ustensiles": table_to_dict("ustensiles"),
        "instructions": table_to_dict("instructions"),
        "cuisine": table_to_dict("cuisine")
    }

    # Sauvegarder en JSON
    with open(json_path, "w", encoding="utf-8") as f:
        json.dump(data, f, ensure_ascii=False, indent=2)

    conn.close()
    print(f"✅ Base convertie en JSON: {json_path}")

# Exécuter la conversion
if __name__ == "__main__":
    convertir_db_en_json()

def maj_index_html(json_path="recettes.json", html_path="index.html"):
  """Met à jour uniquement le bloc JSON dans index.html sans écraser la structure."""
  data = json.loads(Path(json_path).read_text(encoding="utf-8"))
  html = Path(html_path).read_text(encoding="utf-8")

  # Échappe "</" pour éviter qu'une description de recette ne ferme prématurément la balise <script>
  json_str = json.dumps(data, ensure_ascii=False, indent=4).replace("</", "<\\/")
  bloc_json = (
      '<script type="application/json" id="recettes-data">\n'
      f"{json_str}\n"
      "    </script>"
  )

  pattern = re.compile(
      r'<script\s+type="application/json"\s+id="recettes-data"[^>]*>.*?</script>',
      re.DOTALL,
  )

  if pattern.search(html):
    # Utilisation d'une lambda pour éviter que re.sub n'interprète les "\n" ou "\u" du JSON
    html_mis_a_jour = pattern.sub(lambda _: bloc_json, html, count=1)
  elif '<script src="./script.js"></script>' in html:
    html_mis_a_jour = html.replace(
        '<script src="./script.js"></script>',
        f'{bloc_json}\n    <script src="./script.js"></script>',
        1,
    )
  else:
    raise ValueError(
        "Balise #recettes-data ou script.js introuvable dans index.html."
    )

  Path(html_path).write_text(html_mis_a_jour, encoding="utf-8")
  print(f"✅ Données JSON mises à jour dans {html_path} !")

time.sleep(0.5)

if __name__ == "__main__":
    maj_index_html()