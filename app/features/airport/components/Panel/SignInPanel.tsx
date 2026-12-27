import { Button } from "flowbite-react";
import type { ReactNode } from "react";
import { LuCalendar } from "react-icons/lu";
import { useLocation } from "react-router";
import { useAuth } from "~/app-state/useAuth";
import logo from "~/assets/logo.svg";
import { Fact } from "~/features/airport/components/Panel/Fact";
import { AtisScene } from "~/features/airport/components/Panel/Scene/AtisScene";
import { NotamScene } from "~/features/airport/components/Panel/Scene/NotamScene";
import { WeatherScene } from "~/features/airport/components/Panel/Scene/WeatherScene";
import type { SignedInTab } from "~/features/airport/model/airportTab.model";

type Offer = {
  title: string;
  contents: string;
  scene: ReactNode;
};

const OFFERS: Record<SignedInTab, Offer> = {
  weather: {
    title: "Weather is for signed-in users",
    contents: "METAR and TAF",
    scene: <WeatherScene />,
  },
  atis: {
    title: "ATIS is for signed-in users",
    contents: "And the runways in use",
    scene: <AtisScene />,
  },
  notams: {
    title: "NOTAMs are for signed-in users",
    contents: "Closures included",
    scene: <NotamScene />,
  },
};

type Props = {
  tab: SignedInTab;
};

/** What a visitor finds in a tab for signed-in users. Signing in comes back to the same tab. Nobody can sign up before January 2027, so it says when. */
export function SignInPanel({ tab }: Props) {
  const { signIn } = useAuth();
  const { pathname } = useLocation();
  const { title, contents, scene } = OFFERS[tab];

  return (
    <div className="text-[0.9375rem]/5 text-gray-700 dark:text-gray-200">
      <div className="relative h-28 overflow-hidden px-4 pt-4 md:px-4.5">
        {scene}
        <div className="relative w-44.5">
          <h2 className="text-[1.0625rem]/5.5 font-bold text-gray-900 dark:text-white">{title}</h2>
          <p className="mt-0.5">{contents}</p>
        </div>
      </div>
      <div className="flex flex-col gap-4 px-4 pt-4 pb-4.5 md:px-4.5">
        <Fact
          icon={<img src={logo} alt="" className="size-5 max-w-none" />}
          title="MyPreflight is your open source briefing"
        >
          <p>For virtual flights: your SimBrief plan, with names on the seats and freight in the hold.</p>
        </Fact>
        <div className="flex items-center justify-between gap-4">
          <Fact icon={<LuCalendar aria-hidden className="size-4.5" />} title="Open sign-up">
            <p>January 2027</p>
          </Fact>
          <Button
            onClick={() => signIn({ path: pathname, tab })}
            color="indigo"
            pill
            className="h-11 w-37 text-[0.9375rem] font-semibold"
          >
            Sign in
          </Button>
        </div>
      </div>
    </div>
  );
}
