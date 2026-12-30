// Emit static tokens and registrations together. Consumer bundles contain no React Aria implementation.
import { readFileSync, writeFileSync } from "node:fs";
import ts from "typescript";

const source = ts.createSourceFile("primitives.ts", readFileSync("ui/primitives.ts", "utf8"), ts.ScriptTarget.Latest);
const names = source.statements.flatMap((statement) => {
	if (!ts.isExportDeclaration(statement) || !statement.exportClause || !ts.isNamedExports(statement.exportClause))
		throw new Error("Use named component exports in ui/primitives.ts");
	return statement.exportClause.elements.map((part) => part.name.text);
});
const banner = "// Generated from ui/primitives.ts by npm run build.\n";
writeFileSync(
	"shared/primitives.web.ts",
	banner +
		`import { plugin } from "@earendil-works/pi-roam/v1/web";
import type { ComponentProps } from "react";
import type * as Kit from "../ui/primitives.ts";

const studio = plugin("studio.primitives");
const token = <T extends keyof typeof Kit>(name: string) => studio.component<ComponentProps<(typeof Kit)[T]>>(name);

` +
		names
			.map(
				(name) =>
					`export const ${name} = token<"${name}">("${name.replace(/([a-z])([A-Z])/g, "$1-$2").toLowerCase()}");\n`,
			)
			.join(""),
);
writeFileSync(
	"plugins/primitives/registry.ts",
	banner +
		`import { componentOf } from "@earendil-works/pi-roam/v1/web";
import * as tokens from "../../shared/primitives.web.ts";
import * as kit from "../../ui/primitives.ts";

export const primitiveComponents = [\n` +
		names.map((name) => `\tcomponentOf(tokens.${name}, kit.${name}),\n`).join("") +
		"];\n",
);
