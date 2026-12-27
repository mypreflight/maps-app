import { qcodeStatusLetters } from "~/features/notam/model/mapper/notamQcode.mapper";
import { NotamSeverity } from "~/features/notam/model/notam.model";

const OUT_OF_SERVICE_STATUSES = new Set(["AC", "AS", "AU", "AW", "CD", "CT", "LC", "LD", "LI", "LN", "LP", "LV"]);

const LIMITED_STATUSES = new Set([
  "AD",
  "AL",
  "AM",
  "AP",
  "AR",
  "CG",
  "CM",
  "CP",
  "CR",
  "HW",
  "LB",
  "LE",
  "LF",
  "LG",
  "LH",
  "LK",
  "LL",
  "LR",
  "LS",
  "LT",
  "LW",
  "LX",
]);

export function notamSeverity(qcode: string): NotamSeverity {
  const status = qcodeStatusLetters(qcode);

  if (OUT_OF_SERVICE_STATUSES.has(status)) return NotamSeverity.OutOfService;
  if (LIMITED_STATUSES.has(status)) return NotamSeverity.Limited;
  return NotamSeverity.Advisory;
}
