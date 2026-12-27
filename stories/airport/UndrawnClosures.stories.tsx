import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent, within } from "storybook/test";
import { UndrawnClosures } from "~/features/airport/components/Panel/UndrawnClosures";
import {
  ClosureExtent,
  ClosureFacility,
  ClosureSourceKind,
  type ReportedClosure,
} from "~/features/airport/model/closure.model";

const partOfB: ReportedClosure = {
  facility: ClosureFacility.Taxiway,
  name: "B",
  extent: ClosureExtent.Part,
  from: null,
  to: null,
  isLimited: false,
  maxWingspan: null,
  source: { kind: ClosureSourceKind.Atis, id: "atis", name: "ATIS K" },
  text: "TWY B PARTLY CLSD",
  validTo: null,
  isEndEstimated: false,
  isCertain: true,
  schedule: null,
};

const meta = {
  title: "Panel/Closures not on the map",
  component: UndrawnClosures,
  args: {
    undrawn: [partOfB],
    unread: [{ kind: ClosureSourceKind.Notam, id: "A5502/26", name: "NOTAM A5502/26" }],
    isMissingNotams: false,
    onOpenSource: fn(),
  },
  decorators: [
    (Story) => (
      <div className="w-[358px] bg-white dark:bg-gray-900">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof UndrawnClosures>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Each names who closes it, and leads to that ATIS or NOTAM. */
export const Open: Story = {
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole("button", { name: "2 closures not on the map" }));
    await userEvent.click(canvas.getByRole("button", { name: "Open ATIS K" }));
    await expect(args.onOpenSource).toHaveBeenCalledWith(partOfB.source);
  },
};

export const WithoutNotams: Story = {
  args: { undrawn: [], unread: [], isMissingNotams: true },
  play: async ({ canvasElement }) => {
    await userEvent.click(within(canvasElement).getByRole("button", { name: "NOTAM closures missing" }));
  },
};

/** With nothing left to say there is no line at all. */
export const Nothing: Story = {
  args: { undrawn: [], unread: [] },
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).queryByRole("region")).toBeNull();
  },
};
