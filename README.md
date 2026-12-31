# Slope Check

A numerical workbench for inspecting the loss gradient in the released [dotears implementation](https://github.com/asxue/dotears). [Open the explorer](https://harsh23kashyap.github.io/slope-check/).

The pinned implementation masks incoming target edges in each intervention loss but does not mask the corresponding gradient contribution. On 60 authored Gaussian SEM draws, evaluated at three matrices each, the returned gradient disagrees with numerical derivatives in all 180 intervention-loss checks. Applying the same mask to the gradient passes all 180. Both pass the 180 observations-only controls. This establishes derivative consistency in these tests; optimization and causal graph recovery improvements remain untested.

The explorer exposes all 360 saved case/control/point selections, coefficient-level slopes, three finite-difference steps, exact tables and JSON/CSV exports. Review notes stay on the reader's device. Its data checksum is verified before the workbench opens.

## Reproduce

Use Python 3.14 and a virtual environment:

```sh
python -m pip install -r requirements.txt
python scripts/check_audit.py --verify-only
python scripts/check_release.py
python -m http.server 4534 --directory website
```

To collect fresh outputs in a separate checkout, run `python scripts/audit.py` then `python scripts/check_audit.py`. These commands write `results/audit.json` and `results/summary.json`; preserve the recorded files before comparing. The saved fresh-run proof records byte-identical outputs on the original CPU environment. Dependency versions differ from the upstream paper's Linux/Python 3.9 environment, which was not reproduced.

## Evidence

- [Prospective protocol](PROTOCOL.md), committed before execution at `6ae11e2`.
- [Audit harness](scripts/audit.py), frozen at `667505e` before execution.
- [Scalar derivative checker](scripts/check_audit.py), initially committed at `7d5a042` after process start, before output inspection. A later verify-only option avoids rewriting recorded results in CI.
- [Raw coordinate results](results/audit.json), [summary](results/summary.json), [step sensitivity](results/step-sensitivity.json), [findings](FINDINGS.md) and [fresh reproduction](FRESH_REPRODUCTION.json).
- [Source review and boundaries](SOURCE_REVIEW.md), [full-text reading coverage](PAPER_READ_COVERAGE.json), [local interface verification](LOCAL_QA.md).

## Attribution

Based on _dotears: Scalable, consistent DAG estimation using observational and interventional data_, Albert Xue, Jingyou Rao, Sriram Sankararaman and Harold Pimentel, [arXiv:2305.19215v2](https://arxiv.org/abs/2305.19215). The unchanged source in `vendor/dotears.py` is from revision `cf446d40f5b2940377ab094f1e157ccfb716cea3`, under its retained [MIT license](vendor/LICENSE). This is an independent implementation audit, not an endorsed project or a reproduction of the paper's benchmark results.
