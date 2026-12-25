import type { Meta, StoryObj } from "@storybook/react-vite";
import { MissingAirportPicture } from "~/features/airport/components/Panel/MissingAirportPicture";

const meta = {
  title: "Panel/Missing airport picture",
  component: MissingAirportPicture,
} satisfies Meta<typeof MissingAirportPicture>;

export default meta;
type Story = StoryObj<typeof meta>;

/** A folded map with a question mark where the airport should be. */
export const Default: Story = {};
