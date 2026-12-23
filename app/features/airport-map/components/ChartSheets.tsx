import { type ReactNode, useLayoutEffect, useState } from "react";
import { useMap } from "react-leaflet";
import { layChartSheets } from "~/features/airport-map/components/layChartSheets";

type Props = {
  children: ReactNode;
  takesBasePaths?: boolean;
};

export function ChartSheets({ children, takesBasePaths = true }: Props) {
  const map = useMap();
  const [isLaid, setIsLaid] = useState(false);

  useLayoutEffect(() => {
    const remove = layChartSheets(map, takesBasePaths);
    setIsLaid(true);
    return remove;
  }, [map, takesBasePaths]);

  return isLaid ? children : null;
}
