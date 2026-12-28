"""Stream edition metadata from an Open Library works dump or MusicBrainz release dump.

Only persist title metadata, source IDs and cover locators. Stop after the requested
number of distinct source works with covers. Reruns reuse completed batches.
"""
import argparse
import gzip
import json
from pathlib import Path
import re
import tarfile
import urllib.request
from uuid import UUID


def novel(row):
    cover = next((i for i in row.get("covers", []) if isinstance(i, int) and i > 0), None)
    key = row.get("key", "")
    subjects = [s.casefold() for s in row.get("subjects", []) if isinstance(s, str)]
    if not cover or not re.fullmatch(r"/works/OL\d+W", key):
        return
    if not any(re.search(r"\bnovels?\b|小说|小說|^roman$|^novelas?$", s) for s in subjects):
        return
    if any(re.search(r"critic|study and teaching|graphic novel|history and|bibliograph|critique|criticism|研究|评论|評論", s) for s in subjects):
        return
    return dict(id=key.split("/")[-1], images=[f"https://covers.openlibrary.org/b/id/{cover}-L.jpg?default=false"],
                sources=["https://openlibrary.org" + key], edition=f"Open Library 封面 {cover} · 版次待核实",
                imageStatus="catalog_cover", language=None, languageBasis="unreviewed")


def album(row):
    group = row.get("release-group", {})
    art = row.get("cover-art-archive", {})
    if group.get("primary-type") != "Album" or not art.get("front") or art.get("darkened"):
        return
    group_id, release_id = str(UUID(group["id"])), str(UUID(row["id"]))
    lang = (row.get("text-representation") or {}).get("language")
    artist = "".join(a.get("name", "") + a.get("joinphrase", "") for a in row.get("artist-credit", []))
    return dict(id=group_id, images=[f"https://coverartarchive.org/release/{release_id}/front-500"],
                sources=["https://musicbrainz.org/release/" + release_id],
                edition=" · ".join(filter(None, [artist, row.get("date"), row.get("country"), release_id])),
                imageStatus="release_front", language="中文" if lang in {"zho","cmn","yue","chi","nan"} else
                "英文" if lang == "eng" else None, languageBasis="release_text_language")


def records(stream, category):
    if category == "novel":
        with gzip.GzipFile(fileobj=stream) as data:
            for line in data:
                yield json.loads(line.split(b"\t", 4)[4])
    else:
        with tarfile.open(fileobj=stream, mode="r|xz") as archive:
            for member in archive:
                if member.name == "mbdump/release":
                    yield from map(json.loads, archive.extractfile(member))
                    return
            raise ValueError("release table missing")


def collect(category, url, folder, target):
    folder.mkdir(exist_ok=True, parents=True)
    seen = set()
    for file in folder.glob(category + "-*.json"):
        seen.update(row["id"] for row in json.loads(file.read_text()))
    if len(seen) >= target:
        return
    batch = []
    def save():
        file = folder / (category + "-" + batch[0]["id"] + ".json")
        temp = file.with_suffix(".tmp")
        temp.write_text(json.dumps(batch, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
        temp.replace(file)
        batch.clear()
        print(category, len(seen), flush=True)
    request = urllib.request.Request(url, headers={"User-Agent":"GlobalFontIndex/0.3 (github.com/Ethan6287/global-font-index)"})
    with urllib.request.urlopen(request, timeout=120) as stream:
        for row in records(stream, category):
            record = (novel if category == "novel" else album)(row)
            if not record or record["id"] in seen or not row.get("title","").strip():
                continue
            seen.add(record["id"])
            batch.append(dict(record, category=category, title=row["title"].strip(), alternate="", tags=[],
                              identification="pending", evidenceScope="cover_metadata", typeface=None,
                              typefaceKey=None, styleKey=None, assetStatus="not_imported", generationStatus="needs_reference",
                              description="封面目录已提供图片关联，字标位置及字族待核实。"))
            if len(batch) >= 250 or len(seen) >= target:
                save()
            if len(seen) >= target:
                break
        if batch:
            save()


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("category", choices=["novel", "album"])
    parser.add_argument("url", help="Pinned public dump URL")
    parser.add_argument("--target", type=int, default=10000)
    parser.add_argument("--folder", type=Path, default=Path(__file__).parent / "collection-covers")
    args = parser.parse_args()
    collect(args.category, args.url, args.folder, args.target)
