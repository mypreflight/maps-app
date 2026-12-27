const QCODE_STATUS_OFFSET = 3;

const QCODE_STATUS_LENGTH = 2;

export function decodeQcode(subject: string, status: string): string {
  return `${status} ${subject.toLowerCase()}`;
}

export function qcodeStatusLetters(qcode: string): string {
  return qcode.slice(QCODE_STATUS_OFFSET, QCODE_STATUS_OFFSET + QCODE_STATUS_LENGTH).toUpperCase();
}
