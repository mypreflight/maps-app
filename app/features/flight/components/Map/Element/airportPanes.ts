export type AirportPane = {
  name: string;
  zIndex: number;
};

export const GROUND_PANE: AirportPane = { name: "airport-ground", zIndex: 400 };
export const TERMINALS_PANE: AirportPane = { name: "airport-terminals", zIndex: 401 };
export const YOUR_STAND_PANE: AirportPane = { name: "airport-your-stand", zIndex: 403 };
export const RUNWAY_STATUS_PANE: AirportPane = { name: "airport-runway-status", zIndex: 405 };
export const RUNWAYS_PANE: AirportPane = { name: "airport-runways", zIndex: 410 };
export const GROUND_EDIT_PANE: AirportPane = { name: "airport-ground-edit", zIndex: 415 };
