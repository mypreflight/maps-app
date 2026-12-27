import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, screen, userEvent, waitFor, within } from "storybook/test";
import { SourceButton } from "~/features/airport/components/Panel/Source/SourceButton";
import { WeatherSource } from "~/features/airport/model/airport.model";
import { changeSource, rick, withAuth } from "../support/auth";

const meta = {
  title: "Panel/Source",
  component: SourceButton,
  args: { setting: "defaultWeatherSource", inUse: WeatherSource.AviationWeatherGov },
  decorators: [withAuth(rick)],
  beforeEach: () => {
    changeSource.mockReset();
    changeSource.mockResolvedValue();
  },
} satisfies Meta<typeof SourceButton>;

export default meta;
type Story = StoryObj<typeof meta>;

async function open(canvasElement: HTMLElement, title: string) {
  await userEvent.click(within(canvasElement).getByRole("button", { name: new RegExp(`^${title}: `) }));
  return within(await screen.findByRole("dialog", { name: title }));
}

/** Each source says whether it is real life. Saving closes the choice. */
export const Weather: Story = {
  play: async ({ canvasElement }) => {
    const dialog = await open(canvasElement, "Weather source");
    await expect(dialog.getByRole("radio", { name: "AviationWeather Real life" })).toBeChecked();
    await expect(dialog.getByRole("button", { name: "Save" })).toBeDisabled();
    await userEvent.click(dialog.getByRole("radio", { name: "SayIntentions AI Realistic" }));
    await userEvent.click(dialog.getByRole("button", { name: "Save" }));
    await expect(changeSource).toHaveBeenLastCalledWith("defaultWeatherSource", WeatherSource.SayIntentions);
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  },
};

/** Closed without saving, nothing changes. */
export const Atis: Story = {
  args: { setting: "defaultAtisSource", inUse: WeatherSource.SayIntentions },
  play: async ({ canvasElement }) => {
    const dialog = await open(canvasElement, "ATIS source");
    await userEvent.click(dialog.getByRole("radio", { name: "atis.guru and FAA Real life" }));
    await userEvent.click(dialog.getByRole("button", { name: "Close" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    await expect(changeSource).not.toHaveBeenCalled();
    await open(canvasElement, "ATIS source");
  },
};

export const NotSaved: Story = {
  globals: { viewport: { value: "iphone14" }, theme: "dark" },
  play: async ({ canvasElement }) => {
    changeSource.mockRejectedValue(new Error("Offline"));
    const dialog = await open(canvasElement, "Weather source");
    await userEvent.click(dialog.getByRole("radio", { name: "SayIntentions AI Realistic" }));
    await userEvent.click(dialog.getByRole("button", { name: "Save" }));
    await expect(await dialog.findByRole("alert")).toHaveTextContent("The source wasn’t changed");
    await expect(dialog.getByRole("button", { name: "Save" })).toBeEnabled();
  },
};
