import { ChoiceRow, RowList, useNarrowViewport, usePopup, ValueRow } from "@earendil-works/pi-roam/v1/web";
import type { PickRowProps } from "@earendil-works/pi-roam/v1/web/kit";
import { CheckIcon } from "lucide-react";
import { useId, useLayoutEffect, useState } from "react";
import {
	PrimitiveScope,
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from "../../shared/primitives.web.ts";
import layout from "./control-layout.module.css";
import styles from "./control-sheet.module.css";
import { ControlSheet } from "./control-sheet.tsx";

type EditablePick = PickRowProps<string> & { readonly onPick: (key: string) => void; readonly shown: string };

/** Settings choices: keep native read-only rows and phone sheets; use the Studio Select for anchored choices. */
export function StudioPickRow(props: PickRowProps<string>) {
	const narrow = useNarrowViewport();
	const { data, description, label, onPick, options, value, placeholder, presentation } = props;
	const shown = options.find((option) => option.value === value)?.label ?? placeholder ?? "";
	if (onPick === undefined) return <ValueRow data={data} description={description} label={label} value={shown} />;
	return narrow && presentation !== "dropdown" ? (
		<PhonePickRow {...props} onPick={onPick} shown={shown} />
	) : (
		<AnchoredPickRow {...props} onPick={onPick} shown={shown} />
	);
}

function PhonePickRow({ label, description, shown, options, value, onPick, data }: EditablePick) {
	const [open, setOpen] = useState(false);
	return (
		<>
			<ValueRow label={label} description={description} data={data} value={shown} onChoose={() => setOpen(true)} />
			{open ? (
				<ControlSheet onClose={() => setOpen(false)} data={{ "data-pick-sheet": "" }}>
					{(close, Title) => (
						<div className={styles.content}>
							<Title className={styles.heading}>{label}</Title>
							<RowList>
								{options.map((option) => (
									<ChoiceRow
										key={option.value}
										Icon={undefined}
										name={option.label}
										current={option.value === value}
										end={option.value === value ? <CheckIcon aria-hidden="true" /> : undefined}
										data={{ "data-pick-option": option.value }}
										onChoose={() => {
											if (option.value !== value) onPick(option.value);
											close();
										}}
									/>
								))}
							</RowList>
						</div>
					)}
				</ControlSheet>
			) : null}
		</>
	);
}

function AnchoredPickRow({
	label,
	description,
	options,
	value,
	shown,
	onPick,
	data,
	presentation,
	pending,
}: EditablePick) {
	const id = useId();
	const popup = usePopup();
	const [openedAt, setOpenedAt] = useState(value);
	const keys = options.map((option) => option.value);
	const selected = keys.includes(value) ? value : null;
	const canOpen = !pending && keys.length > 0;
	const open = popup.open && canOpen && openedAt === value;
	useLayoutEffect(() => {
		if (popup.open && !open) popup.onOpenChange(false);
	}, [popup, open]);
	const descriptionId = description === undefined ? undefined : `${id}-description`;
	return (
		<ValueRow
			label={<span id={`${id}-label`}>{label}</span>}
			description={descriptionId === undefined ? undefined : <span id={descriptionId}>{description}</span>}
			data={data}
			control={
				<PrimitiveScope>
					<div className={layout.choiceEnd}>
						<Select
							aria-labelledby={`${id}-label`}
							aria-describedby={descriptionId}
							className="max-w-full"
							isOpen={open}
							onOpenChange={(next) => {
								if (next && !canOpen) return;
								if (next) setOpenedAt(value);
								popup.onOpenChange(next);
							}}
							onChange={(next) => {
								if (canOpen && typeof next === "string" && next !== value && keys.includes(next)) onPick(next);
							}}
							value={selected}
							placeholder={shown}
						>
							<SelectTrigger
								className={`${presentation === "dropdown" || !canOpen ? "" : layout.rowPress} min-w-0 bg-muted aria-disabled:cursor-default aria-disabled:opacity-50 dark:bg-muted dark:hover:bg-input`}
								aria-disabled={!canOpen || undefined}
							>
								<SelectValue className="min-w-0 truncate" />
							</SelectTrigger>
							<SelectContent placement="bottom end" className="max-w-[min(24rem,90vw)]">
								{options.map((option) => (
									<SelectItem
										key={option.value}
										id={option.value}
										data-pick-option={option.value}
										className="*:first:whitespace-normal"
									>
										{option.label}
									</SelectItem>
								))}
							</SelectContent>
						</Select>
					</div>
				</PrimitiveScope>
			}
		/>
	);
}
