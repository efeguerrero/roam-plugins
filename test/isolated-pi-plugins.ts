import { cp, realpath } from "node:fs/promises";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

/** Publish Pi 1.12's plugin API contracts outside Studio's source root in an isolated test server. */
export async function copyPiBuiltInsForStudioTest(testRoot: string): Promise<string> {
	// The Pi 1.12 loader rejects imports from the source repo's own node_modules, including its published contracts.
	const config = import.meta.resolve("@earendil-works/pi-roam/tsconfig.plugin.json");
	const builtIn = join(await realpath(testRoot), "pi-plugins");
	await cp(fileURLToPath(new URL("../plugins/", config)), builtIn, { recursive: true });
	return builtIn;
}
