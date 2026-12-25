/** A folded map with a dashed ring where the airport should be: on the map a circle is an airport, so a gap is none. */
export function MissingAirportPicture() {
  return (
    <svg aria-hidden viewBox="0 0 160 96" fill="none" className="h-24 w-40 max-md:h-27 max-md:w-45">
      <path d="M12 18 58 8v70L12 88Z" className="fill-[#dfe5e4] dark:fill-[#263449]" />
      <path d="m58 8 44 10v70L58 78Z" className="fill-[#d1d9d8] dark:fill-[#1a2332]" />
      <path d="m102 18 46-10v70l-46 10Z" className="fill-[#dfe5e4] dark:fill-[#263449]" />
      <path d="M12 18 34 13.2C31 22 24 24 22 32c-1.6 6.4-6 8-10 9Z" className="fill-[#b9c6cf] dark:fill-[#0d121c]" />
      <path
        d="M148 46c-9 1-12 8-20 11-9 3.4-10 10-18 13-4 1.5-6 1-8 1v17l46-10Z"
        className="fill-[#b9c6cf] dark:fill-[#0d121c]"
      />
      <path d="M102 71c-7 0-10 5-16 13.4l16 3.6Z" className="fill-[#a9b8c2] dark:fill-[#090d15]" />
      <path
        d="M34 66c6-12 16-19 30-21"
        strokeWidth="1.5"
        strokeDasharray="1 4"
        strokeLinecap="round"
        className="stroke-gray-500 dark:stroke-gray-400"
      />
      <circle cx="33" cy="69" r="4" className="fill-gray-600 dark:fill-gray-400" />
      <circle
        cx="126"
        cy="30"
        r="3.3"
        strokeWidth="1.4"
        className="fill-white stroke-gray-600 dark:fill-gray-900 dark:stroke-gray-400"
      />
      <circle
        cx="80"
        cy="44"
        r="14"
        strokeWidth="2"
        strokeDasharray="5 3.796"
        className="fill-white stroke-gray-600 dark:fill-gray-900 dark:stroke-gray-300"
      />
      <path
        d="M76 41.2c0-2.4 1.7-4 4-4s4 1.5 4 3.7c0 3-4 3.2-4 6"
        strokeWidth="2.2"
        strokeLinecap="round"
        className="stroke-gray-700 dark:stroke-white"
      />
      <circle cx="80" cy="50.8" r="1.4" className="fill-gray-700 dark:fill-white" />
    </svg>
  );
}
