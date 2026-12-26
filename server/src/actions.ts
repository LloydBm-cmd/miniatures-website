import type { ActionsModule } from "@hatch/space-sdk";

// The site has no server actions. Quest progress, game best score and
// studio creations live on the visitor device, and outbound links carry
// people to X and OpenSea.
export const Actions = {} satisfies ActionsModule;
