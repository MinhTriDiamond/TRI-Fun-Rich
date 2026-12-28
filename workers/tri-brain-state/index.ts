// TRI Brain Private Preview state Worker (28/12/2026).
// Hosts two separate SQLite Durable Object classes: budget/audit/
// idempotency/emergency authority and audit checkpoint store.
// No public routes: fetch always denies. Pages Preview reaches the
// objects only through bindings plus a server-only internal token.
// Simulation provider, model budget 0 USD, production never binds this.
import {
  TriBrainCheckpointDurableObject,
  TriBrainStateDurableObject,
} from "../../src/brain/layer2a";

export { TriBrainCheckpointDurableObject, TriBrainStateDurableObject };

export default {
  async fetch(): Promise<Response> {
    return Response.json(
      { ok: false, reason: "private-preview-state-worker-no-public-routes" },
      { status: 404 },
    );
  },
};
