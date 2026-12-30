/** Catppuccin Mocha swatches shared at build time by the gallery and the Pi theme. */
const mochaPalette = {
	crust: "#11111b",
	mantle: "#181825",
	base: "#1e1e2e",
	"surface-0": "#313244",
	"surface-1": "#45475a",
	"surface-2": "#585b70",
	"overlay-1": "#7f849c",
	"overlay-2": "#9399b2",
	"subtext-0": "#a6adc8",
	text: "#cdd6f4",
	lavender: "#b4befe",
	mauve: "#cba6f7",
	blue: "#89b4fa",
	red: "#f38ba8",
	green: "#a6e3a1",
	peach: "#fab387",
	teal: "#94e2d5",
	pink: "#f5c2e7",
};

/** Palette declarations only; each build supplies its own scope selector. */
export const mochaPaletteDeclarations = Object.entries(mochaPalette)
	.map(([name, color]) => `  --studio-mocha-${name}: ${color};`)
	.join("\n");
