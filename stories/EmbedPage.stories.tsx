import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, spyOn, waitFor, within } from "storybook/test";
import { EmbedPage } from "~/features/embed/components/EmbedPage.client";
import { toEmbedRequest } from "~/features/embed/model/mapper/embedRequest.mapper";
import { serveAirports } from "./support/airports";

const STORED_THEME = "flowbite-theme-mode";

const requestOf = (address: string) => toEmbedRequest(new URLSearchParams(address));

const meta = {
  title: "Embed",
  component: EmbedPage,
  parameters: { layout: "fullscreen" },
  args: { request: requestOf("airport=EPWA&at=52.1657,20.9671&zoom=15&theme=light") },
  beforeEach: ({ parameters }) => {
    const told = spyOn(window.parent, "postMessage");
    const stopServing = serveAirports(parameters.failingOnce as string[] | undefined);
    return () => {
      stopServing();
      told.mockRestore();
    };
  },
} satisfies Meta<typeof EmbedPage>;

export default meta;
type Story = StoryObj<typeof meta>;

const isTold = (status: string) =>
  waitFor(() => expect(window.parent.postMessage).toHaveBeenCalledWith({ mypreflightMaps: status }, "*"));

/** The map, its zoom buttons and its credits. The page around it is told once the airport is drawn. */
export const OneAirport: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await isTold("ready");
    await expect(canvas.getByText(/For flight simulation only/)).toBeVisible();
    await expect(canvas.getByRole("link", { name: "OpenStreetMap contributors" })).toBeVisible();
    await expect(canvas.getByRole("button", { name: "Zoom in" })).toBeVisible();
    await expect(canvas.queryByLabelText("Search airports")).toBeNull();
    await expect(canvas.queryByRole("button", { name: "Sign in to mypreflight" })).toBeNull();
    await expect(canvas.queryByRole("button", { name: /Switch to/ })).toBeNull();
  },
};

/** Escape gives the keyboard back to the page around the frame. */
export const LeftWithEscape: Story = {
  play: async ({ userEvent }) => {
    await isTold("ready");
    await userEvent.keyboard("{Escape}");
    await isTold("left");
  },
};

/** The IATA code works too. Without a view, the whole airport is shown. */
export const WholeAirport: Story = {
  args: { request: requestOf("airport=WAW") },
  play: () => isTold("ready"),
};

/** The page around the frame picks the theme, and the theme stored for the site stays as it was. */
export const FollowsThePageAround: Story = {
  play: async () => {
    const root = document.documentElement;
    const stored = localStorage.getItem(STORED_THEME);
    await isTold("ready");
    const say = (source: Window, theme: string) =>
      window.dispatchEvent(new MessageEvent("message", { data: { theme }, source }));
    say(window.parent, "dark");
    await waitFor(() => expect(root).toHaveClass("dark"));
    say(window.parent, "light");
    await waitFor(() => expect(root).not.toHaveClass("dark"));
    await expect(localStorage.getItem(STORED_THEME)).toBe(stored);
  },
};

export const UnknownAirport: Story = {
  args: { request: requestOf("airport=ZZZZ") },
  play: () => isTold("failed"),
};

export const FailedThenRetried: Story = {
  parameters: { failingOnce: ["runway"] },
  play: async ({ canvasElement, userEvent }) => {
    const canvas = within(canvasElement);
    await isTold("failed");
    await userEvent.click(await canvas.findByRole("button", { name: "Try again" }));
    await isTold("ready");
  },
};
