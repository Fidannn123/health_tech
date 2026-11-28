DRUGS = [
    dict(id='amoxicillin', name='Amoksisillin 500 mq', substance='amoksisillin (trihidrat)', form='Kapsul', route='peroral', atc='J01CA04', category='Antibiotik · penisillinlər', revision='2026-03-14', status='Dərc edilib'),
    dict(id='paracetamol', name='Parasetamol 500 mq', substance='parasetamol', form='Tablet', route='peroral', atc='N02BE01', category='Analgetik', revision='2025-11-02', status='Dərc edilib'),
    dict(id='ibuprofen', name='İbuprofen 400 mq', substance='ibuprofen', form='Tablet', route='peroral', atc='M01AE01', category='İltihab əleyhinə', revision='2026-10-20', status='Mənbə yenilənir'),
    dict(id='metformin', name='Metformin 850 mq', substance='metformin', form='Tablet', route='peroral', atc='A10BA02', category='Dərman kataloqu', revision='2024-07-09', status='Revizya köhnədir'),
    dict(id='omeprazole', name='Omeprazol 20 mq', substance='omeprazol', form='Kapsul', route='peroral', atc='A02BC01', category='Dərman kataloqu', revision='2026-01-18', status='Qaralama'),
    dict(id='amlodipine', name='Amlodipin 5 mq', substance='amlodipin', form='Tablet', route='peroral', atc='C08CA01', category='Dərman kataloqu', revision='2025-09-30', status='Dərc edilib'),
    dict(id='cetirizine', name='Setirizin 10 mq', substance='setirizin', form='Tablet', route='peroral', atc='R06AE07', category='Dərman kataloqu', revision='2026-06-11', status='Dərc edilib'),
]
RESOURCES = {
 'sources': [dict(id='SRC-01',name='Nümunə mənbə (demo)',type='Təlimat',status='Demo',detail='Sintetik kataloq · xarici mənbə qoşulmayıb')],
 'observations': [dict(id='CO-2026-0042',name='Amoksisillin 500 mq',type='Klinik müşahidə',status='Yoxlanılır',detail='Gecikmiş dəri reaksiyası (sintetik nümunə)')],
 'signals': [dict(id='SIG-0042',name='Amoksisillin · dəri reaksiyaları',type='Ekspert təklifi',status='Ekspert qiymətləndirməsində',detail='Sintetik nümunə. Səbəb-nəticə əlaqəsi təsdiqlənməyib.')],
 'organizations': [dict(id='ORG-01',name='Demo Pharma MMC',type='Əczaçılıq',status='Aktiv',detail='Yalnız aqreqat məlumat'),dict(id='ORG-02',name='Demo Universitet',type='Tədqiqat',status='Aktiv',detail='Yalnız aqreqat məlumat'),dict(id='ORG-03',name='Demo Klinika',type='Klinika',status='Aktiv',detail='Sintetik təşkilat')],
 'content': [dict(id='PAGE-01',name='Ana səhifə',type='Səhifə',status='Dərc edilib',detail='Dərman təhlükəsizliyi real istifadə şəraitində.'),dict(id='FAQ-01',name='MEDSAFE tənzimləyici orqandırmı?',type='FAQ',status='Qaralama',detail='Xeyr. MEDSAFE rəsmi orqan deyil və tibbi məsləhəti əvəz etmir.')],
 'translations': [dict(id='report.cta',name='Reaksiya bildir',type='az',status='Dərc edilib',detail='ru: Сообщить о реакции · en: Report a reaction'),dict(id='drug.disclaimer',name='Bildiriş sayı risk göstəricisi deyil',type='az',status='Dərc edilib',detail='Report count is not a risk measure')],
 'privacy': [dict(id='POLICY-01',name='Bildiriş razılığı',type='Razılıq',status='Qaralama',detail='Məlumatımın psevdonimləşdirilmiş şəkildə ekspert baxışı üçün istifadəsinə razıyam.'),dict(id='POLICY-02',name='Saxlama müddətləri',type='Siyasət',status='Təyin edilməyib',detail='Real istifadədən əvvəl təsdiqlənməlidir.')],
 'integrations': [dict(id='INT-01',name='AEM (tənzimləyici)',type='Xarici sistem',status='Planlaşdırılır',detail='Qoşulmayıb. Müqavilə olmadan aktivləşdirilmir.'),dict(id='INT-02',name='AI normallaşdırma',type='AI',status='Qoşulmayıb',detail='Bu məhsulda avtomatik tibbi qərar verilmir.')],
 'system': [dict(id='SYS-01',name='Demo rejimi',type='Mühit',status='Aktiv',detail='Yalnız sintetik məlumat. Xarici göndərmə yoxdur.'),dict(id='SYS-02',name='Saxlama',type='SQLite',status='Aktiv',detail='Lokal verilənlər bazası')]
}
