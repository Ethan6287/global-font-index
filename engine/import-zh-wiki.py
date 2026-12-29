"""Join Chinese-language works on Wikidata to actual lead images in the Chinese Wikipedia page_props dump."""
import argparse
import gzip
import importlib.util
import json
from pathlib import Path
import re
from urllib.parse import quote

ROOT=Path(__file__).parent
spec=importlib.util.spec_from_file_location('wd',ROOT/'collect-references.py')
wd=importlib.util.module_from_spec(spec)
spec.loader.exec_module(wd)
PROP=re.compile(rb"\((\d+),'(page_image_free|page_image|wikibase_item)','((?:[^'\\]|\\.)*)',")
CLASSES={'screen':'wd:Q11424 wd:Q5398426 wd:Q24869', 'album':'wd:Q482994 wd:Q208569 wd:Q209939 wd:Q222910', 'novel':'wd:Q8261'}


def entities(category):
    classification='{ ?item wdt:P31/wdt:P279* ?class } UNION { ?item wdt:P136/wdt:P279* ?class }' if category=='novel' else '?item wdt:P31 ?class .'
    query='''SELECT DISTINCT ?item ?title WHERE {
        VALUES ?class { %s } VALUES ?lang {wd:Q7850 wd:Q9192 wd:Q9186 wd:Q727694}
        %s ?item (wdt:P364|wdt:P407) ?lang .
        ?article schema:about ?item; schema:isPartOf <https://zh.wikipedia.org/>; schema:name ?title .
    } LIMIT 50000''' % (CLASSES[category],classification)
    return {r['item']['value'].split('/')[-1]:r['title']['value'] for r in wd.request(query)}


def main(dump):
    folder=ROOT/'collection-zh-wiki'
    folder.mkdir(exist_ok=True)
    for cat in CLASSES:
        wanted=entities(cat)
        batch=[]
        def flush():
            wd.atomic_json(folder/(cat+'-'+batch[0]['id']+'.json'),batch)
            batch.clear()
        count=0
        def emit(props,page):
            nonlocal count
            q=props.get('wikibase_item')
            image=props.get('page_image') or props.get('page_image_free')
            if q not in wanted or not image:return
            batch.append(dict(id='wd-'+q,title=wanted[q],alternate='',category=cat,edition='中文维基百科条目代表图 · 版次待核实',
                sources=['https://www.wikidata.org/wiki/'+q,'https://zh.wikipedia.org/?curid='+page],
                images=['https://zh.wikipedia.org/wiki/Special:FilePath/'+quote(image,safe='')],
                language='中文',languageBasis='wikidata_language_property',imageStatus='article_lead_image',
                typeface=None,typefaceKey=None,tags=[],styleKey=None,identification='pending',evidenceScope='work_metadata',
                assetStatus='not_imported',generationStatus='needs_reference',description='条目代表图，需确认是否包含该版本标题。'))
            count+=1
            if len(batch)>=250:flush()
        previous=None
        props={}
        with gzip.open(dump,'rb') as f:
            for line in f:
                for page,prop,val in PROP.findall(line):
                    if page!=previous:
                        if previous:emit(props,previous.decode())
                        previous=page;props={}
                    props[prop.decode()]=re.sub(rb"\\(.)",rb"\1",val).decode('utf-8')
        if previous:emit(props,previous.decode())
        if batch:flush()
        print(cat,len(wanted),count,flush=True)


if __name__=='__main__':
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument('dump',type=Path)
    main(p.parse_args().dump)
