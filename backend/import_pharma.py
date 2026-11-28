"""Usage: .venv/Scripts/python import_pharma.py [--details 30] [--refresh]."""
import argparse
import gzip
import hashlib
import json
import string
import sys
import time
from datetime import datetime, timezone
from pathlib import Path

import httpx
from dotenv import load_dotenv
from app import catalog, pharma

load_dotenv(Path(__file__).resolve().parent / '.env')
from app.main import audit, db, initialize

ALPHABET = string.ascii_lowercase + 'əıöüçşğ' + string.digits + 'абвгдеёжзийклмнопрстуфхцчшщэюя'
CACHE = Path(__file__).resolve().parent / 'data' / 'pharma-cache'

def run(args):
    initialize()
    CACHE.mkdir(parents=True, exist_ok=True)
    collected, failures, completed = {}, [], []
    with httpx.Client(timeout=60, headers={'User-Agent': pharma.USER_AGENT}, follow_redirects=False) as client:
        for letter in dict.fromkeys(ALPHABET):
            cache = CACHE / ('search-' + hashlib.sha256(letter.encode()).hexdigest()[:12] + '.html')
            try:
                if cache.exists() and time.time()-cache.stat().st_mtime<86400 and not args.refresh:
                    html = cache.read_text(encoding='utf-8')
                else:
                    response = client.get(pharma.BASE + '/medicines/', params={'title': letter, 'form': 'medicines'})
                    response.raise_for_status()
                    html = response.text
                    if 'master-' not in html:
                        raise ValueError('Unrecognized search response')
                    cache.write_text(html, encoding='utf-8')
                    time.sleep(args.delay)
                records = pharma.parse_listing(html)
                fetched_at=datetime.fromtimestamp(cache.stat().st_mtime,timezone.utc).isoformat()
                for record in records: record['imported_at']=fetched_at
                collected.update({r['id']: r for r in records})
                completed.append(letter)
                print(f'Query {letter!r}: {len(records)} rows; unique {len(collected)}', flush=True)
            except Exception as exc:
                failures.append({'query': letter, 'error': str(exc)})
                print(f'Query {letter!r} FAILED: {exc}', flush=True)
        if not collected:
            raise RuntimeError('No source records found. Database has not been changed.')
        # The explicitly supplied medicine is always fetched and verified.
        ids = ['395335'] + [r['source_id'] for r in sorted(collected.values(), key=lambda r:r['name'])[:args.details]]
        for sid in dict.fromkeys(ids):
            try:
                cache = CACHE / f'detail-{sid}.html'
                if cache.exists() and time.time()-cache.stat().st_mtime<86400 and not args.refresh:
                    html = cache.read_text(encoding='utf-8')
                else:
                    response = client.get(pharma.source_url(sid)); response.raise_for_status()
                    html = response.text; cache.write_text(html, encoding='utf-8'); time.sleep(args.delay)
                item = pharma.parse_detail(html, sid)
                item['imported_at']=datetime.fromtimestamp(cache.stat().st_mtime,timezone.utc).isoformat()
                collected[item['id']] = item
            except Exception as exc:
                failures.append({'source_id': sid, 'error': str(exc)})
        meta = {'source_url': pharma.BASE, 'imported_at': pharma.timestamp(), 'records': len(collected),
                'queries_completed': completed, 'failures': failures,
                'method': 'Public search index; full fields fetched and cached when a medicine is opened.'}
        with db() as con:
            for item in collected.values():
                existing = con.execute('SELECT data FROM drugs WHERE id=?', (item['id'],)).fetchone()
                if existing:
                    previous = json.loads(existing['data'])
                    if previous.get('detail_loaded') and not item['detail_loaded']:
                        # Index refresh never discards previously verified detailed fields.
                        item = {**previous, 'name': item['name'], 'manufacturer': item['manufacturer']}
                catalog.save_record(con, item)
            con.execute('INSERT OR REPLACE INTO catalog_meta VALUES(?,?)', ('pharma.az', json.dumps(meta,ensure_ascii=False)))
            source = {'id':'PHARMA-AZ','name':'pharma.az · AEM','type':'Dərman kataloqu','status':'İdxal edilib',
                      'detail':f"{len(collected)} açıq kataloq qeydi. Son idxal: {meta['imported_at']}. Avtomatik rəsmi əməkdaşlıq iddiası yoxdur."}
            con.execute('INSERT OR REPLACE INTO resources VALUES(?,?,?)', ('sources',source['id'],json.dumps(source,ensure_ascii=False)))
            audit(con, 'catalog-import', 'pharma.az kataloq idxalı', str(len(collected)))
        catalog.SNAPSHOT.parent.mkdir(parents=True, exist_ok=True)
        with gzip.open(catalog.SNAPSHOT, 'wt', encoding='utf-8') as stream:
            json.dump({'meta': meta, 'items': list(collected.values())}, stream, ensure_ascii=False, separators=(',',':'))
        print(json.dumps(meta, ensure_ascii=False, indent=2), flush=True)
        if failures:
            print('Some source requests failed; rerun to resume cached queries.', file=sys.stderr)

if __name__ == '__main__':
    sys.stdout.reconfigure(encoding='utf-8')
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--details', type=int, default=20, help='Additional source profiles to prefetch; all indexed medicines remain searchable')
    parser.add_argument('--delay', type=float, default=.25, help='Minimum pause after each source request')
    parser.add_argument('--refresh', action='store_true', help='Refresh source responses rather than resume the cache')
    run(parser.parse_args())
