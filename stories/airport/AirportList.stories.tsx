import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, within } from "storybook/test";
import { AirportList } from "~/features/airport/components/Panel/AirportList";
import { AerodromeType, type AirportMarker } from "~/features/airport/model/airport.model";
import { airports, warsaw } from "../support/airports";

const farnborough: AirportMarker = {
  ...warsaw,
  id: "airport-eglf",
  icaoCode: "EGLF",
  iataCode: "FAB",
  name: "Farnborough",
  aerodromeType: AerodromeType.Business,
  annualPassengers: null,
};

const mannheim: AirportMarker = {
  ...farnborough,
  id: "airport-edfm",
  icaoCode: "EDFM",
  aerodromeType: AerodromeType.Local,
};

const titlesIn = (canvasElement: HTMLElement) =>
  within(canvasElement)
    .getAllByRole("heading")
    .map((heading) => heading.textContent);

const meta = {
  title: "Panel/Airport list",
  component: AirportList,
  args: { airports },
  decorators: [
    (Story) => (
      <div className="max-w-100 bg-gray-100 px-3 pb-3 md:bg-white md:px-2 dark:bg-gray-950 md:dark:bg-gray-900">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof AirportList>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Each kind of airport under the icon the map gives it, hubs first. */
export const Default: Story = {
  args: { airports: [farnborough, mannheim, ...airports] },
  play: async ({ canvasElement }) => {
    await expect(titlesIn(canvasElement)).toEqual([
      "International hubs",
      "Commercial airports",
      "Local airports",
      "Business jet airports",
    ]);
  },
};

/** An airport nobody has sorted yet comes last, and an API that knows no types leaves one plain list. */
export const WithoutTypes: Story = {
  args: {
    airports: [
      { ...mannheim, aerodromeType: null },
      { ...farnborough, aerodromeType: undefined },
    ],
  },
  play: async ({ canvasElement }) => {
    await expect(titlesIn(canvasElement)).toEqual(["More airports"]);
    await expect(within(canvasElement).getAllByRole("link")).toHaveLength(2);
  },
};

/** On a wide screen the airport Enter opens is tinted. */
export const WithBestMatch: Story = {
  globals: { viewport: { value: "laptop" } },
  args: { bestId: warsaw.id },
};
