"""Local searchable catalog. Source snapshots and demo records stay distinct."""
import gzip
import json
import re
import unicodedata
from pathlib import Path

SNAPSHOT = Path(__file__).resolve().parents[1] / 'catalog' / 'pharma-index.json.gz'
TRANSLITERATION = str.maketrans({'ə': 'e', 'ı': 'i', 'ş': 's', 'ç': 'c', 'ğ': 'g', 'ö': 'o', 'ü': 'u'})

def normalize(value):
    value = str(value or '').casefold().translate(TRANSLITERATION)
    return ''.join(c for c in unicodedata.normalize('NFKD', value) if not unicodedata.combining(c))

def setup(con):
    con.executescript('''
        CREATE TABLE IF NOT EXISTS catalog_index(
            drug_id TEXT PRIMARY KEY, search_text TEXT NOT NULL, name_key TEXT NOT NULL,
            form_key TEXT NOT NULL, source TEXT NOT NULL
        );
        CREATE INDEX IF NOT EXISTS catalog_source ON catalog_index(source,name_key);
        CREATE TABLE IF NOT EXISTS catalog_meta(key TEXT PRIMARY KEY, data TEXT NOT NULL);
    ''')

def index_record(con, item):
    text = ' '.join(str(item.get(key) or '') for key in (
        'name', 'substance', 'atc', 'manufacturer', 'registration_number', 'form', 'source_id'
    ))
    con.execute('INSERT OR REPLACE INTO catalog_index VALUES(?,?,?,?,?)', (
        item['id'], normalize(text), normalize(item['name']), normalize(item.get('form')),
        item.get('source', 'demo')
    ))

def save_record(con, item):
    con.execute('INSERT INTO drugs VALUES(?,?) ON CONFLICT(id) DO UPDATE SET data=excluded.data',
                (item['id'], json.dumps(item, ensure_ascii=False)))
    index_record(con, item)

def seed_snapshot(con):
    if not SNAPSHOT.exists():
        return
    with gzip.open(SNAPSHOT, 'rt', encoding='utf-8') as stream:
        snapshot = json.load(stream)
    for item in snapshot['items']:
        if con.execute('INSERT OR IGNORE INTO drugs VALUES(?,?)',
                       (item['id'], json.dumps(item, ensure_ascii=False))).rowcount:
            index_record(con, item)
    con.execute('INSERT OR IGNORE INTO catalog_meta VALUES(?,?)', ('pharma.az', json.dumps(snapshot['meta'])))
    source = {'id':'PHARMA-AZ','name':'pharma.az · AEM','type':'Dərman kataloqu','status':'İdxal edilib',
              'detail':f"{len(snapshot['items'])} açıq kataloq qeydi. Mənbə: https://pharma.az/"}
    con.execute('INSERT OR IGNORE INTO resources VALUES(?,?,?)', ('sources',source['id'],json.dumps(source,ensure_ascii=False)))

def repair_index(con):
    for row in con.execute('SELECT d.id,d.data FROM drugs d LEFT JOIN catalog_index c ON c.drug_id=d.id WHERE c.drug_id IS NULL').fetchall():
        index_record(con, json.loads(row['data']))

def search(con, q='', form='', offset=0, limit=30, include_demo=False):
    real_count = con.execute("SELECT COUNT(*) FROM catalog_index WHERE source='pharma.az'").fetchone()[0]
    conditions, params = [], []
    if real_count and not include_demo:
        conditions.append("c.source != 'demo'")
    for token in normalize(q).split():
        conditions.append("c.search_text LIKE ? ESCAPE '\\'")
        params.append('%' + token.replace('\\', '\\\\').replace('%', '\\%').replace('_', '\\_') + '%')
    if form:
        conditions.append("c.form_key LIKE ?")
        params.append('%' + normalize(form) + '%')
    where = ' WHERE ' + ' AND '.join(conditions) if conditions else ''
    total = con.execute('SELECT COUNT(*) FROM catalog_index c' + where, params).fetchone()[0]
    rows = con.execute('SELECT d.data FROM catalog_index c JOIN drugs d ON d.id=c.drug_id' + where +
                       ' ORDER BY CASE WHEN c.name_key=? THEN 0 WHEN c.name_key LIKE ? THEN 1 ELSE 2 END,c.name_key,c.drug_id LIMIT ? OFFSET ?',
                       [*params, normalize(q), normalize(q) + '%', limit, offset]).fetchall()
    return {'items': [json.loads(r['data']) for r in rows], 'total': total, 'offset': offset, 'limit': limit,
            'source': 'pharma.az' if real_count else 'demo'}

def summary(con):
    counts = con.execute("SELECT COUNT(*),SUM(CASE WHEN json_extract(data,'$.detail_loaded')=1 THEN 1 ELSE 0 END) FROM drugs WHERE json_extract(data,'$.source')='pharma.az'").fetchone()
    row = con.execute("SELECT data FROM catalog_meta WHERE key='pharma.az'").fetchone()
    return {'total': counts[0], 'detailed': counts[1] or 0, 'source': 'pharma.az' if counts[0] else 'demo',
            'source_url': 'https://pharma.az/', 'import': json.loads(row['data']) if row else None}
