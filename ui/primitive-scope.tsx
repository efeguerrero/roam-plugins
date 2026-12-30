import { type ReactNode, useLayoutEffect, useState } from "react";
import { UNSAFE_PortalProvider } from "react-aria";

type ScopeAccent = "mauve" | "blue" | "green" | "peach" | "pink" | "teal";

/** Keep the primitive theme on the local branch and its React Aria overlays, never on the host body. */
export function PrimitiveScope({
	children,
	accent = "mauve",
	as: Root = "div",
	withPortal = true,
}: {
	readonly children: ReactNode;
	readonly accent?: ScopeAccent;
	/** Use a span when the scope sits in a host row's phrasing content. */
	readonly as?: "div" | "span";
	/** Set to false for a surface containing only inline controls; it needs no body-level overlay host. */
	readonly withPortal?: boolean;
}) {
	const root = (
		<Root data-studio-ui="root" data-accent={accent}>
			{children}
		</Root>
	);
	return withPortal ? <PrimitivePortalScope accent={accent}>{root}</PrimitivePortalScope> : root;
}

function PrimitivePortalScope({ children, accent }: { readonly children: ReactNode; readonly accent: ScopeAccent }) {
	const [portal] = useState(() => document.createElement("div"));
	useLayoutEffect(() => {
		portal.dataset.studioUi = "portal";
		document.body.append(portal);
		return () => portal.remove();
	}, [portal]);
	useLayoutEffect(() => {
		portal.dataset.accent = accent;
	}, [portal, accent]);
	return <UNSAFE_PortalProvider getContainer={() => portal}>{children}</UNSAFE_PortalProvider>;
}
