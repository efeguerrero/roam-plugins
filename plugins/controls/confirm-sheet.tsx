import { withAbortSignal } from "@earendil-works/pi-roam/v1";
import { ErrorLine, useAction, useMessages } from "@earendil-works/pi-roam/v1/web";
import type { ConfirmSheetProps } from "@earendil-works/pi-roam/v1/web/kit";
import { useLayoutEffect, useRef } from "react";
import { Button, PrimitiveScope, Spinner } from "../../shared/primitives.web.ts";
import styles from "./control-sheet.module.css";
import { ControlSheet } from "./control-sheet.tsx";
import { controlsPlugin } from "./plugin.ts";

/** Confirmation button copy in Pi's message catalog format. */
export const controlsMessages = controlsPlugin.messages({ en: { cancel: "Cancel" } }, "controls");

/** A confirmation that preserves Pi's action, error, Back and unmount semantics. */
export function StudioConfirmSheet({
	title,
	text,
	act,
	danger = true,
	onConfirm,
	onClose,
	children,
	data,
}: ConfirmSheetProps) {
	const { t } = useMessages(controlsMessages);
	const action = useAction();
	const running = useRef<AbortController | undefined>(undefined);
	const mounted = useRef(false);
	const cancel = useRef<HTMLButtonElement>(null);
	useLayoutEffect(() => {
		mounted.current = true;
		return () => {
			mounted.current = false;
		};
	}, []);
	const ended = () => {
		// Back while shown cancels the act's context. Unmount with the owner (e.g. it was deleted) doesn't.
		if (mounted.current) running.current?.abort();
		onClose();
	};
	const confirm = (close: () => void) => {
		void action.run(async (ctx) => {
			const abort = new AbortController();
			running.current = abort;
			try {
				await onConfirm(withAbortSignal(abort.signal, ctx));
			} finally {
				running.current = undefined;
			}
			// Closing can synchronously call ended; a successful action is no longer in flight.
			if (!abort.signal.aborted) close();
		});
	};
	return (
		<ControlSheet
			busy={action.pending}
			initialFocus={cancel}
			data={{ "data-things-confirm": "", ...data }}
			onClose={ended}
		>
			{(close, Title, Describe) => (
				<div className={styles.content} aria-busy={action.pending || undefined}>
					<Title className={styles.heading}>{title}</Title>
					<Describe className={styles.description}>{text}</Describe>
					{children}
					<ErrorLine text={action.error} />
					<PrimitiveScope withPortal={false}>
						<div className={styles.actions}>
							<Button
								ref={cancel}
								type="button"
								variant="secondary"
								isDisabled={action.pending}
								onPress={close}
								data-things-confirm-cancel=""
							>
								{t("cancel")}
							</Button>
							<Button
								type="button"
								variant={danger ? "destructive" : "default"}
								className={
									danger
										? "bg-destructive text-primary-foreground hover:bg-destructive/90 dark:bg-destructive dark:hover:bg-destructive/90"
										: undefined
								}
								isDisabled={action.pending}
								onPress={() => confirm(close)}
								data-things-confirm-go=""
							>
								{action.pending ? <Spinner aria-hidden="true" /> : null}
								{act}
							</Button>
						</div>
					</PrimitiveScope>
				</div>
			)}
		</ControlSheet>
	);
}
