"""Collect public work metadata and image links with resumable Wikidata paging."""
import argparse
import hashlib
import json
import os
from pathlib import Path
import time
import urllib.parse
import urllib.request

CATEGORIES = {
    "screen": ["Q11424", "Q24869", "Q5398426"],
    "album": ["Q482994", "Q208569", "Q209939", "Q222910", "Q169930"],
    "novel": ["Q8261"],
}
USER_AGENT = "GlobalFontIndexReferenceCollector/0.1 (https://github.com/Ethan6287/global-font-index)"

def request(query):
    url = "https://query.wikidata.org/sparql?" + urllib.parse.urlencode({"query": query, "format": "json"})
    last = None
    for attempt in range(3):
        try:
            req = urllib.request.Request(url, headers={"User-Agent": USER_AGENT, "Accept": "application/sparql-results+json"})
            with urllib.request.urlopen(req, timeout=55) as response:
                return json.load(response)["results"]["bindings"]
        except Exception as error:
            last = error
            time.sleep(min(8, (attempt + 1) * 2))
    raise RuntimeError(str(last))

def atomic_json(file, data):
    temporary = file.with_suffix(file.suffix + ".tmp")
    temporary.write_text(json.dumps(data, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    os.replace(temporary, file)

def value(row, name):
    return row.get(name, {}).get("value", "")

def collect(category, target, folder, language=None, require_image=False):
    folder.mkdir(parents=True, exist_ok=True)
    prefix = category + ("-zh" if language == "zh" else "") + ("-images" if require_image else "")
    state_file = folder / (prefix + "-state.json")
    state = json.loads(state_file.read_text()) if state_file.exists() else {"cursor": "", "ids": [], "finished": False}
    signature = {"classes": CATEGORIES[category], "language": language, "requireImage": require_image}
    if state.get("queryConfig") != signature:
        state.update(cursor="", finished=False, queryConfig=signature)
    seen = set(state["ids"])
    while len(seen) < target and not state["finished"]:
        classes = " ".join("wd:" + item for item in CATEGORIES[category])
        cursor = state["cursor"]
        language_filter = """
          VALUES ?originalLanguage { wd:Q7850 wd:Q9192 wd:Q9186 wd:Q727694 }
          ?item (wdt:P364|wdt:P407) ?originalLanguage .
        """ if language == "zh" else ""
        classification = "{ ?item wdt:P31/wdt:P279* ?class } UNION { ?item wdt:P136/wdt:P279* ?class }" if category == "novel" else "?item wdt:P31 ?class ."
        image_filter = "?item wdt:P18 ?referenceImage ." if require_image else ""
        query = """SELECT DISTINCT ?item WHERE {
          VALUES ?class { %s }
          %s %s %s
          FILTER(STR(?item) > "%s")
        } ORDER BY STR(?item) LIMIT %d""" % (classes, classification, language_filter, image_filter, cursor, min(500, target - len(seen)))
        ids = [value(row, "item") for row in request(query)]
        if not ids:
            state["finished"] = True
            atomic_json(state_file, state)
            break
        grouped = {}
        for batch_offset in range(0, len(ids), 80):
            batch = ids[batch_offset:batch_offset + 80]
            values = " ".join("<" + item + ">" for item in batch)
            detail = """SELECT ?item ?zh ?en ?image ?lang ?isbn WHERE {
              VALUES ?item { %s }
              OPTIONAL { ?item rdfs:label ?zh . FILTER(LANG(?zh)="zh") }
              OPTIONAL { ?item rdfs:label ?en . FILTER(LANG(?en)="en") }
              OPTIONAL { ?item wdt:P18 ?image }
              OPTIONAL { ?item %s ?lang }
              OPTIONAL { ?item wdt:P212 ?isbn }
            }""" % (values, "(wdt:P364|wdt:P407)" if category == "screen" else "wdt:P407")
            for row in request(detail):
                entity = value(row, "item")
                qid = entity.rsplit("/", 1)[-1]
                record = grouped.setdefault(entity, {
                    "id": "wd-" + qid, "title": value(row, "zh") or value(row, "en") or qid,
                    "alternate": value(row, "en"), "category": category, "edition": "版本待核实",
                    "language": None, "languageBasis": "wikidata_language_property",
                    "languageIds": [], "tags": [], "typeface": None, "typefaceKey": None,
                    "identification": "pending", "evidenceScope": "work_metadata",
                    "sources": ["https://www.wikidata.org/wiki/" + qid], "images": [], "isbns": [],
                    "assetStatus": "not_imported", "generationStatus": "needs_reference",
                    "styleKey": None, "description": "封面版本与字标待核实。"
                })
                for key, field in [("image", "images"), ("lang", "languageIds"), ("isbn", "isbns")]:
                    text = value(row, key)
                    if text and text not in record[field]:
                        record[field].append(text)
        for record in grouped.values():
            languages = {item.rsplit("/", 1)[-1] for item in record["languageIds"]}
            if languages.intersection({"Q7850", "Q9192", "Q9186", "Q727694"}):
                record["language"] = "中文"
            elif "Q1860" in languages:
                record["language"] = "英文"
            record["imageStatus"] = "linked_work_image_unverified" if record["images"] else "missing"
        digest = hashlib.sha256(ids[0].encode()).hexdigest()[:12]
        atomic_json(folder / (prefix + "-" + digest + ".json"), list(grouped.values()))
        seen.update(ids)
        state.update(cursor=ids[-1], ids=sorted(seen))
        atomic_json(state_file, state)
        print(json.dumps({"category": category, "collected": len(seen), "target": target,
                          "linkedImagesInBatch": sum(bool(record["images"]) for record in grouped.values())}), flush=True)
        time.sleep(1)
    return state

if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--category", choices=CATEGORIES, required=True)
    parser.add_argument("--require-image", action="store_true")
    parser.add_argument("--language", choices=["zh"])
    parser.add_argument("--target", type=int, default=10000)
    parser.add_argument("--folder", type=Path, default=Path(__file__).parent / "collection")
    args = parser.parse_args()
    if not 1 <= args.target <= 100000:
        parser.error("target must be 1–100000")
    collect(args.category, args.target, args.folder, args.language, args.require_image)
