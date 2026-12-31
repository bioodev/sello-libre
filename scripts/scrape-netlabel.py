#!/usr/bin/env python3
"""
Script para generar JSON de netlabels desde archive.org
Uso: python scripts/scrape-netlabel.py <collection-id> [output-file]

Ejemplo:
  python scripts/scrape-netlabel.py pueblo-nuevo-netlabel
  python scripts/scrape-netlabel.py textone-netlabel docs/textone.json
"""

import sys
import json
import re
import requests
from urllib.parse import quote
from typing import List, Dict, Any

_BACK = re.compile(r"(back|contra|trasera|rear|reverse)", re.I)
_FRONT = re.compile(r"(cover[-_ ]?front|cover[-_ ]?adelante|front|adelante|portada)", re.I)
_EXCLUDED = re.compile(r"(thumb|spectrogram|__ia_)", re.I)


def pick_front_cover(files: List[Dict[str, Any]], identifier: str) -> str:
    """Portada frontal (misma lógica que src/lib/cover-pick.ts): nunca contraportadas,
    miniaturas ni espectrogramas; solo formatos JPEG/PNG. Devuelve "" si no hay."""
    best_name, best_score = "", -1
    for f in files:
        name = f.get("name", "")
        if (f.get("format") or "").lower() not in ("jpeg", "png"):
            continue
        if _EXCLUDED.search(name) or _BACK.search(name):
            continue
        score = 10
        if _FRONT.search(name):
            score = 100
        elif re.search("cover", name, re.I):
            score = 25 if re.search("complete|completa", name, re.I) else 60
        elif re.sub(r"\.(jpe?g|png)$", "", name.lower()) == identifier.lower():
            score = 30
        score += 5 if f.get("source", "original") == "original" else -8
        if score > best_score or (score == best_score and name < best_name):
            best_name, best_score = name, score
    return best_name if best_score >= 20 else ""


def get_collection_items(collection_id: str) -> List[Dict[str, Any]]:
    """Get all items from an archive.org collection"""
    print(f"🔍 Buscando items en colección: {collection_id}")

    url = "https://archive.org/advancedsearch.php"
    params = {
        "q": f"collection:{collection_id}",
        "fl[]": ["identifier", "title", "creator", "date", "description", "subject", "licenseurl"],
        "rows": 10000,
        "output": "json"
    }

    response = requests.get(url, params=params)
    response.raise_for_status()

    data = response.json()
    items = data["response"]["docs"]

    print(f"✅ Encontrados {len(items)} items")
    return items

def get_item_metadata(identifier: str) -> Dict[str, Any]:
    """Get detailed metadata for a single item"""
    url = f"https://archive.org/metadata/{identifier}"
    response = requests.get(url)
    response.raise_for_status()
    return response.json()

def extract_audio_files(items: List[Dict[str, Any]]) -> List[Dict[str, Any]]:
    """Extract audio files from all items"""
    print(f"\n🎵 Extrayendo archivos de audio...")
    all_audio = []

    for i, item in enumerate(items, 1):
        identifier = item["identifier"]
        print(f"  [{i}/{len(items)}] {identifier}")

        try:
            metadata = get_item_metadata(identifier)
            files = metadata.get("files", [])

            # Filter audio files
            for file in files:
                format_type = file.get("format", "")
                if any(audio_format in format_type.upper() for audio_format in ["MP3", "FLAC", "OGG", "WAV"]):
                    # Try to extract track number from filename
                    filename = file.get("name", "")
                    track_num = "1"

                    # Common patterns: 01-track.mp3, track_01.mp3, pn123_01.mp3
                    import re
                    match = re.search(r'(\d+)', filename)
                    if match:
                        track_num = str(int(match.group(1)))

                    all_audio.append({
                        "identifier": identifier,
                        "filename": filename,
                        "title": file.get("title", filename.replace(".mp3", "").replace("_", " ")),
                        "track": track_num,
                        "downloadUrl": f"https://archive.org/download/{identifier}/{filename}",
                        "length": file.get("length", "0"),
                        "format": format_type,
                        "size": int(file.get("size", 0))
                    })

        except Exception as e:
            print(f"    ⚠️  Error: {e}")
            continue

    print(f"✅ Extraídos {len(all_audio)} archivos de audio")
    return all_audio

def enrich_items(items: List[Dict[str, Any]]) -> List[Dict[str, Any]]:
    """Enrich items with additional metadata"""
    print(f"\n📝 Enriqueciendo metadata...")
    enriched = []

    for i, item in enumerate(items, 1):
        identifier = item["identifier"]
        print(f"  [{i}/{len(items)}] {identifier}")

        try:
            metadata = get_item_metadata(identifier)
            meta = metadata.get("metadata", {})
            files = metadata.get("files", [])

            # Find cover image
            cover_url = ""
            cover_file_url = ""
            cover_name = pick_front_cover(files, identifier)
            if cover_name:
                cover_file_url = f"https://archive.org/download/{identifier}/{quote(cover_name)}"
                cover_url = f"https://archive.org/services/img/{identifier}"

            enriched.append({
                "identifier": identifier,
                "title": item.get("title", meta.get("title", "Unknown")),
                "creator": item.get("creator", meta.get("creator", "Unknown Artist")),
                "date": item.get("date", meta.get("date", "2000-01-01T00:00:00Z")),
                "description": item.get("description", meta.get("description", "")),
                "coverUrl": cover_url,
                "coverFileUrl": cover_file_url,
                "genre": ", ".join(item.get("subject", meta.get("subject", ["Electronic"]))),
                "licenseUrl": item.get("licenseurl", meta.get("licenseurl", "https://creativecommons.org/licenses/by-nc-sa/4.0/"))
            })

        except Exception as e:
            print(f"    ⚠️  Error: {e}")
            # Add minimal data
            enriched.append({
                "identifier": identifier,
                "title": item.get("title", "Unknown"),
                "creator": item.get("creator", "Unknown Artist"),
                "date": item.get("date", "2000-01-01T00:00:00Z"),
                "description": item.get("description", ""),
                "coverUrl": "",
                "coverFileUrl": "",
                "genre": "Electronic",
                "licenseUrl": "https://creativecommons.org/licenses/by-nc-sa/4.0/"
            })

    return enriched

def main():
    if len(sys.argv) < 2:
        print("Uso: python scripts/scrape-netlabel.py <collection-id> [output-file]")
        print("\nEjemplo:")
        print("  python scripts/scrape-netlabel.py pueblo-nuevo-netlabel")
        print("  python scripts/scrape-netlabel.py textone-netlabel docs/textone.json")
        sys.exit(1)

    collection_id = sys.argv[1]
    output_file = sys.argv[2] if len(sys.argv) > 2 else f"docs/{collection_id}_full.json"

    print(f"🚀 Scrapeando netlabel: {collection_id}\n")

    # 1. Get collection items
    items = get_collection_items(collection_id)

    if not items:
        print("❌ No se encontraron items en la colección")
        sys.exit(1)

    # 2. Enrich with metadata
    enriched_items = enrich_items(items)

    # 3. Extract audio files
    audio_files = extract_audio_files(enriched_items)

    # 4. Create output JSON
    output = {
        "totalItems": len(enriched_items),
        "totalAudioFiles": len(audio_files),
        "items": enriched_items,
        "audioFiles": audio_files
    }

    # 5. Save to file
    with open(output_file, "w", encoding="utf-8") as f:
        json.dump(output, f, indent=2, ensure_ascii=False)

    print(f"\n✅ Datos guardados en: {output_file}")
    print(f"📊 Estadísticas:")
    print(f"   Releases: {output['totalItems']}")
    print(f"   Tracks: {output['totalAudioFiles']}")
    print(f"\n🚀 Para importar a producción:")
    print(f"   ./scripts/import-netlabel.sh https://tu-sitio.pages.dev {output_file}")

if __name__ == "__main__":
    main()
