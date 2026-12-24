import "../app/styles/index.css";
import type { Preview } from "@storybook/react-vite";
import { ThemeProvider, useThemeMode } from "flowbite-react";
import { createContext, type ReactNode, useContext, useEffect, useState } from "react";
import { createMemoryRouter, RouterProvider } from "react-router";
import { configure } from "storybook/test";
import theme from "~/styles/theme";

configure({ asyncUtilTimeout: 5000 });

type ThemeName = "light" | "dark";

const StoryContent = createContext<ReactNode>(null);

function StoryOutlet() {
  return useContext(StoryContent);
}

type StoryRouterProps = {
  children: ReactNode;
};

function StoryRouter({ children }: StoryRouterProps) {
  const [router] = useState(() => createMemoryRouter([{ path: "*", Component: StoryOutlet }]));

  useEffect(() => () => router.dispose(), [router]);

  return (
    <StoryContent.Provider value={children}>
      <RouterProvider router={router} />
    </StoryContent.Provider>
  );
}

type ThemeModeProps = {
  mode: ThemeName;
  children: ReactNode;
};

function ThemeMode({ mode, children }: ThemeModeProps) {
  const { setMode } = useThemeMode();

  useEffect(() => {
    setMode(mode);
  }, [mode, setMode]);

  return children;
}

const preview: Preview = {
  tags: ["autodocs"],
  globalTypes: {
    theme: {
      description: "Colour theme",
      toolbar: {
        title: "Theme",
        icon: "mirror",
        items: [
          { value: "light", title: "Light" },
          { value: "dark", title: "Dark" },
        ],
        dynamicTitle: true,
      },
    },
  },
  initialGlobals: {
    theme: "light",
  },
  parameters: {
    layout: "padded",
    controls: { expanded: true, sort: "requiredFirst" },
    docs: { toc: true },
    viewport: {
      options: {
        iphone14: { name: "iPhone 14", styles: { width: "390px", height: "844px" }, type: "mobile" },
        laptop: { name: "Laptop", styles: { width: "1280px", height: "800px" }, type: "desktop" },
      },
    },
  },
  decorators: [
    (Story, { globals }) => (
      <StoryRouter>
        <ThemeProvider theme={theme()}>
          <ThemeMode mode={globals.theme as ThemeName}>
            <div className="bg-gray-100 p-4 font-sans text-gray-700 dark:bg-gray-950 dark:text-gray-200">
              <Story />
            </div>
          </ThemeMode>
        </ThemeProvider>
      </StoryRouter>
    ),
  ],
};

export default preview;
