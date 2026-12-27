import { type KeyboardEvent, type ReactNode, useEffect, useRef } from "react";
import { LuX } from "react-icons/lu";
import { ClosureLines } from "~/features/airport/components/Briefing/ClosureLines";
import type { ClosureSource, ReportedClosure } from "~/features/airport/model/closure.model";
import {
  BridgeAvailability,
  DeicingCapability,
  FuelingOption,
  GroundUnitAvailability,
  gateLocationOptions,
  NoiseSensitivity,
  ParkingAssistance,
  type ParkingPosition,
  ParkingSpotType,
  parkingAssistanceOptions,
  parkingPositionTypeOptions,
  StairsBoarding,
} from "~/features/parking-position";
import { standName } from "~/features/parking-position/model/mapper/standName.mapper";
import type { Terminal } from "~/features/terminal";
import type { EnumOption } from "~/shared/lib/buildEnumLookup";

type Props = {
  parkingPosition: ParkingPosition;
  terminal: Terminal | null;
  closures: ReportedClosure[];
  onOpenSource?: (source: ClosureSource) => void;
  actions?: ReactNode;
  onClose: () => void;
};

type Service = {
  label: string;
  detail: string;
};

const FUEL_SERVICE: Record<FuelingOption, string | null> = {
  [FuelingOption.None]: null,
  [FuelingOption.Truck]: "Fuel truck",
  [FuelingOption.Hydrant]: "Hydrant fuel",
};

const DEICING_SERVICE: Record<DeicingCapability, string | null> = {
  [DeicingCapability.No]: null,
  [DeicingCapability.Possible]: "De-icing",
  [DeicingCapability.Recommended]: "De-icing advised",
  [DeicingCapability.Mandatory]: "De-icing required",
};

const STAIRS_DETAIL: Record<StairsBoarding, string> = {
  [StairsBoarding.No]: "",
  [StairsBoarding.WithBusTransport]: "Stairs, passengers bused",
  [StairsBoarding.WithPassengerWalking]: "Stairs, passengers walk",
  [StairsBoarding.WithBusOrPassengerWalking]: "Stairs, passengers bused or walk",
};

const GROUND_UNIT_DETAIL: Record<GroundUnitAvailability, string> = {
  [GroundUnitAvailability.No]: "",
  [GroundUnitAvailability.Bridge]: "from the bridge",
  [GroundUnitAvailability.Standalone]: "standalone unit",
  [GroundUnitAvailability.Both]: "from the bridge or a standalone unit",
};

function labelOf(options: EnumOption[], value: string): string {
  return options.find((option) => option.value === value)?.label ?? value;
}

function servicesAt(stand: ParkingPosition): Service[] {
  const fuel = FUEL_SERVICE[stand.fuelingOptions];
  const deicing = DEICING_SERVICE[stand.deicing];

  return [
    stand.bridge === BridgeAvailability.Yes ? { label: "Bridge", detail: "Boarding bridge" } : null,
    stand.stairs === StairsBoarding.No ? null : { label: "Stairs", detail: STAIRS_DETAIL[stand.stairs] },
    stand.gpu === GroundUnitAvailability.No
      ? null
      : { label: "GPU", detail: `Ground power, ${GROUND_UNIT_DETAIL[stand.gpu]}` },
    stand.pca === GroundUnitAvailability.No
      ? null
      : { label: "PCA", detail: `Preconditioned air, ${GROUND_UNIT_DETAIL[stand.pca]}` },
    fuel === null ? null : { label: fuel, detail: fuel },
    deicing === null ? null : { label: deicing, detail: deicing },
    stand.assistance === ParkingAssistance.None
      ? null
      : {
          label: labelOf(parkingAssistanceOptions, stand.assistance),
          detail: `Parking guidance: ${labelOf(parkingAssistanceOptions, stand.assistance)}`,
        },
  ].filter((service): service is Service => service !== null);
}

function summaryOf(stand: ParkingPosition): string {
  return [
    stand.maxWingspan === null ? null : `${stand.maxWingspan} m max span`,
    labelOf(parkingPositionTypeOptions, stand.type),
    stand.spotType === ParkingSpotType.Passenger
      ? "Passenger"
      : stand.spotType === ParkingSpotType.Cargo
        ? "Cargo"
        : null,
  ]
    .filter((part) => part !== null)
    .join(" · ");
}

export function StandPopupCard({ parkingPosition, terminal, closures, onOpenSource, actions, onClose }: Props) {
  const cardRef = useRef<HTMLElement>(null);
  const name = standName(parkingPosition.name);
  const place = [terminal?.fullName, labelOf(gateLocationOptions, parkingPosition.location)]
    .filter((part) => part !== undefined && part !== "")
    .join(" · ");
  const noiseHours =
    parkingPosition.noiseSensitivityStartTime !== null && parkingPosition.noiseSensitivityEndTime !== null
      ? `${parkingPosition.noiseSensitivityStartTime}–${parkingPosition.noiseSensitivityEndTime} UTC`
      : null;

  useEffect(() => {
    cardRef.current?.focus({ preventScroll: true });
  }, []);

  const onKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    if (event.key === "Escape") {
      event.preventDefault();
      event.stopPropagation();
      onClose();
    }
  };

  const services = servicesAt(parkingPosition);

  return (
    <section
      ref={cardRef}
      tabIndex={-1}
      aria-label={`Stand ${name}`}
      onKeyDown={onKeyDown}
      className={`${closures.length === 0 ? "w-58" : "w-75"} text-start outline-none`}
    >
      <header className="flex items-center gap-2 ps-3 pe-1 pt-1.5">
        <h3 className="font-mono text-base leading-6 font-bold text-gray-900 dark:text-white">{name}</h3>
        <p className="min-w-0 flex-1 truncate text-xs text-gray-500 dark:text-gray-400">{place}</p>
        <button
          type="button"
          aria-label="Close stand details"
          onClick={onClose}
          className="inline-flex size-6 shrink-0 cursor-pointer items-center justify-center rounded-md text-gray-500 hover:bg-gray-100 hover:text-gray-900 focus-visible:outline-2 focus-visible:outline-indigo-500 dark:text-gray-400 dark:hover:bg-gray-800 dark:hover:text-white"
        >
          <LuX aria-hidden className="size-3.5" />
        </button>
      </header>
      <div className="flex flex-col gap-1.5 px-3 pt-0.5 pb-2">
        <ClosureLines closures={closures} onOpenSource={onOpenSource} />
        <p className="text-xs text-gray-700 dark:text-gray-300">{summaryOf(parkingPosition)}</p>
        {services.length === 0 ? (
          <p className="text-xs text-gray-500 dark:text-gray-400">No services recorded</p>
        ) : (
          <ul aria-label="Services" className="flex flex-wrap gap-1">
            {services.map((service) => (
              <li
                key={service.label}
                title={service.detail}
                className="rounded bg-gray-100 px-1.5 text-[0.6875rem] leading-4 font-medium text-gray-700 dark:bg-gray-800 dark:text-gray-300"
              >
                {service.label}
              </li>
            ))}
          </ul>
        )}
        {parkingPosition.noiseSensitivity === NoiseSensitivity.Yes && (
          <p className="text-xs text-amber-800 dark:text-amber-300">
            Noise sensitive{noiseHours === null ? "" : `, ${noiseHours}`}
            {parkingPosition.noiseSensitivityText !== null && (
              <span className="block text-gray-600 dark:text-gray-400">{parkingPosition.noiseSensitivityText}</span>
            )}
          </p>
        )}
      </div>
      {actions !== undefined && actions !== null && (
        <div className="border-t border-gray-200 px-3 py-1.5 dark:border-gray-700">{actions}</div>
      )}
    </section>
  );
}
