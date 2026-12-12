from pathlib import Path
import hashlib,json
root=Path(__file__).resolve().parents[1]
for name,digest in json.loads((root/'EVIDENCE_SEAL.json').read_text()).items():
    assert hashlib.sha256((root/name).read_bytes()).hexdigest()==digest,name
assert (root/'website/audit.json').read_bytes()==(root/'results/audit.json').read_bytes()
pin=json.loads((root/'website/data-pin.json').read_text())
assert pin['sha256']==hashlib.sha256((root/'website/audit.json').read_bytes()).hexdigest()
manifest={str(p.relative_to(root/'website')):hashlib.sha256(p.read_bytes()).hexdigest() for p in (root/'website').rglob('*') if p.is_file()}
assert manifest==json.loads((root/'WEBSITE_RELEASE.json').read_text())
rows=json.loads((root/'website/audit.json').read_text())['rows']
assert len(rows)==360
assert len({(r['p'],r['seed'],r['point'],r['obs_only']) for r in rows})==360
for r in rows:
    assert len(r['coordinates'])==r['p']*(r['p']-1)
    for c in r['coordinates']:
        assert set(c['finite_difference'])=={'0.0001','1e-05','1e-06'}
print('Scientific seals, full website projection and release manifest pass')
