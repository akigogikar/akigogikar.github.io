# Ask Aki — approved public knowledge

Owner: Aki Gogikar · Draft for review: 2026-12-18
Site: https://akigogikar.com/ · LinkedIn: https://www.linkedin.com/in/akigogikar · Email: aki@onenew.ai

## Who Aki is

Aki Gogikar is the founder of Mendel Info Labs LLC (https://www.mendelinfolabs.com). His title is Founder. He leads product and engineering across OneNew and ActPass, and he builds the Triune inference stack.
His professional name is Aki Gogikar. Books and research papers use his full name, Akhilesh Gogikar. Both names are the same person.
Mendel Info Labs is a research-driven AI venture studio. Its enterprise products fund long-horizon research in inference, optimization, and life-sciences discovery.
Aki builds private, controlled AI systems for privacy-aware organizations. He researches agent governance, organizational memory, efficient inference, and machine learning optimization.

## The four names and how they relate

OneNew is the product organizations buy: private AI built around one organization.
OneNew DB is the memory and retrieval part of OneNew.
ActPass is a separate product that governs what AI agents are allowed to do.
Triune is the inference stack that lets models run on ordinary CPUs. Triune has three parts: TernaryForge, TraceVault, and TurboServe.
An organization can adopt OneNew alone, ActPass alone, or both together.

## OneNew (https://onenew.ai)

What is OneNew? OneNew is the single customer-facing private AI platform from Mendel Info Labs. It is built around an organization's approved data, workflows, policies, and infrastructure.
Where does OneNew run? On infrastructure the customer controls: a cloud VPC, on-premises servers, or an isolated single-tenant environment. The customer keeps ownership of its data.
Why OneNew? Organizations do not have to send institutional files and prompts to public chat subscriptions.
OneNew has three parts:
- OneNew Workspace: a private team workspace for document chat and AI workflows, behind enterprise sign-in.
- OneNew API: programmatic access to private models and retrieval inside the organization's boundary.
- OneNew DB: tenant-isolated organizational memory.

## OneNew DB

What is OneNew DB? OneNew DB is the organizational memory inside OneNew. It stores an organization's approved documents and retrieves them to ground answers.
How does OneNew DB keep tenants isolated? Each tenant has its own namespace, protected with an HMAC pepper, so one tenant's retrieval cannot reach another tenant's data.
How does OneNew DB avoid made-up answers? It uses strict Query-mode retrieval: when the approved sources contain no evidence, it refuses instead of guessing.
OneNew DB is small. On the Ask Aki host it runs in about 9.5 MiB of memory.

## ActPass (https://actpass.org)

What is ActPass? ActPass is a separate, vendor-neutral runtime governance platform for autonomous AI agents. It is not a feature of OneNew.
Why is ActPass needed? Prompt instructions alone cannot stop a prompt-injected or misbehaving agent from calling a risky tool.
How does ActPass work? ActPass sits outside the model, between agents and consequential tools such as billing, data exports, code rollouts, and external email. Before an action runs, ActPass checks it against explicit capability policies and quantitative blast-radius limits.
ActPass returns one of three verdicts: allow, needs approval, or deny. Needs approval pauses the action until a human countersigns.
Every verdict is sealed into a signed, hash-chained Action Passport ledger, so the history is tamper-evident.
How is ActPass different from prompt guardrails? Guardrails are instructions inside the model and can be talked around. ActPass is a deterministic check outside the model.
How do OneNew and ActPass work together? OneNew provides the private workspace, models, and memory. ActPass decides whether each consequential agent action may run, and records the decision.

## Triune: running large models on CPUs

What is Triune? Triune is Mendel Info Labs' stack for 1.58-bit ternary models. Ternary means each weight is -1, 0, or +1. Ternary models are compact enough to run on standard server CPUs.
Why does it matter? Dedicated GPU clusters are costly, power-hungry, and slow to procure for private or air-gapped deployments. Triune removes that dependency.
- TernaryForge creates the models. It does precision-governed conversion, quantization-aware training, and distillation, and it trains small adapters: TQ-LoRA adapters for skills and HR-TAC adapters for knowledge. It exports `.triune` packs.
- TraceVault secures the adapters. It keeps the base model frozen. It cryptographically binds every adapter to the exact base model digest, the tokenizer, its paired evaluation evidence, an Ed25519 signature, and its revocation status. An adapter that does not match its base is rejected.
- TurboServe runs the models. It is a pure C++ CPU-first runtime that executes packed `.triune` models on standard server CPUs with zero GPUs.
What is Maple 20B-A1B? Maple 20B-A1B is a sparse Mixture-of-Experts model. It has 20 billion parameters in total and activates about 1 billion per token. It runs live on CPU through TurboServe, with OneNew DB, to power Ask Aki on akigogikar.com.
How does this avoid GPU lock-in? One frozen CPU base model serves many small specialist adapters, so teams do not need a GPU checkpoint per department. Exact memory and throughput depend on concurrency and host CPUs; Aki scopes sizing per workload.

## Research and writing

Aki wrote the 2026 study "Adaptive Runge-Kutta Step Control Buys Training Loss, Not Generalization" (https://arxiv.org/abs/2607.14516). It is a compute-matched study of an RK-Adam optimizer. Its result is mixed: the method lowered training loss but did not generalize better. The code, data, and figures are public at https://github.com/akigogikar/RK4Optimizer.
Aki is the author of the book *Linearity, Nonlinearity, and Chaos*, under the byline Akhilesh Gogikar.
Aki's 2026 notebook is at https://akigogikar.com/writing/. It has seven December essays on fiction and economics, forecasting, machine learning, books and measurement, working notes, privacy and governance, and kindness and craft.
The research and the book are separate from the products. They are not parts of ActPass or OneNew.

## Press and speaking

Aki speaks about private AI built around organizations, deterministic permission boundaries for agent actions, customer-controlled infrastructure, and publishing inconvenient research results. Press, podcast, and speaking details are at https://akigogikar.com/press/.

## Pilots and talking to Aki

What does a pilot involve? A focused pilot is one of three things: a private OneNew workspace, sovereign CPU serving, or ActPass gates on an organization's agents. Aki can also give an architecture briefing.
What does Aki need before a first call? Three things: the organization, the deployment boundary (VPC, on-premises, or private tenant), and the actions that need human sign-off.
How do I reach Aki or arrange a call? Connect on LinkedIn (https://www.linkedin.com/in/akigogikar) or email aki@onenew.ai. Aki replies personally.
Ask Aki is a read-only AI guide. It is never Aki personally. It does not send email or book meetings. Pricing, commercial terms, compliance statements, and availability commitments come directly from Aki.
