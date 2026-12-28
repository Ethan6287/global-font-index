"""Import Chinese-text album releases with a catalogued front cover.

Requires duckdb only for the data import. Read four MusicBrainz parquet tables
and the original Cover Art Archive export from the specified local directory.
"""
import argparse
import json
from pathlib import Path
import tarfile
import duckdb


def collect(directory, output):
    def table(name):
        return "read_parquet('" + str(directory / name).replace("'", "''") + "')"
    releases = duckdb.sql(f"""
        select r.id, r.gid, r.name, g.gid from {table('release')} r
        join {table('language')} l on r.language=l.id
        join {table('release_group')} g on g.id=r.release_group
        join {table('release_group_primary_type')} t on t.id=g.type
        where t.name='Album' and l.iso_code_3 in ('cmn','zho','yue','nan','hak','wuu')
        order by r.id
    """).fetchall()
    by_release = {r[0]:r for r in releases}
    art = {}
    fronts = set()
    with tarfile.open(directory / "caa.tar.bz2", "r|bz2") as archive:
        for entry in archive:
            if entry.name == "mbdump/cover_art_archive.cover_art":
                for line in archive.extractfile(entry):
                    key, release, rest = line.split(b'\t', 2)
                    if int(release) in by_release:
                        art[int(key)] = int(release)
            elif entry.name == "mbdump/cover_art_archive.cover_art_type":
                for line in archive.extractfile(entry):
                    key, kind = map(int, line.split(b'\t'))
                    if kind == 1 and key in art:
                        fronts.add(art[key])
    groups = {}
    for release in sorted(fronts):
        _, gid, title, group = by_release[release]
        if group in groups:
            continue
        groups[group] = dict(id=group,title=title,category='album',language='中文',alternate='',
            languageBasis='release_text_language',edition='MusicBrainz 发行版本 '+gid,
            sources=['https://musicbrainz.org/release/'+gid],images=['https://coverartarchive.org/release/'+gid+'/front-500'],
            imageStatus='release_front',typeface=None,typefaceKey=None,tags=[],styleKey=None,
            evidenceScope='cover_metadata',identification='pending',assetStatus='not_imported',generationStatus='needs_reference',
            description='发行版本标注中文，封面档案标注为正面，字标待核实。')
    output.mkdir(exist_ok=True,parents=True)
    rows=list(groups.values())
    for i in range(0,len(rows),250):
        part=output / ('album-'+str(i)+'.json')
        temp=part.with_suffix('.tmp')
        temp.write_text(json.dumps(rows[i:i+250],ensure_ascii=False),encoding='utf-8')
        temp.replace(part)
    print('Chinese-text releases',len(releases),'with front',len(fronts),'distinct groups',len(rows))


if __name__ == '__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('directory',type=Path)
    parser.add_argument('--output',type=Path,default=Path(__file__).parent/'collection-zh-albums')
    args=parser.parse_args()
    collect(args.directory,args.output)
