import type { Notam, NotamSeverity } from "~/features/notam/model/notam.model";

export type NotamGroups = {
  inForce: Notam[];
  upcoming: Notam[];
};

export type NotamSeverityTally = {
  severity: NotamSeverity;
  count: number;
};
