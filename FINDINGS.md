# The intervention loss and its slope disagree

## Observed result
Across 60 authored Gaussian SEM draws, three evaluation matrices per draw yielded 180 all-regime derivative checks. At the prospectively chosen central-difference step 1e-5, the unchanged pinned implementation exceeded absolute error 1e-5 in all 180. Its median maximum coordinate error was 0.3247133751; its maximum was 0.7612807299. Applying the intervention column mask to each gradient contribution passed all 180 (maximum error 4.754997507e-9). All 180 observational-only negative controls passed for both methods.

An independent explicit sample/coordinate derivative agreed with the candidate within 1.421085472e-13. The loss itself was not changed. This diagnoses an objective/gradient inconsistency in the pinned released implementation, not a flaw in the paper's stated objective or a demonstrated improvement to graph recovery.

## Evidence and chronology
Protocol commit 6ae11e2 preceded execution. Audit harness 667505e preceded execution. The independent scalar checker 7d5a042 was committed after the audit process started, but before its outputs were inspected; it is a verification check, not a separately preregistered completed implementation. No cases were removed or thresholds tuned. Complete raw coordinate values for all three finite-difference steps are in results/audit.json; aggregate output is results/summary.json.

## Limits and next work
No optimization comparison has been run. There is no structural-Hamming-distance, runtime, Perturb-seq or biological advantage claim. The authored low-dimensional cases do not reproduce the paper's large graph experiments. The paper already studies unequal intervention strengths; that is not claimed as a new extension here. A useful application will expose the per-regime loss and slope contributions, with the target column visible and downloadable source-bound evidence.
