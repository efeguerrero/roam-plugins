import { QUERY_MAX } from "@earendil-works/pi-roam/v1";
import { useNarrowViewport, ValueRow } from "@earendil-works/pi-roam/v1/web";
import type { InputRowProps, SearchFieldProps } from "@earendil-works/pi-roam/v1/web/kit";
import { CircleAlertIcon, SearchIcon, XIcon } from "lucide-react";
import { useId, useRef } from "react";
import {
	Input,
	InputGroup,
	InputGroupAddon,
	InputGroupButton,
	InputGroupInput,
	PrimitiveScope,
} from "../../shared/primitives.web.ts";
import layout from "./control-layout.module.css";

/** A labeled text or secret field; the owner's submit callback and trailing control stay in place. */
export function StudioInputRow({
	label,
	description,
	value,
	onChange,
	onSubmit,
	placeholder,
	secret = false,
	autoFocus = false,
	end,
	data,
}: InputRowProps) {
	const id = useId();
	const descriptionId = description === undefined ? undefined : `${id}-description`;
	return (
		<ValueRow
			label={
				<label className={layout.inputLabel} htmlFor={id}>
					{label}
				</label>
			}
			description={descriptionId === undefined ? undefined : <span id={descriptionId}>{description}</span>}
			control={
				<span className={layout.inputEnd}>
					<PrimitiveScope as="span" withPortal={false}>
						<Input
							className="bg-muted dark:bg-muted"
							id={id}
							aria-describedby={descriptionId}
							autoComplete="off"
							autoFocus={autoFocus}
							onChange={(event) => onChange(event.currentTarget.value)}
							onKeyDown={(event) => {
								if (event.key === "Enter" && !event.nativeEvent.isComposing) onSubmit?.();
							}}
							placeholder={placeholder}
							type={secret ? "password" : "text"}
							value={value}
							{...data}
						/>
					</PrimitiveScope>
					{end}
				</span>
			}
		/>
	);
}

/** A list search with Pi's length limit, optional Escape-to-clear, and no phone autofocus. */
export function StudioSearchField({
	placeholder,
	value,
	onChange,
	autoFocus = true,
	clearLabel,
	data,
}: SearchFieldProps) {
	const narrow = useNarrowViewport();
	const input = useRef<HTMLInputElement>(null);
	const clearable = clearLabel !== undefined && value !== "";
	const clear = () => {
		onChange("");
		input.current?.focus();
	};
	return (
		<div className={layout.searchField}>
			<PrimitiveScope withPortal={false}>
				<InputGroup className="bg-muted dark:bg-muted">
					<InputGroupAddon>
						<SearchIcon aria-hidden="true" />
					</InputGroupAddon>
					<InputGroupInput
						aria-label={placeholder}
						autoFocus={autoFocus && !narrow}
						maxLength={QUERY_MAX}
						onChange={(event) => onChange(event.currentTarget.value)}
						onKeyDown={(event) => {
							if (event.key !== "Escape" || !clearable || event.nativeEvent.isComposing) return;
							event.preventDefault();
							event.stopPropagation();
							clear();
						}}
						placeholder={placeholder}
						ref={input}
						type={clearLabel === undefined ? "text" : "search"}
						value={value}
						{...data}
					/>
					{clearable ? (
						<InputGroupAddon align="inline-end">
							<InputGroupButton size="icon-xs" aria-label={clearLabel} onPress={clear}>
								<XIcon aria-hidden="true" />
							</InputGroupButton>
						</InputGroupAddon>
					) : null}
				</InputGroup>
			</PrimitiveScope>
		</div>
	);
}

/** A wrapping failure line using the host's semantic negative color in both appearances. */
export function StudioErrorLine({ text }: { readonly text?: string }) {
	return text === undefined ? null : (
		<p className={layout.errorLine} data-error-line="" role="alert">
			<CircleAlertIcon className={layout.errorIcon} aria-hidden="true" />
			<span>{text}</span>
		</p>
	);
}
