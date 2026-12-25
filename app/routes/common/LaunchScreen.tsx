import { ThemeProvider } from "flowbite-react";
import { BuiltPage } from "~/features/airport/components/BuiltPage";
import Splash from "~/routes/common/Splash";
import theme from "~/styles/theme";

/**
 * What shows until the site runs. A phone or tablet gets the splash, the same picture iOS opens a home-screen app with.
 * A computer gets the panel the map comes up behind, so nothing covers the page and nothing jumps.
 */
export function LaunchScreen() {
  return (
    <>
      <div className="md:pointer-fine:hidden">
        <Splash />
      </div>
      <div className="hidden md:pointer-fine:block">
        <ThemeProvider theme={theme()}>
          <BuiltPage data={null} />
        </ThemeProvider>
      </div>
    </>
  );
}
