import { useSearchParams } from "react-router";
import { SITE_TITLE } from "~/consts";
import { EmbedPage } from "~/features/embed/components/EmbedPage.client";
import { toEmbedRequest } from "~/features/embed/model/mapper/embedRequest.mapper";
import { useIsRunning } from "~/shared/hooks/useIsRunning";
import type { Route } from "./+types/EmbedRoute";

export const meta: Route.MetaFunction = () => [{ title: SITE_TITLE }, { name: "robots", content: "noindex" }];

export default function EmbedRoute() {
  const [search] = useSearchParams();
  const isRunning = useIsRunning();

  return isRunning ? <EmbedPage request={toEmbedRequest(search)} /> : null;
}
