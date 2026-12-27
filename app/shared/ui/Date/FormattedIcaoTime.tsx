import React from "react";
import { padZero } from "~/shared/lib/time";

export function dateToIcaoTime(date: Date): string {
  const hours = padZero(date.getUTCHours());
  const minutes = padZero(date.getUTCMinutes());

  return `${hours}:${minutes}`;
}

type FormattedIcaoTimeProps = {
  date: Date;
};

export function FormattedIcaoTime({ date }: FormattedIcaoTimeProps) {
  return (
    <span className="font-mono">
      {dateToIcaoTime(date)}
      <span className="ms-px font-normal opacity-60">z</span>
    </span>
  );
}
