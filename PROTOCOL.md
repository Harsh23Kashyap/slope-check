# Intervention gradient audit — prospective protocol

## Source and question
Harold Pimentel and collaborators, dotears, arXiv 2305.19215v2; full 54-page text read. Official MIT implementation pinned at cf446d40f5b2940377ab094f1e157ccfb716cea3. Vendor file is unchanged. This is a source-level numerical diagnostic, not a reproduction of the paper benchmarks or biological conclusions.

The implementation masks the target column of W for each intervention in its loss. Its returned gradient appears not to mask the corresponding column contribution. Does that gradient agree with the derivative of its own loss? A candidate multiplies each regime gradient by the same intervention mask. The loss and variance estimates remain unchanged.

## Frozen cases and controls
Dimensions p in [3,4,6], seeds 0..19 (60 independent authored Gaussian linear-SEM draws). A seeded upper-triangular DAG has edge inclusion probability .5, signed weights uniform .3..1.0, exogenous standard deviations uniform .5..2.0. Each regime has 48+8*k samples (observational k=0, intervention node j uses k=j+1). Hard interventions remove incoming target edges and divide target noise SD by 4. No biological data or learned ground truth is implied.

For each case evaluate W=0, W=true, and a seeded dense off-diagonal N(0,.2) matrix. Center each regime as fit does. Compare every off-diagonal coordinate of the native loss gradient and candidate against central differences of the unchanged loss with steps 1e-4,1e-5,1e-6. Also test obs_only=True as a negative control. The primary numerical result is maximum absolute coordinate error at step 1e-5, separately per case/method/control. Report all step sensitivities, medians/maxima, number of case errors exceeding 1e-5, and native/candidate equality of loss values. Never use test errors to select a finite-difference step or remove cases.

The independent checker computes the same derivative through explicit sample/coordinate sums rather than matrix multiplication, checks all recorded outputs and paired counts. Nonfinite quantities and failures stop the complete-report gate; preserve first failure. No performance, structure-recovery, causal-direction or paper-wide claim follows from derivative agreement. Optimization effect is unrun and must be labeled so unless separately prospectively registered.

## Application
A source-bound loss-slope explorer should expose a selected intervention, target column, analytic/finite-difference comparison, coordinate contribution and download. It must explain scope before deeper formulas. No result is known at registration.
