// TRI Admin Control - flexible hybrid routing (Tri approved 28/12/2026).
// Admin toggles never grant a key, budget, or real-call permission by
// themselves: enabling a real provider/model also requires server-side
// configured + approved capability facts, a versioned approval record,
// audit, and rollback history. Default: only Simulation enabled, budget 0.
// Canonical provider/model ID is "simulation" (Simulation - Mô phỏng).
// The pre-rename technical ID is accepted only as a legacy alias in
// stored config, env and capability facts, then normalized away; it is
// never used as a display label.

export type RouteRole = "primary" | "fallback" | "specialist" | "off";

export interface ModelControl {
  provider: string;
  model: string;
  labelVi: string;
  labelEn: string;
  enabled: boolean;
  role: RouteRole;
  priceModel: string;
  configured: boolean;
  approved: boolean;
}

export interface ProviderControl {
  provider: string;
  labelVi: string;
  labelEn: string;
  enabled: boolean;
  configured: boolean;
  approved: boolean;
}

export interface BrainControlConfig {
  version: number;
  approvalId: string;
  updatedBy: string;
  updatedAtUtc: string;
  fallbackEnabled: boolean;
  providers: ProviderControl[];
  models: ModelControl[];
}

export const DEFAULT_BRAIN_CONTROL: BrainControlConfig = {
  version: 1,
  approvalId: "layer-2a-integration-simulation-only",
  updatedBy: "system-default",
  updatedAtUtc: "2026-12-28T00:00:00.000Z",
  fallbackEnabled: false,
  providers: [
    { provider: "simulation", labelVi: "Simulation - Mô phỏng", labelEn: "Simulation Provider", enabled: true, configured: true, approved: true },
    { provider: "angel-ai", labelVi: "ANGEL AI - Nguồn tri thức hỗ trợ TRI", labelEn: "ANGEL AI - Supporting knowledge source", enabled: false, configured: false, approved: false },
    { provider: "meta-model-api", labelVi: "Meta Model API - Muse", labelEn: "Meta Model API - Muse", enabled: false, configured: false, approved: false },
    { provider: "google-gemini", labelVi: "Google Gemini", labelEn: "Google Gemini", enabled: false, configured: false, approved: false },
    { provider: "openai", labelVi: "OpenAI", labelEn: "OpenAI", enabled: false, configured: false, approved: false },
  ],
  models: [
    { provider: "simulation", model: "simulation", labelVi: "Simulation - Mô phỏng kiểm thử tích hợp", labelEn: "Simulation - Integration Test", enabled: true, role: "primary", priceModel: "mock", configured: true, approved: true },
    { provider: "angel-ai", model: "angel-ai", labelVi: "ANGEL AI - Học tri thức cho TRI", labelEn: "ANGEL AI - Knowledge for TRI", enabled: false, role: "off", priceModel: "mock", configured: false, approved: false },
    { provider: "meta-model-api", model: "muse-ember-1.1", labelVi: "Muse Ember 1.1 - Việc nhẹ, định tuyến", labelEn: "Muse Ember 1.1 - Light tasks, routing", enabled: false, role: "specialist", priceModel: "muse-ember-1.1", configured: false, approved: false },
    { provider: "meta-model-api", model: "muse-spark-1.3", labelVi: "Muse Spark 1.3 - Chính hằng ngày", labelEn: "Muse Spark 1.3 - Daily primary", enabled: false, role: "primary", priceModel: "muse-spark-1.3", configured: false, approved: false },
    { provider: "meta-model-api", model: "muse-wonder-1.0", labelVi: "Muse Wonder 1.0 - Việc khó, đang khóa", labelEn: "Muse Wonder 1.0 - Hard tasks, locked", enabled: false, role: "specialist", priceModel: "muse-wonder-1.0", configured: false, approved: false },
    { provider: "google-gemini", model: "gemini-3.5-flash-lite", labelVi: "Gemini 3.5 Flash-Lite - Nguồn chuyên biệt chi phí thấp", labelEn: "Gemini 3.5 Flash-Lite - Low-cost specialist", enabled: false, role: "specialist", priceModel: "gemini-3.5-flash-lite", configured: false, approved: false },
    { provider: "openai", model: "gpt-6-luna", labelVi: "GPT-6 Luna - Nguồn chuyên biệt chi phí thấp", labelEn: "GPT-6 Luna - Low-cost specialist", enabled: false, role: "specialist", priceModel: "gpt-6-luna", configured: false, approved: false },
  ],
};

const CODE = /^[a-z0-9][a-z0-9:._-]{1,95}$/;

export interface CapabilityFacts {
  // Server-side facts only (env/secret presence + approvals). The admin
  // UI can never set these.
  providers: Record<string, { configured: boolean; approved: boolean }>;
  models: Record<string, { configured: boolean; approved: boolean }>;
}

export const SIMULATION_ONLY_CAPABILITIES: CapabilityFacts = {
  providers: { simulation: { configured: true, approved: true } },
  models: { "simulation/simulation": { configured: true, approved: true } },
};
// Legacy export alias for older imports; display name is Simulation.
export const FAKE_ONLY_CAPABILITIES = SIMULATION_ONLY_CAPABILITIES;

const LEGACY_SIMULATION_ID = "fake";
export const normalizeSimulationId = (id: string) =>
  id === LEGACY_SIMULATION_ID ? "simulation" : id;
const normalizeLabel = (label: string) =>
  label.replace(/Fake/g, "Simulation").replace(/fake/g, "simulation")
    .replace("Nhà cung cấp giả lập", "Simulation - Mô phỏng");
export function normalizeBrainControlConfig(
  config: BrainControlConfig,
): BrainControlConfig {
  const copy = structuredClone(config);
  copy.approvalId = copy.approvalId.replace(/fake/g, "simulation");
  copy.providers = copy.providers.map((p) => ({
    ...p,
    provider: normalizeSimulationId(p.provider),
    labelVi: p.provider === LEGACY_SIMULATION_ID || p.provider === "simulation"
      ? "Simulation - Mô phỏng" : normalizeLabel(p.labelVi),
    labelEn: p.provider === LEGACY_SIMULATION_ID || p.provider === "simulation"
      ? "Simulation Provider" : normalizeLabel(p.labelEn),
  }));
  if (!copy.providers.some((p) => p.provider === "angel-ai")) {
    copy.providers.push(structuredClone(DEFAULT_BRAIN_CONTROL.providers.find((p) => p.provider === "angel-ai")!));
  }
  if (!copy.models.some((m) => m.provider === "angel-ai" && m.model === "angel-ai")) {
    copy.models.push(structuredClone(DEFAULT_BRAIN_CONTROL.models.find((m) => m.provider === "angel-ai")!));
  }
  // Replace the two pre-approval placeholder IDs with the exact
  // low-cost models Tri approved for Private Preview testing. Their
  // enabled/role state is preserved; capability facts still decide
  // whether either route may run.
  copy.models = copy.models.map((m) => {
    if (m.provider === "google-gemini" && m.model === "gemini-specialist") {
      const replacement = DEFAULT_BRAIN_CONTROL.models.find((x) => x.model === "gemini-3.5-flash-lite")!;
      return { ...m, model: replacement.model, labelVi: replacement.labelVi,
        labelEn: replacement.labelEn, priceModel: replacement.priceModel };
    }
    if (m.provider === "openai" && m.model === "openai-specialist") {
      const replacement = DEFAULT_BRAIN_CONTROL.models.find((x) => x.model === "gpt-6-luna")!;
      return { ...m, model: replacement.model, labelVi: replacement.labelVi,
        labelEn: replacement.labelEn, priceModel: replacement.priceModel };
    }
    return m;
  });
  for (const provider of DEFAULT_BRAIN_CONTROL.providers) {
    if (!copy.providers.some((p) => p.provider === provider.provider)) {
      copy.providers.push(structuredClone(provider));
    }
  }
  for (const model of DEFAULT_BRAIN_CONTROL.models) {
    if (!copy.models.some((m) => m.provider === model.provider && m.model === model.model)) {
      copy.models.push(structuredClone(model));
    }
  }
  copy.models = copy.models.map((m) => ({
    ...m,
    provider: normalizeSimulationId(m.provider),
    model: normalizeSimulationId(m.model),
    labelVi: m.model === LEGACY_SIMULATION_ID || m.model === "simulation"
      ? "Simulation - Mô phỏng kiểm thử tích hợp" : normalizeLabel(m.labelVi),
    labelEn: m.model === LEGACY_SIMULATION_ID || m.model === "simulation"
      ? "Simulation - Integration Test" : normalizeLabel(m.labelEn),
  }));
  return copy;
}
function normalizeCapabilityFacts(facts: CapabilityFacts): CapabilityFacts {
  const providers: CapabilityFacts["providers"] = {};
  for (const [k, v] of Object.entries(facts.providers)) {
    providers[normalizeSimulationId(k)] = v;
  }
  const models: CapabilityFacts["models"] = {};
  for (const [k, v] of Object.entries(facts.models)) {
    const [provider, ...rest] = k.split("/");
    models[`${normalizeSimulationId(provider)}/${normalizeSimulationId(rest.join("/"))}`] = v;
  }
  return { providers, models };
}

export function migrateAngelPreviewControl(
  config: BrainControlConfig,
  facts: CapabilityFacts,
): BrainControlConfig | null {
  config = normalizeBrainControlConfig(config);
  facts = normalizeCapabilityFacts(facts);
  const angelFact = facts.providers["angel-ai"];
  const angelModelFact = facts.models["angel-ai/angel-ai"];
  const angelStored = config.models.find((m) => m.provider === "angel-ai");
  const simulationPrimary = config.models.some((m) =>
    m.provider === "simulation" && m.enabled && m.role === "primary");
  const realPrimary = config.models.some((m) =>
    m.provider !== "simulation" && m.provider !== "angel-ai" &&
    m.enabled && m.role === "primary");
  // A config written by an explicit Admin update/rollback (approvalId
  // admin-control-vN-... / admin-rollback-vN-...), Layer 2B activation,
  // or by this migration itself is an operator decision: never
  // re-enable ANGEL over it. A Simulation-primary stored config with
  // no such marker is stale legacy state, even if some system path
  // touched updatedAtUtc after Tri approved the Preview route; the
  // timestamp alone must not strand the approved ANGEL route.
  const updatedMs = Date.parse(config.updatedAtUtc);
  const deliberateOperatorChoice =
    config.updatedBy.includes("@") &&
    Number.isFinite(updatedMs) &&
    updatedMs >= Date.parse("2026-12-28T17:00:00.000Z");
  const explicitOperatorDecision =
    /^admin-(control|rollback)-v\d+-/.test(config.approvalId) ||
    /^layer2b-admin-v\d+-/.test(config.approvalId) ||
    /^provider-package-admin-v\d+-/.test(config.approvalId) ||
    deliberateOperatorChoice ||
    config.approvalId === "tri-angel-preview-approved-2026-12-29";
  const angelProvider = config.providers.find((p) => p.provider === "angel-ai");
  const angelAlreadyPrimary = Boolean(angelProvider?.enabled &&
    angelStored?.enabled && angelStored.role === "primary");
  if (explicitOperatorDecision ||
      !angelFact?.configured || !angelFact.approved ||
      !angelModelFact?.configured || !angelModelFact.approved ||
      !simulationPrimary || realPrimary || !angelStored || angelAlreadyPrimary) {
    return null;
  }
  return {
    ...config,
    version: config.version + 1,
    approvalId: "tri-angel-preview-approved-2026-12-29",
    updatedBy: "tri-approved-preview-route",
    updatedAtUtc: new Date().toISOString(),
    fallbackEnabled: false,
    providers: config.providers.map((provider) => ({
      ...provider, enabled: provider.provider === "angel-ai",
    })),
    models: config.models.map((model) => model.provider === "angel-ai"
      ? { ...model, enabled: true, role: "primary" as const }
      : { ...model, enabled: false, role: "off" as const }),
  };
}

export function applyCapabilities(
  config: BrainControlConfig,
  facts: CapabilityFacts,
): BrainControlConfig {
  config = normalizeBrainControlConfig(config);
  facts = normalizeCapabilityFacts(facts);
  return {
    ...structuredClone(config),
    providers: config.providers.map((p) => ({
      ...p,
      configured: facts.providers[p.provider]?.configured ?? false,
      approved: facts.providers[p.provider]?.approved ?? false,
    })),
    models: config.models.map((m) => ({
      ...m,
      configured: facts.models[`${m.provider}/${m.model}`]?.configured ?? false,
      approved: facts.models[`${m.provider}/${m.model}`]?.approved ?? false,
    })),
  };
}

// Canonical approval content: routing content and target version only.
// Volatile approvalId, updatedBy and updatedAtUtc are deliberately
// excluded because they are assigned when the approved change is
// applied. Provider/model order and object key order never affect it.
export function canonicalBrainControlConfig(
  config: BrainControlConfig,
): string {
  config = normalizeBrainControlConfig(config);
  const providers = [...config.providers]
    .sort((a, b) => a.provider.localeCompare(b.provider))
    .map((p) => ({
      provider: p.provider,
      labelVi: p.labelVi,
      labelEn: p.labelEn,
      enabled: p.enabled,
      configured: p.configured,
      approved: p.approved,
    }));
  const models = [...config.models]
    .sort((a, b) =>
      `${a.provider}/${a.model}`.localeCompare(`${b.provider}/${b.model}`))
    .map((m) => ({
      provider: m.provider,
      model: m.model,
      labelVi: m.labelVi,
      labelEn: m.labelEn,
      enabled: m.enabled,
      role: m.role,
      priceModel: m.priceModel,
      configured: m.configured,
      approved: m.approved,
    }));
  return JSON.stringify({
    version: config.version,
    fallbackEnabled: config.fallbackEnabled,
    providers,
    models,
  });
}

export function validateControlConfig(
  config: BrainControlConfig,
): { ok: boolean; errors: string[] } {
  config = normalizeBrainControlConfig(config);
  const errors: string[] = [];
  if (!Number.isInteger(config.version) || config.version < 1) {
    errors.push("version-invalid");
  }
  if (!CODE.test(config.approvalId)) errors.push("approval-id-invalid");
  const providerKeys = new Set<string>();
  for (const p of config.providers) {
    if (!CODE.test(p.provider) || providerKeys.has(p.provider)) {
      errors.push(`provider-invalid:${p.provider}`);
    }
    providerKeys.add(p.provider);
    if (p.enabled && (!p.configured || !p.approved)) {
      errors.push(`provider-not-configured-or-approved:${p.provider}`);
    }
  }
  const modelKeys = new Set<string>();
  let primaries = 0;
  for (const m of config.models) {
    const key = `${m.provider}/${m.model}`;
    if (!CODE.test(m.provider) || !CODE.test(m.model) || modelKeys.has(key)) {
      errors.push(`model-invalid:${key}`);
    }
    modelKeys.add(key);
    if (!providerKeys.has(m.provider)) errors.push(`model-provider-unknown:${key}`);
    const provider = config.providers.find((p) => p.provider === m.provider);
    if (m.enabled && (!m.configured || !m.approved)) {
      errors.push(`model-not-configured-or-approved:${key}`);
    }
    if (m.enabled && provider && !provider.enabled) {
      errors.push(`model-provider-disabled:${key}`);
    }
    if (m.enabled && m.role === "primary") primaries += 1;
    if (m.model === "muse-wonder-1.0" && m.enabled && !m.approved) {
      errors.push("wonder-locked");
    }
  }
  if (primaries !== 1) errors.push("exactly-one-enabled-primary-required");
  // Pilot hard lock: fallback cannot be enabled until a later layer
  // gives every attempt its own reservation, usage and settlement.
  if (config.fallbackEnabled) errors.push("fallback-hard-locked-in-pilot");
  if (config.models.some((m) => m.enabled && m.role === "fallback")) {
    errors.push("fallback-role-hard-locked-in-pilot");
  }
  return { ok: errors.length === 0, errors };
}

export function selectRoute(
  config: BrainControlConfig,
  requestedModel: string,
): ModelControl | null {
  config = normalizeBrainControlConfig(config);
  requestedModel = normalizeSimulationId(requestedModel);
  const enabled = config.models.filter((m) => {
    const provider = config.providers.find((p) => p.provider === m.provider);
    return m.enabled && provider?.enabled && m.configured && m.approved &&
      provider.configured && provider.approved;
  });
  if (requestedModel && requestedModel !== "auto") {
    return enabled.find((m) => m.model === requestedModel) ?? null;
  }
  return enabled.find((m) => m.role === "primary") ?? null;
}

export const LAYER2B_PACKAGE = {
  provider: "meta-model-api",
  model: "muse-spark-1.3",
  dailyCapUsd: 0.5,
  monthlyCapUsd: 10,
  maxInputTokens: 8000,
  maxOutputTokens: 2000,
  concurrency: 1,
  fallbackEnabled: false,
  automaticRetry: false,
  angelAiKnowledgeEnabled: false,
} as const;

// Exact one-touch Layer 2B routing. Simulation is disabled rather
// than kept as a silent fallback; Ember, Wonder, Gemini and OpenAI
// remain off. Capability facts are applied by the Durable authority.
export function buildLayer2BControl(
  current: BrainControlConfig,
  approvalId: string,
  updatedBy: string,
  updatedAtUtc: string,
): BrainControlConfig {
  const base = normalizeBrainControlConfig(structuredClone(current));
  return {
    ...base,
    version: current.version + 1,
    approvalId,
    updatedBy,
    updatedAtUtc,
    fallbackEnabled: false,
    providers: base.providers.map((provider) => ({
      ...provider,
      enabled: provider.provider === LAYER2B_PACKAGE.provider,
    })),
    models: base.models.map((model) => {
      const selected = model.provider === LAYER2B_PACKAGE.provider &&
        model.model === LAYER2B_PACKAGE.model;
      return {
        ...model,
        enabled: selected,
        role: selected ? "primary" as const : "off" as const,
      };
    }),
  };
}

export function isLayer2BControl(config: BrainControlConfig): boolean {
  const normalized = normalizeBrainControlConfig(config);
  return !normalized.fallbackEnabled &&
    normalized.providers.every((provider) =>
      provider.enabled === (provider.provider === LAYER2B_PACKAGE.provider)) &&
    normalized.models.every((model) => {
      const selected = model.provider === LAYER2B_PACKAGE.provider &&
        model.model === LAYER2B_PACKAGE.model;
      return model.enabled === selected &&
        model.role === (selected ? "primary" : "off");
    });
}


// Tri approved 30/12/2026: test Gemini, OpenAI and Muse on Private
// Preview only, each capped at 0.50 USD/day and 10 USD/month in TRI
// Brain. ANGEL AI remains primary; the three paid sources are explicit
// specialists. Spark and Wonder stay off in this low-cost round.
export const PROVIDER_PACKAGE = {
  dailyCapUsd: 0.5,
  monthlyCapUsd: 10,
  totalDailyCapUsd: 1.5,
  totalMonthlyCapUsd: 30,
  maxInputTokens: 8000,
  maxOutputTokens: 2000,
  concurrency: 1,
  fallbackEnabled: false,
  automaticRetry: false,
  routes: [
    { provider: "google-gemini", model: "gemini-3.5-flash-lite" },
    { provider: "openai", model: "gpt-6-luna" },
    { provider: "meta-model-api", model: "muse-ember-1.1" },
  ],
} as const;

export function buildProviderPackageControl(
  current: BrainControlConfig,
  approvalId: string,
  updatedBy: string,
  updatedAtUtc: string,
  angelReady = true,
): BrainControlConfig {
  const base = normalizeBrainControlConfig(structuredClone(current));
  const paidProviders = new Set<string>(PROVIDER_PACKAGE.routes.map((r) => r.provider));
  const paidModels = new Set<string>(PROVIDER_PACKAGE.routes.map((r) => `${r.provider}/${r.model}`));
  return {
    ...base,
    version: current.version + 1,
    approvalId,
    updatedBy,
    updatedAtUtc,
    fallbackEnabled: false,
    providers: base.providers.map((provider) => ({
      ...provider,
      enabled: (angelReady && provider.provider === "angel-ai") ||
        paidProviders.has(provider.provider),
    })),
    models: base.models.map((model) => {
      const key = `${model.provider}/${model.model}`;
      if (model.provider === "angel-ai" && model.model === "angel-ai") {
        return angelReady
          ? { ...model, enabled: true, role: "primary" as const }
          : { ...model, enabled: false, role: "off" as const };
      }
      if (paidModels.has(key)) {
        return {
          ...model,
          enabled: true,
          role: !angelReady && key === "meta-model-api/muse-ember-1.1"
            ? "primary" as const : "specialist" as const,
        };
      }
      return { ...model, enabled: false, role: "off" as const };
    }),
  };
}

export function isProviderPackageControl(config: BrainControlConfig): boolean {
  const normalized = normalizeBrainControlConfig(config);
  const paidProviders = new Set<string>(PROVIDER_PACKAGE.routes.map((r) => r.provider));
  const paidModels = new Set<string>(PROVIDER_PACKAGE.routes.map((r) => `${r.provider}/${r.model}`));
  const angelEnabled = normalized.providers.some((provider) =>
    provider.provider === "angel-ai" && provider.enabled);
  return !normalized.fallbackEnabled &&
    normalized.providers.every((provider) =>
      provider.enabled === ((angelEnabled && provider.provider === "angel-ai") ||
        paidProviders.has(provider.provider))) &&
    normalized.models.every((model) => {
      const key = `${model.provider}/${model.model}`;
      if (model.provider === "angel-ai" && model.model === "angel-ai") {
        return angelEnabled
          ? model.enabled && model.role === "primary"
          : !model.enabled && model.role === "off";
      }
      if (paidModels.has(key)) {
        return model.enabled && model.role ===
          (!angelEnabled && key === "meta-model-api/muse-ember-1.1"
            ? "primary" : "specialist");
      }
      return !model.enabled && model.role === "off";
    });
}

// Provider-package approval is distinct from each source's current
// Admin on/off state. Disabling one paid source must isolate only
// that source; it must not revoke capability approval for ANGEL AI or
// the other paid sources. Extra enabled routes still fail closed.
export function isProviderPackageRoutingControl(
  config: BrainControlConfig,
): boolean {
  const normalized = normalizeBrainControlConfig(config);
  const paidProviders = new Set<string>(PROVIDER_PACKAGE.routes.map((r) => r.provider));
  const paidModels = new Set<string>(PROVIDER_PACKAGE.routes.map((r) => `${r.provider}/${r.model}`));
  const angelEnabled = normalized.providers.some((provider) =>
    provider.provider === "angel-ai" && provider.enabled);
  return !normalized.fallbackEnabled &&
    normalized.providers.every((provider) =>
      provider.provider === "angel-ai"
        ? true
        : paidProviders.has(provider.provider)
          ? true
          : !provider.enabled) &&
    normalized.models.every((model) => {
      const key = `${model.provider}/${model.model}`;
      if (model.provider === "angel-ai" && model.model === "angel-ai") {
        return angelEnabled
          ? model.enabled && model.role === "primary"
          : !model.enabled && model.role === "off";
      }
      if (paidModels.has(key)) {
        const expectedRole = !angelEnabled &&
          key === "meta-model-api/muse-ember-1.1" ? "primary" : "specialist";
        return model.role === expectedRole &&
          (!model.enabled || normalized.providers.find(
            (provider) => provider.provider === model.provider)?.enabled === true);
      }
      return !model.enabled && model.role === "off";
    });
}

export function selectFallback(
  config: BrainControlConfig,
  failed: ModelControl,
): ModelControl | null {
  // Hard-locked for TRI First Conversation pilot, regardless of UI/API.
  void config; void failed;
  return null;
}
