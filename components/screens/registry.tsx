import type { ReactNode } from "react";
import { PageTitle } from "@/components/ui/page-title";
import { routeForPath } from "@/content/site";
import type { StageLocation } from "@/lib/experience";
import { AboutScreen } from "./about";
import { AmenitiesScreen } from "./amenities";
import { EBrochureScreen } from "./e-brochure";
import { FilmsScreen } from "./films";
import { FloorPlansScreen } from "./floor-plans";
import { GalaxyLifeScreen } from "./galaxy-life";
import { GalleryScreen } from "./gallery";
import { HomeScreen } from "./home";
import { LayoutsScreen } from "./layouts";
import { LocationScreen } from "./location";
import { ResidencesScreen } from "./residences";
import { SpecificationsScreen } from "./specifications";
import { TowerScreen } from "./tower";
import { ViewsScreen } from "./views";

/** Screens still being built show their title only. */
function Pending({ id }: { id: string }) {
  const route = routeForPath(`/${id}`);
  return (
    <section className="page page-scroll flex flex-col justify-center" data-tone={route.tone ?? "dark"}>
      <PageTitle id={route.id} title={route.label} subtitle={route.hint} />
    </section>
  );
}

const screens: Record<string, () => ReactNode> = {
  home: () => <HomeScreen />,
  about: () => <AboutScreen />,
  vision: () => <GalaxyLifeScreen />,
  tower: () => <TowerScreen />,
  residences: () => <ResidencesScreen />,
  "floor-plans": () => <FloorPlansScreen />,
  layouts: () => <LayoutsScreen />,
  specifications: () => <SpecificationsScreen />,
  amenities: () => <AmenitiesScreen />,
  views: () => <ViewsScreen />,
  location: () => <LocationScreen />,
  gallery: () => <GalleryScreen />,
  films: () => <FilmsScreen />,
  "e-brochure": () => <EBrochureScreen />,
};

export function renderScreen(location: StageLocation): ReactNode {
  const route = routeForPath(location.pathname);
  const screen = screens[route.id];
  return screen ? screen() : <Pending id={route.path.slice(1)} />;
}
