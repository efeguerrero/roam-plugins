import { defineFacet, Translations } from "@earendil-works/pi-roam/v1";
import {
	type AppProps,
	AppsIcon,
	appView,
	type Command,
	Components,
	command,
	homePath,
	navigate,
	pageHold,
	useCommand,
	useLinks,
} from "@earendil-works/pi-roam/v1/web";
import { useLayoutEffect } from "react";
import { PrimitiveGallery } from "./gallery.tsx";
import { primitivesPlugin } from "./plugin.ts";
import { primitiveComponents } from "./registry.ts";
import "./primitives.generated.css";

const galleryApp = primitivesPlugin.app("gallery");
const messages = primitivesPlugin.messages({
	en: { title: "Primitives", open: "Open Primitives gallery" },
	de: { title: "Primitives", open: "Primitives-Galerie öffnen" },
});
const openGallery: Command = {
	id: primitivesPlugin.id("open-gallery"),
	title: messages.message("open"),
	icon: AppsIcon,
};
function GalleryCommand() {
	useCommand(openGallery, () => navigate(homePath([], galleryApp)));
	return null;
}
function GalleryPage({ focus }: AppProps) {
	const links = useLinks();
	useLayoutEffect(() => {
		if (focus !== null) links.replace(focus, { kind: "default" });
	}, [focus, links]);
	return focus === null ? <PrimitiveGallery /> : null;
}
export default defineFacet((_host, self) => {
	self.contribute(Translations, messages.translations);
	self.contribute(Components, primitiveComponents);
	appView(self, { id: galleryApp, title: messages.message("title"), icon: AppsIcon, component: GalleryPage });
	command(self, openGallery);
	pageHold(self, GalleryCommand);
});
