import type { Config } from "@react-router/dev/config";
import { fetchAirportCodes } from "./bin/fetchAirportCodes";

const isBuild = process.argv.includes("build");

export default {
  ssr: false,
  prerender: {
    paths: async () => ["/", "/embed", "/auth/callback", ...(isBuild ? await fetchAirportCodes() : []).map((code) => `/${code}`)],
    concurrency: 6,
  },
} satisfies Config;
