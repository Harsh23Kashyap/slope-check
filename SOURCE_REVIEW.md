# Source review

Official root dotears.py and workflow/scripts/dotears.py are byte-identical at cf446d40f5b2940377ab094f1e157ccfb716cea3. Both were acquired; only the unchanged root file is executed in this audit. Full selected files read: README, MIT LICENSE, root and workflow DOTEARS files, workflow/scripts/sem.py, workflow/scripts/cross_validation.py, workflow/rules/standard.smk, workflow/envs/std.yml. This is selected-path review, not an exhaustive review of the 205-entry repository tree.

The full Snakemake pipeline and conda environment were not run. The upstream environment pins Python3.9/numpy1.23.3/scipy1.9.1/sklearn1.1.2 and includes Linux/CUDA packages; this local audit uses a separately recorded modern CPU environment. The local authored SEM generator is independent of the upstream simulation generator, and source-level derivative agreement is the evaluated endpoint. No execution of cross-validation, original biological arrays or competitor packages is claimed.

The native loss averages across len(data) regimes (p+1 in these cases). The printed paper Eq7 uses 1/p. This audit differentiates the native loss exactly; it does not silently claim a literal reproduction of the printed normalization or penalty scale.
