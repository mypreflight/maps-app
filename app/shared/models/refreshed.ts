export type Refreshed<T> = { status: "loading" } | { status: "failed" } | { status: "ready"; value: T };
