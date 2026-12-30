import { ValueRow } from "@earendil-works/pi-roam/v1/web";
import type { CheckRowProps, SwitchRowProps } from "@earendil-works/pi-roam/v1/web/kit";
import { ChevronRightIcon } from "lucide-react";
import { type ReactNode, useId } from "react";
import { Checkbox, PrimitiveScope, Switch } from "../../shared/primitives.web.ts";
import layout from "./control-layout.module.css";

function ToggleRowLabel({
	id,
	label,
	href,
	available,
	readOnly,
}: {
	readonly id: string;
	readonly label: ReactNode;
	readonly href?: string;
	readonly available: boolean;
	readonly readOnly: boolean;
}) {
	if (href !== undefined) {
		return (
			<a className={`${layout.linkLabel} ${layout.rowPress}`} href={href} id={`${id}-label`}>
				{label}
			</a>
		);
	}
	return (
		<label
			className={available ? layout.rowPress : readOnly ? layout.readOnlyLabel : undefined}
			htmlFor={id}
			id={`${id}-label`}
		>
			{label}
		</label>
	);
}

function ToggleRow({
	kind,
	label,
	description,
	checked,
	onChange,
	disabled,
	href,
	more,
	Icon,
	data,
}: SwitchRowProps & { readonly kind: "switch" | "checkbox" }) {
	const id = useId();
	const Toggle = kind === "switch" ? Switch : Checkbox;
	const isDisabled = onChange === undefined || disabled === true;
	const descriptionId = description === undefined ? undefined : `${id}-description`;
	return (
		<ValueRow
			Icon={Icon}
			data={
				href === undefined ? undefined : { "data-studio-linked-switch": Icon === undefined ? "iconless" : "icon" }
			}
			more={href === undefined ? more : undefined}
			label={
				<ToggleRowLabel
					id={id}
					label={label}
					href={href}
					available={!isDisabled}
					readOnly={onChange === undefined}
				/>
			}
			description={descriptionId === undefined ? undefined : <span id={descriptionId}>{description}</span>}
			control={
				<>
					<PrimitiveScope as="span" withPortal={false}>
						<span className={layout.toggleEnd}>
							<Toggle
								{...data}
								id={id}
								aria-labelledby={`${id}-label`}
								aria-describedby={descriptionId}
								isSelected={checked}
								isDisabled={isDisabled}
								onChange={onChange}
							/>
						</span>
					</PrimitiveScope>
					{href === undefined ? null : <ChevronRightIcon aria-hidden="true" />}
				</>
			}
		/>
	);
}

/** A settings switch; an optional navigation link and the toggle are separate targets. */
export function StudioSwitchRow(props: SwitchRowProps) {
	return <ToggleRow {...props} kind="switch" />;
}

/** A settings checkbox; its words and the rest of the row activate the same native input. */
export function StudioCheckRow(props: CheckRowProps) {
	return <ToggleRow {...props} kind="checkbox" />;
}
