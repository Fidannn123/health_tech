from datetime import date, timedelta
import pytest
from fastapi.testclient import TestClient
from app import main

@pytest.fixture
def client(tmp_path, monkeypatch):
    monkeypatch.setattr(main, 'DB_PATH', tmp_path / 'test.db')
    monkeypatch.setattr(main.catalog,'SNAPSHOT',tmp_path/'no-snapshot.json.gz')
    with TestClient(main.app) as client:
        yield client

def login(client, role='patient'):
    result=client.post('/api/auth/demo',json={'role':role,'password':main.PASSWORD})
    assert result.status_code==200
    return {'Authorization':'Bearer '+result.json()['token']}

def payload():
    return {'drug_id':'amoxicillin','dose':'500 mq · gündə 3','started_at':str(date.today()-timedelta(days=3)),'onset_at':str(date.today()-timedelta(days=1)),'symptoms':['Dəri səpgisi'],'severity':'Ciddi deyil','consent':True}

def test_report_isolation_review_and_audit(client):
    patient=login(client)
    other=login(client)
    expert=login(client,'expert')
    admin=login(client,'admin')
    report=client.post('/api/reports',headers=patient,json=payload())
    assert report.status_code==201
    rid=report.json()['id']
    assert len(client.get('/api/reports',headers=patient).json())==1
    assert client.get('/api/reports',headers=other).json()==[]
    assert client.get('/api/reports/'+rid,headers=other).status_code==404
    assert client.patch('/api/reports/'+rid,headers=patient,json={'status':'Bağlanıb'}).status_code==403
    assert client.patch('/api/reports/'+rid,headers=expert,json={'status':'Ekspert baxışında'}).status_code==200
    assert client.get('/api/reports/'+rid,headers=patient).json()['status']=='Ekspert baxışında'
    assert len(client.get('/api/reports/'+rid+'/timeline',headers=patient).json())==2
    assert any(row['reference']==rid for row in client.get('/api/audit',headers=admin).json())
    assert client.get('/api/audit',headers=patient).status_code==403

def test_validation_and_missing_drugs(client):
    patient=login(client)
    data=payload()
    data['consent']=False
    assert client.post('/api/reports',headers=patient,json=data).status_code==422
    data=payload(); data['onset_at']='2020-01-01'
    assert client.post('/api/reports',headers=patient,json=data).status_code==422
    data=payload(); data['symptoms']=['Digər']
    assert client.post('/api/reports',headers=patient,json=data).status_code==422
    data=payload(); data['drug_id']='missing'
    assert client.post('/api/reports',headers=patient,json=data).status_code==404

def test_catalog_edit_persists_and_rbac(client):
    admin=login(client,'admin'); analyst=login(client,'analyst')
    drug=client.get('/api/drugs/amoxicillin').json()
    drug['name']='Amoksisillin 500 mq · test'
    assert client.put('/api/drugs/amoxicillin',headers=analyst,json=drug).status_code==403
    assert client.put('/api/drugs/amoxicillin',headers=admin,json=drug).status_code==200
    assert client.get('/api/drugs?q=test').json()[0]['name']==drug['name']
    assert client.get('/api/reports',headers=analyst).status_code==403
    assert client.post('/api/auth/demo',json={'role':'admin','password':'wrong'}).status_code==401

def test_analytics_suppression_and_account_deletion(client):
    patient=login(client); analyst=login(client,'analyst')
    client.post('/api/reports',headers=patient,json=payload())
    stats=client.get('/api/analytics',headers=analyst).json()
    assert stats['total']==1
    assert stats['by_drug']['Amoksisillin 500 mq'] is None
    assert len(client.get('/api/me/export',headers=patient).json()['reports'])==1
    assert client.delete('/api/me',headers=patient).status_code==204
    assert client.get('/api/reports',headers=patient).status_code==401
    assert client.get('/api/analytics',headers=analyst).json()['total']==0

def test_cms_resource_permissions_and_persistence(client):
    doctor=login(client,'doctor'); expert=login(client,'expert')
    record={'name':'Sintetik müşahidə','type':'Klinik müşahidə','status':'Yoxlanılır','detail':'Sintetik nümunə'}
    response=client.post('/api/cms/observations',headers=doctor,json=record)
    assert response.status_code==201
    rid=response.json()['id']
    assert client.post('/api/cms/signals',headers=doctor,json=record).status_code==403
    record['status']='Bağlanıb'
    assert client.put('/api/cms/observations/'+rid,headers=expert,json=record).status_code==200
    assert any(r['id']==rid and r['status']=='Bağlanıb' for r in client.get('/api/cms/observations',headers=expert).json())

def source_record(sid='395335',name='Flosteron'):
    return dict(id='pharma-'+sid,source_id=sid,name=name,manufacturer='KRKA / Sloveniya',source='pharma.az',source_url='https://pharma.az/medicines/?id='+sid,substance='',form='',route='',atc='',category='Dərman kataloqu',revision=None,status='pharma.az',detail_loaded=False)

def test_pharma_parser_preserves_fields_and_rejects_foreign_links():
    from app import pharma
    html='''<div class="master-heading"><h1>Flosteron</h1></div>
    <div class="master-detail"><div class="master-key">BPA</div><div class="master-value">Substance / 5 mg/ml</div></div>
    <div class="master-detail"><div class="master-key">Qeydiyyat vəsiqəsinin nömrəsi</div><div class="master-value">DV test</div></div>
    <div class="master-detail"><div class="master-key">İçlik vərəqi</div><div class="master-value"><a href="https://untrusted.example/file.pdf">Yüklə</a></div></div>'''
    result=pharma.parse_detail(html,'395335')
    assert result['name']=='Flosteron'
    assert result['substance']=='Substance / 5 mg/ml'
    assert result['revision'] is None and result['route']==''
    assert result['leaflet_url'] is None
    assert result['source_fields']['Qeydiyyat vəsiqəsinin nömrəsi']=='DV test'
    with pytest.raises(ValueError): pharma.source_url('../anything')
    with pytest.raises(ValueError): pharma.parse_detail('<h1>Error</h1>','395335')

def test_catalog_search_pagination_unicode_and_variant_identity(client):
    with main.db() as con:
        main.catalog.save_record(con,source_record())
        main.catalog.save_record(con,source_record('395336','Flosteron'))
        main.catalog.save_record(con,source_record('395337','Dəri məlhəmi'))
        main.catalog.save_record(con,source_record())
    page=client.get('/api/catalog?q=flosteron&limit=1').json()
    assert page['total']==2 and len(page['items'])==1
    second=client.get('/api/catalog?q=FLOSTERON&limit=1&offset=1').json()
    assert second['items'][0]['id']!=page['items'][0]['id']
    assert client.get('/api/catalog?q=deri melhemi').json()['total']==1
    assert client.get('/api/catalog?q=KRKA').json()['total']==3
    assert client.get('/api/catalog?q=%25').json()['total']==0
    assert client.get('/api/catalog').json()['total']==3  # demo seed is kept, but excluded from the real catalog

def test_on_demand_details_persist_and_update_search(client,monkeypatch):
    with main.db() as con: main.catalog.save_record(con,source_record())
    calls=[]
    async def fake_fetch(sid):
        calls.append(sid)
        return dict(source_record(sid),detail_loaded=True,substance='Betamethasone',registration_number='DV test')
    monkeypatch.setattr(main.pharma,'detail_once',fake_fetch)
    assert client.get('/api/drugs/pharma-395335').json()['substance']=='Betamethasone'
    assert client.get('/api/drugs/pharma-395335').json()['detail_loaded'] is True
    assert calls==['395335']
    assert client.get('/api/catalog?q=betamethasone').json()['total']==1
    assert client.get('/api/catalog/meta').json()['detailed']==1
    admin=login(client,'admin')
    drug=client.get('/api/drugs/amoxicillin').json()
    assert client.put('/api/drugs/pharma-395335',headers=admin,json=drug).status_code==409

def test_source_outage_keeps_indexed_medicine_available(client,monkeypatch):
    with main.db() as con: main.catalog.save_record(con,source_record())
    async def unavailable(sid): raise ValueError('Source temporarily unavailable')
    monkeypatch.setattr(main.pharma,'detail_once',unavailable)
    response=client.get('/api/drugs/pharma-395335')
    assert response.status_code==200
    assert response.json()['detail_loaded'] is False and response.json()['detail_error']
    assert response.json()['substance']==''

def test_catalog_snapshot_restores_data_on_a_fresh_start(client,tmp_path,monkeypatch):
    import gzip,json
    snapshot=tmp_path/'snapshot.json.gz'
    with gzip.open(snapshot,'wt',encoding='utf-8') as stream:
        json.dump({'meta':{'source_url':'https://pharma.az','records':1},'items':[source_record()]},stream)
    monkeypatch.setattr(main.catalog,'SNAPSHOT',snapshot)
    main.initialize(); main.initialize()
    assert client.get('/api/catalog').json()['total']==1
    admin=login(client,'admin')
    assert any(row['id']=='PHARMA-AZ' for row in client.get('/api/cms/sources',headers=admin).json())
