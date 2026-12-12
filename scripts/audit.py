"""Finite-difference audit of the pinned, unchanged DOTEARS loss."""
import importlib.util
import json
from pathlib import Path
import numpy as np

ROOT = Path(__file__).resolve().parents[1]
spec = importlib.util.spec_from_file_location('upstream', ROOT / 'vendor/dotears.py')
upstream = importlib.util.module_from_spec(spec)
spec.loader.exec_module(upstream)


def cases():
    for p in (3, 4, 6):
        for seed in range(20):
            rng = np.random.default_rng(10000 * p + seed)
            w = np.triu((rng.random((p, p)) < .5) * rng.uniform(.3, 1., (p, p)) * rng.choice([-1, 1], (p, p)), 1)
            sd = rng.uniform(.5, 2., p)
            data = {}
            for k in range(p + 1):
                wk = w.copy()
                sk = sd.copy()
                if k:
                    wk[:, k - 1] = 0
                    sk[k - 1] /= 4
                noise = rng.normal(size=(48 + 8 * k, p)) * sk
                x = np.linalg.solve((np.eye(p) - wk).T, noise.T).T
                data['obs' if k == 0 else str(k - 1)] = x - x.mean(axis=0)
            dense = rng.normal(0, .2, (p, p))
            np.fill_diagonal(dense, 0)
            yield p, seed, data, {'zero': np.zeros_like(w), 'true': w, 'dense': dense}


def corrected(model, w):
    g = np.zeros_like(w)
    for key, x in model.data.items():
        if model.obs_only and key != 'obs':
            continue
        mask = np.ones_like(w)
        if key != 'obs':
            mask[:, int(key)] = 0
        r = x - x @ (w * mask)
        g += (-x.T @ r @ model.V_inverse / len(x)) * mask
    return g if model.obs_only else g / len(model.data)


def run():
    rows = []
    for p, seed, data, points in cases():
        for obs_only in (False, True):
            model = upstream.DOTEARS(data, obs_only=obs_only)
            for point, w in points.items():
                loss, native = model.loss(w)
                candidate = corrected(model, w)
                coords = []
                for i in range(p):
                    for j in range(p):
                        if i == j:
                            continue
                        fd = {}
                        for step in (1e-4, 1e-5, 1e-6):
                            delta = np.zeros_like(w)
                            delta[i, j] = step
                            fd[str(step)] = float((model.loss(w + delta)[0] - model.loss(w - delta)[0]) / (2 * step))
                        coords.append({'i': i, 'j': j, 'native': float(native[i,j]), 'candidate': float(candidate[i,j]), 'finite_difference': fd})
                rows.append({'p':p, 'seed':seed, 'obs_only':obs_only, 'point':point, 'loss':float(loss), 'coordinates':coords})
    result = {'source_revision':'cf446d40f5b2940377ab094f1e157ccfb716cea3', 'rows':rows}
    out = ROOT / 'results/audit.json'
    out.write_text(json.dumps(result, indent=2, allow_nan=False) + '\n')
    print('Saved',len(rows),'case/control/point rows')

if __name__ == '__main__':
    run()
