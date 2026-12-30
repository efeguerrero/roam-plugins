import { Drawer, Modal } from "@earendil-works/elanor-react";
import { useNarrowViewport } from "@earendil-works/pi-roam/v1/web";
import { CommandScopeProvider, useDialog, useOverlayCommandScope } from "@earendil-works/pi-roam/v1/web/kit";
import { type ComponentType, Fragment, type ReactNode, type RefObject } from "react";
import styles from "./control-sheet.module.css";

type ControlSheetProps = {
	readonly onClose: () => void;
	readonly data: Readonly<Record<`data-${string}`, string>>;
	readonly busy?: boolean;
	readonly initialFocus?: RefObject<HTMLElement | null>;
	readonly children: (
		close: () => void,
		Title: ComponentType<{ className?: string; children: ReactNode }>,
		Describe: ComponentType<{ className?: string; children: ReactNode }>,
	) => ReactNode;
};

/** A short Pi sheet: use the host's history, native focus trap and swipeable drawer rather than a second overlay system. */
export function ControlSheet({ onClose, ...props }: ControlSheetProps) {
	const { sheet, open } = useDialog(onClose);
	return open ? <ControlSheetFrame {...props} close={sheet.close} /> : null;
}

function ControlSheetFrame({
	close,
	data,
	busy,
	initialFocus,
	children,
}: Omit<ControlSheetProps, "onClose"> & { readonly close: () => void }) {
	const narrow = useNarrowViewport();
	const scope = useOverlayCommandScope();
	const dismiss = (open: boolean) => {
		if (!open && !busy) close();
	};
	// As in Pi, Android resizes the page for its keyboard and does not need a virtual-keyboard provider.
	const DrawerKeyboard = /Android/.test(navigator.userAgent) ? Fragment : Drawer.VirtualKeyboardProvider;
	return narrow ? (
		<Drawer.Root open onOpenChange={dismiss}>
			<DrawerKeyboard>
				<Drawer.Portal>
					<Drawer.Backdrop />
					<Drawer.Viewport className={styles.viewport}>
						<Drawer.Popup ref={scope.ref} initialFocus={initialFocus} className={styles.drawer} {...data}>
							<span aria-hidden="true" className={styles.handle} data-things-drawer-handle="" />
							<CommandScopeProvider scope={scope}>
								{children(close, Drawer.Title, Drawer.Description)}
							</CommandScopeProvider>
						</Drawer.Popup>
					</Drawer.Viewport>
				</Drawer.Portal>
			</DrawerKeyboard>
		</Drawer.Root>
	) : (
		<Modal.Root open onOpenChange={dismiss}>
			<Modal.Portal>
				<Modal.Backdrop variant="blur" />
				<Modal.Viewport>
					<Modal.Popup ref={scope.ref} initialFocus={initialFocus} className={styles.modal} {...data}>
						<CommandScopeProvider scope={scope}>
							{children(close, Modal.Title, Modal.Description)}
						</CommandScopeProvider>
					</Modal.Popup>
				</Modal.Viewport>
			</Modal.Portal>
		</Modal.Root>
	);
}
