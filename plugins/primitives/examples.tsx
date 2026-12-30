import {
	Check,
	ChevronDown,
	Copy,
	FileText,
	Layers,
	Minus,
	Plus,
	RotateCcw,
	Star,
	Trash2,
	WandSparkles,
} from "lucide-react";
import { useId, useState } from "react";
import {
	Badge,
	Button,
	Checkbox,
	Dialog,
	DialogClose,
	DialogDescription,
	DialogFooter,
	DialogHeader,
	DialogTitle,
	DialogTrigger,
	DropdownMenu,
	DropdownMenuItem,
	DropdownMenuSeparator,
	DropdownMenuTrigger,
	Input,
	Popover,
	PopoverTitle,
	PopoverTrigger,
	Progress,
	ProgressLabel,
	ProgressValue,
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
	Separator,
	Skeleton,
	Spinner,
	Switch,
	Textarea,
	Tooltip,
	TooltipTrigger,
} from "../../shared/primitives.web.ts";

function ActionSamples() {
	const [count, setCount] = useState(0);
	return (
		<div className="flex flex-col gap-4">
			<div className="flex flex-wrap items-center gap-2">
				<Button onPress={() => setCount(count + 1)}>
					<Plus data-icon="inline-start" />
					Add item
				</Button>
				<Button variant="outline" onPress={() => setCount(0)}>
					Reset
				</Button>
				<TooltipTrigger>
					<Button
						aria-label="Remove item"
						size="icon"
						variant="destructive"
						isDisabled={count === 0}
						onPress={() => setCount(count - 1)}
					>
						<Trash2 />
					</Button>
					<Tooltip>Remove item</Tooltip>
				</TooltipTrigger>
			</div>
			<output className="text-muted-foreground tabular-nums">
				{count} {count === 1 ? "item" : "items"} in this example
			</output>
		</div>
	);
}
function FieldSamples() {
	const [name, setName] = useState("Studio");
	const id = useId();
	const invalid = name.trim().length === 0;
	return (
		<div className="grid gap-1.5">
			<label htmlFor={id} className="font-medium">
				Workspace name
			</label>
			<Input
				id={id}
				name="workspace"
				value={name}
				aria-invalid={invalid}
				aria-describedby={`${id}-hint`}
				onChange={(event) => setName(event.currentTarget.value)}
				maxLength={24}
				placeholder="Enter a name"
			/>
			<div id={`${id}-hint`} className="flex justify-between gap-2 text-muted-foreground">
				{invalid ? <span className="text-destructive">A name is required.</span> : <span>Required</span>}
				<span className="tabular-nums">{name.length} / 24</span>
			</div>
		</div>
	);
}
function SelectSamples() {
	const label = useId();
	return (
		<div className="grid gap-2">
			<div id={label} className="font-medium">
				Reasoning effort
			</div>
			<Select aria-labelledby={label} name="effort" defaultValue="balanced" className="w-full">
				<SelectTrigger>
					<SelectValue />
				</SelectTrigger>
				<SelectContent>
					<SelectItem id="quick">Quick</SelectItem>
					<SelectItem id="balanced">Balanced</SelectItem>
					<SelectItem id="deep">Deep</SelectItem>
				</SelectContent>
			</Select>
		</div>
	);
}
function ChoiceSamples() {
	const notifications = useId(),
		preview = useId(),
		keep = useId();
	return (
		<div className="grid gap-3">
			<div className="flex items-center justify-between">
				<span id={notifications}>Notifications</span>
				<Switch name="notifications" aria-labelledby={notifications} defaultSelected />
			</div>
			<div className="flex items-center justify-between">
				<span id={preview}>Show previews</span>
				<Switch name="previews" aria-labelledby={preview} />
			</div>
			<Separator />
			<div className="flex items-center justify-between">
				<span id={keep}>Remember selection</span>
				<Checkbox name="remember" aria-labelledby={keep} defaultSelected />
			</div>
		</div>
	);
}
function MenuSamples() {
	const [action, setAction] = useState("");
	return (
		<div className="grid gap-3">
			<div className="flex flex-wrap gap-2">
				<DropdownMenuTrigger>
					<Button variant="secondary">
						Actions <ChevronDown data-icon="inline-end" />
					</Button>
					<DropdownMenu aria-label="Item actions" className="min-w-40" onAction={(key) => setAction(String(key))}>
						<DropdownMenuItem id="Duplicate" textValue="Duplicate">
							<Copy />
							Duplicate
						</DropdownMenuItem>
						<DropdownMenuItem id="Favorite" textValue="Favorite">
							<Star />
							Favorite
						</DropdownMenuItem>
						<DropdownMenuSeparator />
						<DropdownMenuItem id="Delete" textValue="Delete" variant="destructive">
							<Trash2 />
							Delete
						</DropdownMenuItem>
					</DropdownMenu>
				</DropdownMenuTrigger>
				<PopoverTrigger>
					<Button variant="outline">Popover</Button>
					<Popover placement="bottom start" aria-label="Preset details" className="max-w-[90vw] gap-2 p-4">
						<PopoverTitle>Preset details</PopoverTitle>
						<div className="flex justify-between gap-2">
							<span>Library</span>
							<span className="text-muted-foreground">React Aria</span>
						</div>
						<div className="flex justify-between gap-2">
							<span>Style</span>
							<span className="text-muted-foreground">Mira</span>
						</div>
						<div className="flex justify-between gap-2">
							<span>Icons</span>
							<span className="text-muted-foreground">Lucide</span>
						</div>
					</Popover>
				</PopoverTrigger>
			</div>
			<output className="text-muted-foreground">{action ? `Selected: ${action}` : "Choose a sample action."}</output>
		</div>
	);
}
function DialogSample() {
	const [name, setName] = useState("Untitled draft");
	const [draft, setDraft] = useState(name);
	const id = useId();
	return (
		<div className="grid gap-3">
			<div className="flex min-w-0 items-center gap-2 font-medium">
				<FileText className="size-4 shrink-0 stroke-primary" />
				<span className="truncate">{name}</span>
			</div>
			<DialogTrigger
				onOpenChange={(open) => {
					if (open) setDraft(name);
				}}
			>
				<Button variant="outline" className="w-fit">
					Rename draft
				</Button>
				<Dialog>
					<DialogHeader>
						<DialogTitle>Rename draft</DialogTitle>
						<DialogDescription>This only changes the gallery example.</DialogDescription>
					</DialogHeader>
					<div className="grid gap-1.5">
						<label htmlFor={id}>Draft name</label>
						<Input
							id={id}
							name="draft"
							value={draft}
							maxLength={40}
							onChange={(e) => setDraft(e.currentTarget.value)}
						/>
					</div>
					<DialogFooter>
						<DialogClose>Cancel</DialogClose>
						<DialogClose variant="default" isDisabled={!draft.trim()} onPress={() => setName(draft.trim())}>
							Save
						</DialogClose>
					</DialogFooter>
				</Dialog>
			</DialogTrigger>
		</div>
	);
}
function TextareaSample() {
	const [text, setText] = useState("");
	return (
		<div className="grid gap-2">
			<Textarea
				aria-label="Sample prompt"
				name="prompt"
				placeholder="Write a prompt…"
				className="max-h-30"
				value={text}
				onChange={(event) => setText(event.currentTarget.value)}
			/>
			<div className="flex flex-wrap items-center gap-1">
				<Button variant="ghost" onPress={() => setText("Summarize the changes in this branch.")}>
					<WandSparkles data-icon="inline-start" />
					Use example
				</Button>
				<Button variant="ghost" isDisabled={!text} onPress={() => setText("")}>
					Clear
				</Button>
			</div>
		</div>
	);
}
function ProgressSample() {
	const [value, setValue] = useState(60);
	return (
		<div className="grid gap-4">
			<Progress value={value}>
				<ProgressLabel>Indexing files</ProgressLabel>
				<ProgressValue />
			</Progress>
			<div className="flex items-center gap-2">
				<Button
					variant="outline"
					size="icon"
					aria-label="Decrease progress"
					isDisabled={value === 0}
					onPress={() => setValue(value - 10)}
				>
					<Minus />
				</Button>
				<Button
					variant="outline"
					size="icon"
					aria-label="Increase progress"
					isDisabled={value === 100}
					onPress={() => setValue(value + 10)}
				>
					<Plus />
				</Button>
				<Button variant="ghost" aria-label="Reset progress" size="icon" onPress={() => setValue(60)}>
					<RotateCcw />
				</Button>
			</div>
		</div>
	);
}
function StatusSample() {
	const [loading, setLoading] = useState(false);
	return (
		<div className="grid gap-4">
			<div className="flex min-h-5 flex-wrap items-center gap-2">
				{loading ? (
					<>
						<Skeleton className="h-5 w-20" />
						<Skeleton className="h-5 w-14" />
					</>
				) : (
					<>
						<Badge className="bg-green/15 text-green">
							<Check />
							Done
						</Badge>
						<Badge className="bg-peach/15 text-peach">Queued</Badge>
						<Badge variant="destructive">Failed</Badge>
					</>
				)}
			</div>
			<Button variant="ghost" className="w-fit" onPress={() => setLoading(!loading)}>
				{loading ? (
					<>
						<Spinner />
						Stop loading
					</>
				) : (
					<>
						<Layers data-icon="inline-start" />
						Preview loading
					</>
				)}
			</Button>
		</div>
	);
}

/** Each example runs with local demo state and a copyable JSX starting point. */
export const galleryExamples = [
	{
		title: "Buttons",
		Demo: ActionSamples,
		tags: "tooltip icon action",
		snippet: '<Button onPress={() => console.log("Added")}>Add item</Button>',
	},
	{
		title: "Text input",
		Demo: FieldSamples,
		tags: "field validation name",
		snippet: '<Input name="workspace" aria-label="Workspace name" defaultValue="Studio" />',
	},
	{
		title: "Select",
		Demo: SelectSamples,
		tags: "picker listbox",
		snippet: `<Select aria-label="Effort" defaultValue="balanced">
  <SelectTrigger><SelectValue /></SelectTrigger>
  <SelectContent>
    <SelectItem id="quick">Quick</SelectItem>
    <SelectItem id="balanced">Balanced</SelectItem>
  </SelectContent>
</Select>`,
	},
	{
		title: "Switch & checkbox",
		Demo: ChoiceSamples,
		tags: "toggle selection",
		snippet: `<Switch aria-label="Notifications" defaultSelected />
<Checkbox aria-label="Remember selection" />`,
	},
	{
		title: "Menu & popover",
		Demo: MenuSamples,
		tags: "dropdown overlay",
		snippet: `<DropdownMenuTrigger>
  <Button variant="outline">Actions</Button>
  <DropdownMenu aria-label="Actions">
    <DropdownMenuItem>Duplicate</DropdownMenuItem>
    <DropdownMenuItem>Favorite</DropdownMenuItem>
  </DropdownMenu>
</DropdownMenuTrigger>`,
	},
	{
		title: "Dialog",
		Demo: DialogSample,
		tags: "modal overlay",
		snippet: `<DialogTrigger>
  <Button>Open</Button>
  <Dialog>
    <DialogTitle>Rename draft</DialogTitle>
    <DialogClose>Cancel</DialogClose>
  </Dialog>
</DialogTrigger>`,
	},
	{
		title: "Textarea",
		Demo: TextareaSample,
		tags: "multiline prompt",
		snippet: `<Textarea name="prompt" aria-label="Prompt" placeholder="Write a prompt…" />`,
	},
	{
		title: "Progress",
		Demo: ProgressSample,
		tags: "bar loading",
		snippet: `<Progress value={60}>
  <ProgressLabel>Indexing files</ProgressLabel>
  <ProgressValue />
</Progress>`,
	},
	{
		title: "Badges & loading",
		Demo: StatusSample,
		tags: "badge spinner skeleton status",
		snippet: `<Badge variant="secondary">Queued</Badge>
<Spinner />
<Skeleton className="h-5 w-20" />`,
	},
] as const;
