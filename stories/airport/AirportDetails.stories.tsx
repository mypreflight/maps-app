import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { expect, fn, userEvent, within } from "storybook/test";
import { AirportDetails } from "~/features/airport/components/Panel/AirportDetails";
import type { AirportTab } from "~/features/airport/model/airportTab.model";
import { warsaw } from "../support/airports";
import { signIn, withAuth } from "../support/auth";

const meta = {
  title: "Panel/Airport",
  component: AirportDetails,
  args: { airport: warsaw, tab: "info", onTabChange: fn(), onRetry: fn() },
  render: function WithTab(args) {
    const [tab, setTab] = useState<AirportTab>(args.tab);
    return <AirportDetails {...args} tab={tab} onTabChange={setTab} />;
  },
  decorators: [
    withAuth(null),
    (Story) => (
      <div className="w-[358px] bg-white dark:bg-gray-900">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof AirportDetails>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Weather, ATIS and NOTAMs say who they are for, and signing in comes back to them. */
export const Tabs: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByRole("tabpanel", { name: "Info" })).toHaveTextContent("International hub");
    for (const [name, title, tab] of [
      ["Weather", "Weather is for signed-in users", "weather"],
      ["ATIS", "ATIS is for signed-in users", "atis"],
      ["NOTAMs", "NOTAMs are for signed-in users", "notams"],
    ]) {
      await userEvent.click(canvas.getByRole("tab", { name }));
      await expect(canvas.getByRole("tabpanel", { name })).toHaveTextContent(title);
      await expect(canvas.getByRole("tabpanel", { name })).toHaveTextContent("January 2027");
      await userEvent.click(canvas.getByRole("button", { name: "Sign in" }));
      await expect(signIn).toHaveBeenLastCalledWith({ path: "/", tab });
    }
  },
};

/** Someone signed in finds the reports in place of the way in. */
export const SignedIn: Story = {
  args: { reports: { weather: <p>The weather</p>, atis: <p>The ATIS</p>, notams: <p>The NOTAMs</p> } },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole("tab", { name: "Weather" }));
    await expect(canvas.getByRole("tabpanel")).toHaveTextContent("The weather");
    await userEvent.keyboard("{ArrowRight}");
    await expect(canvas.getByRole("tabpanel", { name: "ATIS" })).toHaveTextContent("The ATIS");
    await userEvent.click(canvas.getByRole("tab", { name: "NOTAMs" }));
    await expect(canvas.getByRole("tabpanel")).toHaveTextContent("The NOTAMs");
    await expect(canvas.queryByRole("button", { name: "Sign in" })).toBeNull();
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
