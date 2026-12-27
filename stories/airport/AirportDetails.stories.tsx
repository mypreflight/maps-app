import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent, within } from "storybook/test";
import { AirportDetails } from "~/features/airport/components/Panel/AirportDetails";
import { warsaw } from "../support/airports";

const meta = {
  title: "Panel/Airport",
  component: AirportDetails,
  args: { airport: warsaw, onRetry: fn() },
  decorators: [
    (Story) => (
      <div className="w-[358px] bg-white dark:bg-gray-900">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof AirportDetails>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Weather and NOTAMs say who they are for, and lead to the same airport in the app. */
export const Tabs: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByRole("tabpanel", { name: "Info" })).toHaveTextContent("International hub");
    for (const [name, title, tab] of [
      ["Weather", "Weather is for signed-in users", "weather"],
      ["NOTAMs", "NOTAMs are for signed-in users", "notams"],
    ]) {
      await userEvent.click(canvas.getByRole("tab", { name }));
      await expect(canvas.getByRole("tabpanel", { name })).toHaveTextContent(title);
      await expect(canvas.getByRole("tabpanel", { name })).toHaveTextContent("January 2027");
      await expect(canvas.getByRole("link", { name: "Sign in" })).toHaveAttribute(
        "href",
        `https://app.mypreflight.io/sign-in?returnTo=%2Fairports-library%2F${warsaw.id}%2F${tab}`,
      );
    }
  },
};

/** The arrow keys go from tab to tab and round again. Only the open one is in the tab order. */
export const WithTheKeyboard: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.tab();
    await expect(canvas.getByRole("tab", { name: "Info" })).toHaveFocus();
    await userEvent.keyboard("{ArrowLeft}");
    await expect(canvas.getByRole("tab", { name: "NOTAMs" })).toHaveFocus();
    await expect(canvas.getByRole("tab", { selected: true })).toHaveTextContent("NOTAMs");
    await userEvent.keyboard("{ArrowRight}");
    await expect(canvas.getByRole("tabpanel", { name: "Info" })).toBeVisible();
    await userEvent.tab();
    await expect(canvas.getByRole("tab", { name: "Weather" })).not.toHaveFocus();
  },
};

/** A map that didn't load can be tried again from every tab. */
export const Failed: Story = {
  args: { hasFailed: true },
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole("tab", { name: "Weather" }));
    await userEvent.click(canvas.getByRole("button", { name: "Try again" }));
    await expect(args.onRetry).toHaveBeenCalledOnce();
  },
};

export const WithoutTaxiways: Story = {
  args: { notice: "Taxiways aren’t in yet. The map shows runways, terminals and stands." },
};
