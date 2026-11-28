import csv
import hashlib
import hmac
import io
import json
import os
import secrets
import sqlite3
import httpx
from contextlib import asynccontextmanager, contextmanager
from datetime import date, datetime, timedelta, timezone
from pathlib import Path
from typing import Literal

from fastapi import Depends, FastAPI, Header, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import Response
from pydantic import BaseModel, Field, model_validator
from .seed import DRUGS, RESOURCES
from . import catalog, pharma

DB_PATH = Path(os.getenv('MEDSAFE_DB', str(Path(__file__).resolve().parents[1] / 'data' / 'medsafe.db')))
PASSWORD = os.getenv('MEDSAFE_DEMO_PASSWORD', 'medsafe-demo')
ROLES = ('patient', 'doctor', 'expert', 'analyst', 'admin')

@contextmanager
def db():
    DB_PATH.parent.mkdir(parents=True, exist_ok=True)
    con = sqlite3.connect(DB_PATH, timeout=20)
    con.row_factory = sqlite3.Row
    try:
        yield con
        con.commit()
    except Exception:
        con.rollback()
        raise
    finally:
        con.close()

def now(): return datetime.now(timezone.utc).isoformat()
def audit(con, actor, action, reference):
    con.execute('INSERT INTO audit(actor,action,reference,created_at) VALUES(?,?,?,?)', (actor, action, reference, now()))

def initialize():
    with db() as con:
        con.executescript('''
        CREATE TABLE IF NOT EXISTS drugs(id TEXT PRIMARY KEY, data TEXT NOT NULL);
        CREATE TABLE IF NOT EXISTS resources(kind TEXT, id TEXT, data TEXT NOT NULL, PRIMARY KEY(kind,id));
        CREATE TABLE IF NOT EXISTS sessions(token_hash TEXT PRIMARY KEY, owner TEXT, role TEXT, expires TEXT);
        CREATE TABLE IF NOT EXISTS reports(id TEXT PRIMARY KEY, owner TEXT, data TEXT NOT NULL, status TEXT, created_at TEXT);
        CREATE TABLE IF NOT EXISTS audit(id INTEGER PRIMARY KEY AUTOINCREMENT, actor TEXT, action TEXT, reference TEXT, created_at TEXT);
        ''')
        catalog.setup(con)
        for drug in DRUGS:
            con.execute('INSERT OR IGNORE INTO drugs VALUES(?,?)', (drug['id'], json.dumps(drug, ensure_ascii=False)))
        for kind, rows in RESOURCES.items():
            for row in rows:
                con.execute('INSERT OR IGNORE INTO resources VALUES(?,?,?)', (kind, row['id'], json.dumps(row, ensure_ascii=False)))
        catalog.seed_snapshot(con)
        catalog.repair_index(con)

@asynccontextmanager
async def lifespan(app):
    initialize()
    yield

app = FastAPI(title='MEDSAFE Demo API', version='1.0.0', lifespan=lifespan)
app.add_middleware(CORSMiddleware, allow_origins=os.getenv('MEDSAFE_ORIGINS','http://localhost:5173,http://127.0.0.1:5173,http://localhost:8081').split(','), allow_methods=['GET','POST','PUT','PATCH','DELETE'], allow_headers=['Authorization','Content-Type'])

def session(authorization: str = Header(default='')):
    if not authorization.startswith('Bearer '): raise HTTPException(401, 'Giriş tələb olunur')
    hashed = hashlib.sha256(authorization[7:].encode()).hexdigest()
    with db() as con: row = con.execute('SELECT * FROM sessions WHERE token_hash=? AND expires>?', (hashed, now())).fetchone()
    if row is None: raise HTTPException(401, 'Sessiya bitib')
    return dict(row)

def access(*roles):
    def check(user=Depends(session)):
        if user['role'] not in roles: raise HTTPException(403, 'Bu bölməyə girişiniz yoxdur')
        return user
    return check

class Login(BaseModel):
    role: Literal['patient','doctor','expert','analyst','admin'] = 'patient'
    password: str = ''

@app.get('/api/health')
def health(): return {'status':'ok', 'demo':True}

@app.post('/api/auth/demo')
def login(payload: Login):
    if payload.role != 'patient' and not hmac.compare_digest(payload.password, PASSWORD): raise HTTPException(401, 'Şifrə yanlışdır')
    token = secrets.token_urlsafe(40)
    owner = f'demo-{payload.role}' if payload.role != 'patient' else f'patient-{secrets.token_hex(12)}'
    with db() as con:
        con.execute('DELETE FROM sessions WHERE expires<?', (now(),))
        con.execute('INSERT INTO sessions VALUES(?,?,?,?)', (hashlib.sha256(token.encode()).hexdigest(),owner,payload.role,(datetime.now(timezone.utc)+timedelta(days=7)).isoformat()))
        audit(con, owner, 'Demo giriş', payload.role)
    return {'token':token,'role':payload.role,'owner':owner,'demo':True}

@app.get('/api/auth/me')
def me(user=Depends(session)): return {k:user[k] for k in ('owner','role')}

@app.post('/api/auth/logout',status_code=204)
def logout(user=Depends(session)):
    with db() as con: con.execute('DELETE FROM sessions WHERE token_hash=?',(user['token_hash'],))

@app.get('/api/drugs')
def drugs(q: str = Query('', max_length=200), form: str = '', limit: int = Query(50,ge=1,le=100), offset: int=Query(0,ge=0)):
    with db() as con: return catalog.search(con,q,form,offset,limit)['items']

@app.get('/api/catalog')
def catalog_search(q: str=Query('',max_length=200),form: str='',offset: int=Query(0,ge=0),limit: int=Query(30,ge=1,le=100)):
    with db() as con: return catalog.search(con,q,form,offset,limit)

@app.get('/api/catalog/meta')
def catalog_meta():
    with db() as con: return catalog.summary(con)

def drug(drug_id: str):
    with db() as con: row = con.execute('SELECT data FROM drugs WHERE id=?',(drug_id,)).fetchone()
    if not row: raise HTTPException(404,'Dərman tapılmadı')
    return json.loads(row['data'])

# Keep the synchronous helper for internal report validation; enrich public reads only.
@app.get('/api/drugs/{drug_id}')
async def public_drug(drug_id: str):
    item = drug(drug_id)
    if item.get('source')=='pharma.az' and not item.get('detail_loaded'):
        try:
            detailed = await pharma.detail_once(item['source_id'])
            with db() as con: catalog.save_record(con,detailed)
            return detailed
        except (httpx.HTTPError, ValueError, OSError):
            return {**item, 'detail_error': 'Mənbə hazırda əlçatan deyil. Qeyd saxlanılıb; yenidən cəhd edin.'}
    return item

class Drug(BaseModel):
    name: str = Field(min_length=2,max_length=150)
    substance: str = Field(min_length=2,max_length=150)
    form: Literal['Tablet','Kapsul','Məhlul'] = 'Tablet'
    route: str = Field(default='peroral',max_length=80)
    atc: str = Field(min_length=2,max_length=20)
    category: str = Field(default='Dərman kataloqu',max_length=150)
    revision: date
    status: Literal['Dərc edilib','Qaralama','Mənbə yenilənir','Revizya köhnədir'] = 'Qaralama'

@app.post('/api/drugs',status_code=201)
def create_drug(payload: Drug, user=Depends(access('admin'))):
    item = dict(payload.model_dump(mode='json'),id=secrets.token_hex(6))
    with db() as con:
        con.execute('INSERT INTO drugs VALUES(?,?)',(item['id'],json.dumps(item,ensure_ascii=False)))
        catalog.index_record(con,item)
        audit(con,user['owner'],'Dərman yaradıldı',item['id'])
    return item

@app.put('/api/drugs/{drug_id}')
def update_drug(drug_id: str, payload: Drug, user=Depends(access('admin'))):
    previous = drug(drug_id)
    if previous.get('source') == 'pharma.az':
        raise HTTPException(409,'Mənbədən idxal edilmiş qeyd burada dəyişdirilmir; pharma.az mənbəyinə baxın.')
    item = dict(payload.model_dump(mode='json'),id=drug_id)
    with db() as con:
        con.execute('UPDATE drugs SET data=? WHERE id=?',(json.dumps(item,ensure_ascii=False),drug_id))
        catalog.index_record(con,item)
        audit(con,user['owner'],'Dərman redaktə edildi',drug_id)
    return item

class Report(BaseModel):
    drug_id: str
    dose: str = Field(min_length=1,max_length=120)
    started_at: date
    onset_at: date
    symptoms: list[str] = Field(min_length=1,max_length=12)
    severity: Literal['Ciddi deyil','Həkimə müraciət','Xəstəxanaya yerləşdirmə']
    outcome: Literal['Sağalır','Sağalıb','Bilmirəm'] = 'Bilmirəm'
    other_drugs: str = Field(default='',max_length=500)
    notes: str = Field(default='',max_length=2000)
    consent: Literal[True]
    @model_validator(mode='after')
    def valid_dates(self):
        if self.onset_at < self.started_at: raise ValueError('Simptom başlanğıcı dərmanın qəbulundan əvvəl ola bilməz')
        if self.onset_at > date.today() or self.started_at > date.today(): raise ValueError('Gələcək tarix seçilə bilməz')
        allowed={'Dəri səpgisi','Qaşınma','Ürəkbulanma','İshal','Tənəffüs çətinliyi','Digər'}
        if not set(self.symptoms) <= allowed: raise ValueError('Simptom yanlışdır')
        if len(set(self.symptoms))!=len(self.symptoms): raise ValueError('Təkrarlanan simptom')
        if 'Digər' in self.symptoms and not self.notes.strip(): raise ValueError('Digər simptomu təsvir edin')
        return self

def report_row(row):
    return dict(json.loads(row['data']),id=row['id'],status=row['status'],created_at=row['created_at'],demo=True)

@app.post('/api/reports',status_code=201)
def create_report(payload: Report, user=Depends(access('patient','doctor','admin'))):
    medicine=drug(payload.drug_id)
    item=dict(payload.model_dump(mode='json'),drug_name=medicine['name'])
    rid='MS-'+str(date.today().year)+'-'+secrets.token_hex(4).upper()
    with db() as con:
        con.execute('INSERT INTO reports VALUES(?,?,?,?,?)',(rid,user['owner'],json.dumps(item,ensure_ascii=False),'Yeni',now()))
        audit(con,user['owner'],'Bildiriş qəbul edildi',rid)
        row=con.execute('SELECT * FROM reports WHERE id=?',(rid,)).fetchone()
    return report_row(row)

@app.get('/api/reports')
def reports(user=Depends(session)):
    with db() as con:
        if user['role'] in ('admin','expert'): rows=con.execute('SELECT * FROM reports ORDER BY created_at DESC').fetchall()
        elif user['role'] in ('patient','doctor'): rows=con.execute('SELECT * FROM reports WHERE owner=? ORDER BY created_at DESC',(user['owner'],)).fetchall()
        else: raise HTTPException(403,'Bu bölməyə girişiniz yoxdur')
    return [report_row(r) for r in rows]

@app.get('/api/reports/{rid}')
def report_detail(rid: str,user=Depends(session)):
    return next((r for r in reports(user) if r['id']==rid),None) or missing()

def missing(): raise HTTPException(404,'Qeyd tapılmadı')

class Status(BaseModel):
    status: Literal['Yeni','Ekspert baxışında','Əlavə məlumat tələb olunur','Bağlanıb']

@app.patch('/api/reports/{rid}')
def review(rid: str,payload: Status,user=Depends(access('admin','expert'))):
    with db() as con:
        if not con.execute('SELECT id FROM reports WHERE id=?',(rid,)).fetchone(): missing()
        con.execute('UPDATE reports SET status=? WHERE id=?',(payload.status,rid))
        audit(con,user['owner'],'Status: '+payload.status,rid)
    return {'id':rid,'status':payload.status}

@app.get('/api/reports/{rid}/timeline')
def timeline(rid: str,user=Depends(session)):
    report_detail(rid,user)
    with db() as con: return [dict(r) for r in con.execute('SELECT action,created_at FROM audit WHERE reference=? ORDER BY id',(rid,))]

@app.get('/api/analytics')
def analytics(user=Depends(access('admin','expert','analyst'))):
    with db() as con:
        rows=con.execute('SELECT * FROM reports').fetchall()
    by_status={s:sum(r['status']==s for r in rows) for s in ('Yeni','Ekspert baxışında','Əlavə məlumat tələb olunur','Bağlanıb')}
    by_drug={}
    for row in rows:
        name=json.loads(row['data'])['drug_name']; by_drug[name]=by_drug.get(name,0)+1
    return {'total':len(rows),'pending':len(rows)-by_status['Bağlanıb'],'by_status':by_status,'by_drug':{k:v if v>=5 else None for k,v in by_drug.items()},'suppression_threshold':5,'demo':True}

READ_ROLES={'sources':('admin','expert'),'observations':('admin','expert','doctor'),'signals':('admin','expert'),'organizations':('admin',),'content':('admin',),'translations':('admin',),'privacy':('admin',),'integrations':('admin',),'system':('admin',)}
class Record(BaseModel):
    name: str=Field(min_length=2,max_length=250)
    type: str=Field(min_length=1,max_length=100)
    status: str=Field(min_length=1,max_length=100)
    detail: str=Field(default='',max_length=5000)

@app.get('/api/cms/{kind}')
def resource_list(kind: str,user=Depends(session)):
    if kind not in READ_ROLES: missing()
    if user['role'] not in READ_ROLES[kind]: raise HTTPException(403,'Bu bölməyə girişiniz yoxdur')
    with db() as con: return [json.loads(r['data']) for r in con.execute('SELECT data FROM resources WHERE kind=?',(kind,))]

@app.post('/api/cms/{kind}',status_code=201)
def resource_create(kind: str,payload: Record,user=Depends(session)):
    if kind not in READ_ROLES: missing()
    if user['role']!='admin' and not (kind=='observations' and user['role']=='doctor'): raise HTTPException(403,'İcazə yoxdur')
    item=dict(payload.model_dump(),id=kind[:3].upper()+'-'+secrets.token_hex(4))
    with db() as con:
        con.execute('INSERT INTO resources VALUES(?,?,?)',(kind,item['id'],json.dumps(item,ensure_ascii=False)))
        audit(con,user['owner'],'Qeyd yaradıldı',item['id'])
    return item

@app.put('/api/cms/{kind}/{rid}')
def resource_update(kind: str,rid: str,payload: Record,user=Depends(access('admin','expert'))):
    if user['role']=='expert' and kind not in ('signals','observations'): raise HTTPException(403,'İcazə yoxdur')
    item=dict(payload.model_dump(),id=rid)
    with db() as con:
        if not con.execute('SELECT id FROM resources WHERE kind=? AND id=?',(kind,rid)).fetchone(): missing()
        con.execute('UPDATE resources SET data=? WHERE kind=? AND id=?',(json.dumps(item,ensure_ascii=False),kind,rid))
        audit(con,user['owner'],'Qeyd redaktə edildi',rid)
    return item

@app.get('/api/users')
def users(user=Depends(access('admin'))):
    return [dict(id='demo-'+r,name={'admin':'Admin (demo)','doctor':'Dr. Həkim 12 (demo)','expert':'Ekspert A (demo)','analyst':'Analitik 3 (demo)'}[r],role=r,status='Demo hesab') for r in ROLES if r!='patient']

@app.get('/api/audit')
def audit_list(user=Depends(access('admin'))):
    with db() as con: return [dict(r) for r in con.execute('SELECT * FROM audit ORDER BY id DESC LIMIT 500')]

@app.get('/api/me/export')
def export_me(user=Depends(session)): return {'profile':me(user),'reports':reports(user),'demo':True}

@app.delete('/api/me',status_code=204)
def delete_me(user=Depends(access('patient'))):
    with db() as con:
        con.execute('DELETE FROM reports WHERE owner=?',(user['owner'],))
        con.execute('DELETE FROM sessions WHERE owner=?',(user['owner'],))
        audit(con,'deleted-patient','Demo hesab silindi','—')
