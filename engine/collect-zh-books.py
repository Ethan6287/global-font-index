"""Collect Chinese fiction catalog entries and item thumbnail links from Internet Archive."""
import json
from pathlib import Path
import re
import time
from urllib.parse import urlencode, quote
from urllib.request import Request, urlopen

QUERY = ('mediatype:texts AND (language:chi OR language:Chinese) AND '
         '(subject:"Chinese fiction" OR subject:"小說" OR subject:"小说" OR subject:fiction) AND imagecount:[1 TO *]')
FOLDER = Path(__file__).parent / "collection-zh-books"


def record(doc):
    item = doc["identifier"]
    subjects = doc.get("subject", [])
    if isinstance(subjects, str):
        subjects = [subjects]
    if any(re.search(r'criticis|study and teaching|bibliograph|graphic novels|comic books|literary history|研究|評論', s, re.I) for s in subjects):
        return
    title = doc.get("title")
    if not isinstance(title, str) or not title.strip():
        return
    source_id = quote(item, safe='')
    return dict(id="ia-" + item, title=title.strip(), alternate="", category="novel", language="中文",
                languageBasis="archive_catalog_language", edition=" · ".join(filter(None,[str(doc.get("year","")),item])),
                sources=["https://archive.org/details/" + source_id], images=["https://archive.org/services/img/" + source_id],
                tags=[], typeface=None, typefaceKey=None, identification="pending", evidenceScope="work_metadata",
                imageStatus="archive_item_thumbnail", assetStatus="not_imported", generationStatus="needs_reference",
                styleKey=None, description="中文小说馆藏缩略图，封面版本与字标待核实。")


def collect():
    FOLDER.mkdir(exist_ok=True)
    cursor = None
    while True:
        params = {"q": QUERY, "fields":"identifier,title,language,subject,year","count":500}
        if cursor:
            params["cursor"] = cursor
        req = Request("https://archive.org/services/search/v1/scrape?" + urlencode(params),
                      headers={"User-Agent":"GlobalFontIndex/0.3 (github.com/Ethan6287/global-font-index)"})
        for attempt in range(4):
            try:
                with urlopen(req, timeout=70) as res:
                    page = json.load(res)
                break
            except OSError:
                if attempt == 3:
                    raise
                time.sleep(2 ** attempt)
        rows = [r for d in page['items'] if (r := record(d))]
        if rows:
            filename = FOLDER / (quote(rows[0]['id'],safe='') + '.json')
            temp = filename.with_suffix('.tmp')
            temp.write_text(json.dumps(rows, ensure_ascii=False),encoding='utf-8')
            temp.replace(filename)
        print(len(rows), flush=True)
        cursor = page.get("cursor")
        if not cursor:
            return
        time.sleep(1)


if __name__ == '__main__':
    collect()
