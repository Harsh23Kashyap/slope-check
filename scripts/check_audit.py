"""Explicit scalar derivative check, independent of matrix-gradient implementation."""
import json
import math
import sys
from pathlib import Path
import numpy as np
from audit import cases

root = Path(__file__).resolve().parents[1]
rows = json.loads((root/'results/audit.json').read_text())['rows']
index = {(r['p'],r['seed'],r['obs_only'],r['point']):r for r in rows}
assert len(index) == 360
max_oracle_error = 0.
for p, seed, data, points in cases():
    variances = [float(data[str(j)][:,j].var()) for j in range(p)]
    for obs_only in (False,True):
        for point,w in points.items():
            row = index[p,seed,obs_only,point]
            for c in row['coordinates']:
                i,j = c['i'],c['j']
                derivative = 0.
                for key,x in data.items():
                    if obs_only and key != 'obs':
                        continue
                    if key != 'obs' and int(key) == j:
                        continue
                    total = 0.
                    for sample in x:
                        prediction = sum(float(sample[k])*float(w[k,j]) for k in range(p))
                        total += -float(sample[i])*(float(sample[j])-prediction)/variances[j]
                    derivative += total/len(x)
                if not obs_only:
                    derivative /= len(data)
                error = abs(derivative-c['candidate'])
                max_oracle_error=max(max_oracle_error,error)
                assert math.isclose(derivative,c['candidate'],rel_tol=1e-11,abs_tol=1e-10)
                assert abs(derivative-c['finite_difference']['1e-05']) < 1e-5
summary = {'rows':len(rows),'scalar_oracle_max_abs_error':max_oracle_error,'groups':{}}
for control in (False,True):
    group=[r for r in rows if r['obs_only']==control]
    stats={}
    for method in ('native','candidate'):
        errors=[max(abs(c[method]-c['finite_difference']['1e-05']) for c in r['coordinates']) for r in group]
        stats[method]={'row_count':len(errors),'rows_above_1e-5':sum(e>1e-5 for e in errors),'median_max_abs_error':float(np.median(errors)),'max_abs_error':max(errors)}
    summary['groups']['observational_only' if control else 'all_regimes']=stats
if '--verify-only' not in sys.argv:
    (root/'results/summary.json').write_text(json.dumps(summary,indent=2,allow_nan=False)+'\n')
print(json.dumps(summary,indent=2))
