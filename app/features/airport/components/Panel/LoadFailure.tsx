import { Button } from "flowbite-react";

type Props = {
  message: string;
  onRetry: () => void;
};

export function LoadFailure({ message, onRetry }: Props) {
  return (
    <div className="flex flex-col items-start gap-3">
      <p role="alert" className="text-sm text-red-700 dark:text-red-300">
        {message}
      </p>
      <Button color="light" size="sm" onClick={onRetry} className="pointer-coarse:h-11">
        Try again
      </Button>
    </div>
  );
}
