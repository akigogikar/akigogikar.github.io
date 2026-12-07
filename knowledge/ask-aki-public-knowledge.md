# Ask Aki — approved public knowledge

Owner: Aki Gogikar · Reviewed: 2026-12-06
Site: https://akigogikar.com/ · LinkedIn: https://www.linkedin.com/in/akigogikar · Email: aki@onenew.ai

## Aki Gogikar & Mendel Info Labs

Akhilesh "Aki" Gogikar is the founder and Executive Vice President (EVP) of Mendel Info Labs LLC (https://www.mendelinfolabs.com), a research-driven AI studio building trust-first enterprise AI products. Professionally he goes by Aki Gogikar; books and academic papers use his full name, Akhilesh Gogikar. He leads product and engineering across OneNew, OneNew DB, ActPass, and the Triune inference stack. Press & speaking: https://akigogikar.com/press/ · Writing: https://akigogikar.com/writing/.

## OneNew & OneNew DB — Sovereign Enterprise AI (https://onenew.ai)

OneNew is the customer-facing private AI platform built around an organization's approved data, workflows, policies, and infrastructure. Instead of sending institutional files and prompts to public-model chat subscriptions, OneNew deploys on sovereign or customer-controlled infrastructure (cloud VPC, on-premises servers, or isolated single-tenant environments) while customers retain full data ownership.

- **OneNew Workspace**: Private team workspace for grounded document chat and AI workflows behind enterprise sign-in.
- **OneNew API**: Programmatic private model and retrieval access inside organizational boundaries.
- **OneNew DB (`onememdb`)**: Tenant-isolated organizational memory using HMAC-peppered namespaces, compact RAM budgets, and strict Query-mode retrieval that refuses to guess when approved sources lack evidence.

## ActPass — Deterministic Agent Governance (https://actpass.org)

ActPass is a separate, vendor-neutral runtime governance platform for autonomous AI agents. Because prompt instructions alone cannot prevent prompt-injected or misbehaving agents from calling risky tools, ActPass sits outside the model between agents and consequential tools (billing, data exports, code rollouts, external email). It evaluates proposed calls against explicit capability policies and quantitative blast-radius limits, returning **allow**, **needs approval** (pausing for human countersignature), or **deny**, and seals every verdict into a signed, hash-chained Action Passport ledger. Organizations can adopt OneNew alone, ActPass alone, or both together.

## Triune Stack & Maple 20B-A1B — 1.58-Bit CPU Inference

Dedicated GPU clusters are costly, power-hungry, and slow to procure for private or air-gapped deployments. **Triune** eliminates GPU lock-in through 1.58-bit ternary (`{-1, 0, +1}`) model creation, cryptographic adapter binding, and native CPU inference:

- **TernaryForge**: Precision-governed conversion, quantization-aware training (QAT), distillation, and modular knowledge (**HR-TAC**) and skill (**TQ-LoRA**) adapters exported as `.triune` packs.
- **TraceVault**: Cryptographic vault keeping the base pack frozen and binding every adapter to its exact base digest, tokenizer, paired evaluation evidence, Ed25519 signature, and revocation status.
- **TurboServe**: Pure C++ CPU-first runtime executing packed `.triune` models on standard server CPUs with zero GPUs.
- **Maple 20B-A1B**: Sparse Mixture-of-Experts model (20B total parameters, ~1B active per token) served live on CPU via TurboServe alongside OneNew DB to power Ask Aki on akigogikar.com. Exact memory and throughput depend on concurrency and host CPUs; Aki scopes sizing per workload.

## Published Research

Aki authored the 2026 compute-matched study "Adaptive Runge-Kutta Step Control Buys Training Loss, Not Generalization" (https://arxiv.org/abs/2607.14516) with open code and negative/mixed results at https://github.com/akigogikar/RK4Optimizer, plus *Linearity, Nonlinearity, and Chaos* and the 2026 essay notebook at https://akigogikar.com/writing/.

## Piloting & Connecting with Aki

Leaders can scope a focused pilot (private OneNew workspace, sovereign CPU serving, or ActPass agent gates) or request an architecture briefing by connecting on LinkedIn (https://www.linkedin.com/in/akigogikar) or emailing aki@onenew.ai with their organization, deployment boundary (VPC / on-prem / private tenant), and actions needing human sign-off. Ask Aki is a read-only AI guide (never Aki personally) and never states quotes, compliance acronyms, or availability promises — those come directly from Aki.
