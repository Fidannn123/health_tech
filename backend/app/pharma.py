"""Read only public pharma.az catalog pages; never infer missing medical facts."""
import asyncio
import hashlib
import re
from datetime import datetime, timezone
from urllib.parse import urljoin, urlparse

import httpx
from bs4 import BeautifulSoup

BASE = 'https://pharma.az'
USER_AGENT = 'MEDSAFE-Catalog/1.0 (public medicine catalog; read-only)'
LIMITER = asyncio.Semaphore(2)
INFLIGHT = {}

def timestamp():
    return datetime.now(timezone.utc).isoformat()

def text(node):
    return ' '.join(node.get_text(' ', strip=True).split()) if node else ''

def source_url(source_id):
    if not re.fullmatch(r'\d{1,12}', str(source_id)):
        raise ValueError('Invalid pharma.az medicine identifier')
    return f'{BASE}/medicines/?id={source_id}'

def safe_source_link(href):
    url = urljoin(BASE, href or '')
    parsed = urlparse(url)
    return url if parsed.scheme == 'https' and parsed.hostname == 'pharma.az' else None

def parse_listing(html):
    soup = BeautifulSoup(html, 'html.parser')
    records = {}
    for row in soup.select('table tbody tr'):
        cells = row.find_all('td', recursive=False)
        link = row.select_one('a[href*="/medicines/?id="]')
        match = re.search(r'[?&]id=(\d+)', link.get('href', '')) if link else None
        if not match or len(cells) < 3:
            continue
        sid, name = match[1], text(cells[1])
        if not name:
            continue
        records[sid] = {
            'id': 'pharma-' + sid, 'source_id': sid, 'name': name,
            'manufacturer': text(cells[2]), 'source': 'pharma.az',
            'source_name': 'Analitik Ekspertiza Mərkəzi · pharma.az', 'source_url': source_url(sid),
            'substance': '', 'form': '', 'route': '', 'atc': '', 'category': 'Dərman kataloqu',
            'revision': None, 'status': 'pharma.az', 'detail_loaded': False, 'imported_at': timestamp(),
        }
    return list(records.values())

def parse_detail(html, source_id):
    soup = BeautifulSoup(html, 'html.parser')
    title = text(soup.select_one('.master-heading h1'))
    fields = {text(node.select_one('.master-key')): text(node.select_one('.master-value'))
              for node in soup.select('.master-detail')}
    if not title or 'BPA' not in fields or not fields.get('Qeydiyyat vəsiqəsinin nömrəsi'):
        raise ValueError('pharma.az medicine page has no verifiable registration fields')
    leaflet = None
    for node in soup.select('.master-detail'):
        if text(node.select_one('.master-key')) == 'İçlik vərəqi':
            link = node.select_one('.master-value a[href]')
            leaflet = safe_source_link(link['href']) if link else None
    return {
        'id': 'pharma-' + str(source_id), 'source_id': str(source_id), 'name': title,
        'source': 'pharma.az', 'source_name': 'Analitik Ekspertiza Mərkəzi · pharma.az',
        'source_url': source_url(source_id), 'source_fields': fields,
        'source_sha256': hashlib.sha256(html.encode()).hexdigest(),
        'substance': fields.get('BPA', ''), 'form': fields.get('Buraxılış forması və qablaşdırma', ''),
        'route': '', 'atc': fields.get('ATC', ''), 'category': 'Dərman kataloqu', 'revision': None,
        'manufacturer': fields.get('İstehsalçı firma', ''), 'applicant': fields.get('Ərizəçi firma', ''),
        'dispensing': fields.get('Buraxılış qaydası', ''), 'drug_type': fields.get('Dərmanın tipi', ''),
        'registration_number': fields.get('Qeydiyyat vəsiqəsinin nömrəsi', ''),
        'registration_issued': fields.get('Qeydiyyat vəsiqəsinin verilmə tarixi', ''),
        'registration_expires': fields.get('Qeydiyyat müddətinin bitmə tarixi', ''),
        'registration_amended': fields.get('Qeydiyyat vəsiqəsinə düzəliş tarixi', ''),
        'leaflet_url': leaflet, 'status': 'pharma.az', 'detail_loaded': True, 'imported_at': timestamp(),
    }

async def fetch_detail(source_id):
    async with LIMITER:
        async with httpx.AsyncClient(timeout=httpx.Timeout(20, connect=8), headers={'User-Agent': USER_AGENT}, follow_redirects=False) as client:
            response = await client.get(source_url(source_id))
            response.raise_for_status()
            return parse_detail(response.text, source_id)

async def detail_once(source_id):
    """Coalesce simultaneous web/mobile requests for the same public record."""
    if source_id not in INFLIGHT:
        INFLIGHT[source_id] = asyncio.create_task(fetch_detail(source_id))
    task = INFLIGHT[source_id]
    try:
        return await asyncio.shield(task)
    finally:
        if task.done():
            INFLIGHT.pop(source_id, None)
