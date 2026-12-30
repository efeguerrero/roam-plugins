import { type ReactNode, useLayoutEffect, useState } from "react";
import { UNSAFE_PortalProvider } from "react-aria";

/** Keep the primitive theme on the local branch and its React Aria overlays, never on the host body. */
export function PrimitiveScope({
	children,
	accent = "mauve",
}: {
	readonly children: ReactNode;
	readonly accent?: "mauve" | "blue" | "green" | "peach" | "pink" | "teal";
}) {
	const [portal] = useState(() => document.createElement("div"));
	useLayoutEffect(() => {
		portal.dataset.studioUi = "portal";
		document.body.append(portal);
		return () => portal.remove();
	}, [portal]);
	useLayoutEffect(() => {
		portal.dataset.accent = accent;
	}, [portal, accent]);
	return (
		<UNSAFE_PortalProvider getContainer={() => portal}>
			<div data-studio-ui="root" data-accent={accent}>
				{children}
			</div>
		</UNSAFE_PortalProvider>
	);
}
