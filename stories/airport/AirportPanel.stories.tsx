import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { expect, fireEvent, fn, userEvent, waitFor, within } from "storybook/test";
import { AirportDetails } from "~/features/airport/components/Panel/AirportDetails";
import { AirportPanel } from "~/features/airport/components/Panel/AirportPanel";
import { AirportSummary } from "~/features/airport/components/Panel/AirportSummary";
import { FiltersDrawer } from "~/features/airport/components/Panel/FiltersDrawer";
import { DEFAULT_LAYERS } from "~/features/airport/model/mapLayer.model";
import type { PanelView } from "~/features/airport/model/panelView.model";
import { warsaw } from "../support/airports";

const PHONE = { viewport: { value: "iphone14" } };

const meta = {
  title: "Panel/Panel",
  component: AirportPanel,
  args: {
    header: null,
    summary: <AirportSummary airport={warsaw} />,
    controls: null,
    hasSheet: true,
    hasResults: false,
    view: "airport",
    onViewChange: fn(),
    filters: (
      <FiltersDrawer
        counts={{ runways: 2, terminals: 6, stands: 132, gates: 45 }}
        layers={DEFAULT_LAYERS}
        onChange={fn()}
        onDone={fn()}
      />
    ),
    isSearchOpen: false,
    children: <AirportDetails airport={warsaw} tab="info" onTabChange={fn()} />,
  },
  parameters: { layout: "fullscreen" },
  decorators: [
    (Story) => (
      <div className="relative h-screen overflow-hidden bg-gray-300 dark:bg-gray-800">
        <Story />
      </div>
    ),
  ],
  render: function WithView(args) {
    const [view, setView] = useState<PanelView>(args.view);
    const change = (next: PanelView) => {
      args.onViewChange(next);
      setView(next);
    };
    return <AirportPanel {...args} view={view} onViewChange={change} />;
  },
} satisfies Meta<typeof AirportPanel>;

export default meta;
type Story = StoryObj<typeof meta>;

/** A card under the search, which has no half circle. */
export const Wide: Story = {
  globals: { viewport: { value: "laptop" } },
  args: { filters: null },
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).queryByRole("button", { name: "Hide the airport" })).toBeNull();
  },
};

/** The half circle hides the whole sheet and brings it back. */
export const Phone: Story = {
  globals: PHONE,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole("button", { name: "Hide the airport" }));
    await waitFor(() => expect(canvas.queryByRole("heading", { name: "Warsaw Chopin" })).toBeNull());
    await userEvent.click(canvas.getByRole("button", { name: "Show the airport" }));
    await expect(await canvas.findByRole("heading", { name: "Warsaw Chopin" })).toBeVisible();
  },
};

/** A finger pulls the sheet down by its half circle too, and the click that ends the pull doesn't bring it back. */
export const PulledDown: Story = {
  globals: PHONE,
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    const handle = canvas.getByRole("button", { name: "Hide the airport" });
    handle.setPointerCapture = () => undefined;
    const at = (clientY: number) => ({ pointerId: 1, isPrimary: true, clientY });
    fireEvent.pointerDown(handle, at(560));
    for (const y of [600, 660, 740]) fireEvent.pointerMove(handle, at(y));
    fireEvent.pointerUp(handle, at(740));
    fireEvent.click(handle);
    await expect(args.onViewChange).toHaveBeenCalledOnce();
    await expect(args.onViewChange).toHaveBeenCalledWith("hidden");
  },
};

/** The filters take the airport's place, in a sheet as tall as the airport left it. */
export const PhoneFilters: Story = {
  globals: PHONE,
  args: { view: "filters" },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await waitFor(() => expect(canvas.getByRole("button", { name: "Hide the filters" })).toBeVisible());
    await expect(canvas.getAllByRole("checkbox")).toHaveLength(4);
    await expect(canvas.queryByRole("heading", { name: "Warsaw Chopin" })).toBeNull();
  },
};

/** Opened over a long tab that is scrolled down, the filters are still in view, their tiles no taller than usual. */
export const PhoneFiltersOverALongTab: Story = {
  globals: PHONE,
  args: { children: <div style={{ height: 2000 }}>A long tab</div>, view: "filters" },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const [first] = await canvas.findAllByRole("checkbox");
    const sheet = canvasElement.querySelector(".overflow-y-auto");
    if (sheet === null) throw new Error("The sheet does not scroll");
    sheet.scrollTop = 900;
    await waitFor(() => expect(sheet.scrollTop).toBe(900));
    await expect(first.getBoundingClientRect().top).toBeGreaterThan(sheet.getBoundingClientRect().top);
    await expect(first.closest("label")?.getBoundingClientRect().height).toBeLessThan(150);
  },
};
