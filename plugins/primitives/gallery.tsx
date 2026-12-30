import { Check, CodeXml, Copy, RotateCcw, Search, Shapes, X } from "lucide-react";
import { type ComponentProps, useState } from "react";
import {
	Button,
	Dialog,
	DialogFooter,
	DialogTitle,
	DialogTrigger,
	InputGroup,
	InputGroupAddon,
	InputGroupInput,
	PrimitiveScope,
	Tabs,
	TabsContent,
	TabsList,
	TabsTrigger,
	Tooltip,
	TooltipTrigger,
} from "../../shared/primitives.web.ts";
import { galleryExamples } from "./examples.tsx";

type Accent = NonNullable<ComponentProps<typeof PrimitiveScope>["accent"]>;
const accents = ["mauve", "blue", "teal", "green", "peach", "pink"] as const satisfies readonly Accent[];
const palette = [
	...accents,
	"red",
	"foreground",
	"muted-foreground",
	"input",
	"secondary",
	"muted",
	"background",
	"mantle",
	"crust",
] as const;

function AccentPicker({ value, change }: { value: Accent; change: (accent: Accent) => void }) {
	return (
		<div className="flex flex-wrap items-center gap-3">
			<div className="text-sm font-medium text-muted-foreground">Mocha</div>
			<fieldset aria-label="Accent color" className="flex items-center gap-1.5 pointer-coarse:gap-0">
				{accents.map((name) => (
					<TooltipTrigger key={name}>
						<Button
							variant="ghost"
							size="icon"
							className="size-6 rounded-full hover:bg-transparent"
							aria-label={`Use ${name} accent`}
							aria-pressed={name === value}
							onPress={() => change(name)}
						>
							<span
								className="grid size-4 place-items-center rounded-full text-primary-foreground pointer-coarse:size-6"
								style={{ backgroundColor: `var(--${name})` }}
							>
								{name === value && <Check className="size-3" strokeWidth={3} />}
							</span>
						</Button>
						<Tooltip>{name}</Tooltip>
					</TooltipTrigger>
				))}
			</fieldset>
		</div>
	);
}

function SnippetDialog({ title, snippet }: { title: string; snippet: string }) {
	const [status, setStatus] = useState("Copy code");
	const names = Array.from(new Set(Array.from(snippet.matchAll(/<([A-Z]\w*)/g), (match) => match[1])));
	const code = `import { PrimitiveScope, ${names.join(", ")} } from "../../shared/primitives.web.ts";

export function GalleryExample() {
  return (
    <PrimitiveScope>
      ${snippet.replaceAll("\n", "\n      ")}
    </PrimitiveScope>
  );
}`;
	async function copySnippet() {
		try {
			await navigator.clipboard.writeText(code);
			setStatus("Copied");
		} catch {
			setStatus("Select text to copy");
		}
	}
	return (
		<DialogTrigger onOpenChange={() => setStatus("Copy code")}>
			<Button
				variant="ghost"
				size="icon"
				aria-label={`Show ${title} code`}
				className="text-muted-foreground hover:text-foreground"
			>
				<CodeXml />
			</Button>
			<Dialog className="min-w-0 sm:max-w-xl">
				<DialogTitle>{title}</DialogTitle>
				<div className="min-w-0 text-sm text-muted-foreground">
					Add studio.primitives to your plugin’s requires list.
				</div>
				<pre className="max-h-[48dvh] min-w-0 overflow-auto rounded-md bg-mantle p-3 font-mono text-xs whitespace-pre-wrap wrap-anywhere select-text">
					<code>{code}</code>
				</pre>
				<DialogFooter>
					<Button onPress={copySnippet}>
						{status === "Copied" ? <Check /> : <Copy />}
						{status}
					</Button>
				</DialogFooter>
			</Dialog>
		</DialogTrigger>
	);
}

function GalleryComponents({ query, clear }: { query: string; clear: () => void }) {
	const matches = galleryExamples.filter(({ title, tags, snippet }) =>
		`${title} ${tags} ${snippet}`.toLowerCase().includes(query.trim().toLowerCase()),
	);
	if (!matches.length)
		return (
			<div className="flex flex-col items-center gap-4 py-16 text-base sm:text-sm">
				<output>No components match “{query}”.</output>
				<Button variant="outline" onPress={clear}>
					Clear search
				</Button>
			</div>
		);
	return (
		<div className="grid gap-4 @2xl:grid-cols-2 @5xl:grid-cols-3">
			{matches.map(({ title, Demo, snippet }) => (
				<section
					key={title}
					aria-label={title}
					className="flex min-w-0 flex-col rounded-xl border border-border bg-card"
				>
					<div className="flex items-center justify-between gap-2 pt-3 pr-3 pl-5">
						<h2 className="text-base font-medium text-balance sm:text-sm">{title}</h2>
						<SnippetDialog title={title} snippet={snippet} />
					</div>
					<div className="flex min-h-36 flex-1 flex-col justify-center px-5 pt-3 pb-6 text-base sm:text-[0.8125rem]">
						<Demo />
					</div>
				</section>
			))}
		</div>
	);
}

function GalleryPalette() {
	const [notice, setNotice] = useState("Select a swatch to copy its hex value.");
	async function copyToken(name: string) {
		const root = document.querySelector("[data-primitives-gallery]");
		if (!root) return;
		const hex = getComputedStyle(root).getPropertyValue(`--${name}`).trim();
		try {
			await navigator.clipboard.writeText(hex);
			setNotice(`Copied ${hex} to the clipboard.`);
		} catch {
			setNotice(`${name}: ${hex}`);
		}
	}
	return (
		<div className="grid gap-4">
			<output className="text-base text-pretty text-muted-foreground sm:text-sm">{notice}</output>
			<div className="grid grid-cols-2 gap-4 @xl:grid-cols-3 @4xl:grid-cols-5">
				{palette.map((token) => (
					<button
						key={token}
						type="button"
						className="grid min-w-0 gap-2 text-left text-sm hover:text-primary"
						onClick={() => copyToken(token)}
					>
						<span
							className="h-24 rounded-lg border border-border"
							style={{ backgroundColor: `var(--${token})` }}
						/>
						{token}
					</button>
				))}
			</div>
		</div>
	);
}
function GalleryTypography() {
	const [sample, setSample] = useState("The quick brown fox jumps over the lazy dog.");
	return (
		<div className="grid gap-6">
			<InputGroup>
				<InputGroupInput
					aria-label="Type specimen"
					name="specimen"
					value={sample}
					onChange={(event) => setSample(event.currentTarget.value)}
					placeholder="Type to preview Geist…"
				/>
			</InputGroup>
			<div className="divide-y divide-border">
				{[
					["Display · 36 / 600", "text-4xl tracking-tight font-semibold"],
					["Heading · 24 / 600", "text-2xl tracking-tight font-semibold"],
					["Body · 16 / 400", "text-base"],
					["Label · 14 / 500", "text-sm font-medium"],
					["Control · 12 / 500", "text-xs font-medium"],
				].map(([name, style]) => (
					<div key={name} className="grid items-baseline gap-3 py-5 @xl:grid-cols-[10rem_1fr]">
						<div className="text-sm text-muted-foreground">{name}</div>
						<div className={`min-w-0 wrap-anywhere ${style}`}>{sample || "Geist"}</div>
					</div>
				))}
			</div>
		</div>
	);
}

/** Isolated gallery app; switching accents and resetting never writes Pi preferences. */
export function PrimitiveGallery() {
	const [accent, setAccent] = useState<Accent>("mauve");
	const [query, setQuery] = useState("");
	const [revision, setRevision] = useState(0);
	const [tab, setTab] = useState("components");
	function reset() {
		setRevision(revision + 1);
		setQuery("");
		setAccent("mauve");
	}
	return (
		<PrimitiveScope accent={accent}>
			<main
				data-primitives-gallery=""
				className="isolate h-full min-h-0 w-full min-w-0 overflow-auto bg-background font-sans text-foreground antialiased scheme-only-dark"
			>
				<div className="@container mx-auto max-w-6xl px-5 py-7 sm:px-9 sm:py-10">
					<header className="flex flex-wrap items-center justify-between gap-5 pb-7">
						<div className="grid gap-2">
							<div className="flex items-center gap-2.5">
								<Shapes className="size-6 shrink-0 stroke-primary" />
								<h1 className="text-2xl font-semibold tracking-tight text-balance">Primitives</h1>
							</div>
							<p className="text-base text-pretty text-muted-foreground sm:text-sm">
								Mira <span aria-hidden="true">·</span> React Aria <span aria-hidden="true">·</span> Geist{" "}
								<span aria-hidden="true">·</span> Lucide
							</p>
						</div>
						<AccentPicker value={accent} change={setAccent} />
					</header>
					<Tabs selectedKey={tab} onSelectionChange={(key) => setTab(String(key))} className="gap-5">
						<div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-3">
							<TabsList aria-label="Gallery" variant="line" className="max-w-full overflow-x-auto">
								<TabsTrigger id="components">Components</TabsTrigger>
								<TabsTrigger id="colors">Colors</TabsTrigger>
								<TabsTrigger id="type">Typography</TabsTrigger>
							</TabsList>
							<div className="flex min-w-0 flex-1 items-center justify-end gap-2 @max-xl:has-[input]:basis-full">
								{tab === "components" && (
									<InputGroup className="@xl:max-w-56">
										<InputGroupAddon>
											<Search />
										</InputGroupAddon>
										<InputGroupInput
											name="filter"
											value={query}
											aria-label="Find components"
											placeholder="Find components…"
											onChange={(e) => setQuery(e.currentTarget.value)}
											onKeyDown={(e) => {
												if (e.key === "Escape") setQuery("");
											}}
										/>
										{query && (
											<InputGroupAddon align="inline-end">
												<Button
													variant="ghost"
													size="icon"
													aria-label="Clear search"
													onPress={() => setQuery("")}
												>
													<X />
												</Button>
											</InputGroupAddon>
										)}
									</InputGroup>
								)}
								<TooltipTrigger>
									<Button
										variant="ghost"
										size="icon"
										aria-label="Reset gallery"
										onPress={reset}
										className="text-muted-foreground"
									>
										<RotateCcw />
									</Button>
									<Tooltip>Reset gallery</Tooltip>
								</TooltipTrigger>
							</div>
						</div>
						<TabsContent id="components">
							<GalleryComponents key={revision} query={query} clear={() => setQuery("")} />
						</TabsContent>
						<TabsContent id="colors">
							<GalleryPalette key={revision} />
						</TabsContent>
						<TabsContent id="type">
							<GalleryTypography key={revision} />
						</TabsContent>
					</Tabs>
				</div>
			</main>
		</PrimitiveScope>
	);
}
