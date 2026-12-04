import { Apartment, Lang } from "@/app/types";
import { useRouter, useSearchParams } from "next/navigation";

type WelcomeProps = {
  lang: Lang;
  apartment: Apartment;
  setApartment: (value: Apartment) => void;
};

export default function Welcome({
  lang,
  apartment,
  setApartment,
}: WelcomeProps) {
  const router = useRouter();
  const searchParams = useSearchParams();

  const handleSelect = (value: Apartment) => {
    setApartment(value);

    const params = new URLSearchParams(searchParams.toString());
    params.set("apartment", value.toString());
    router.replace(`?${params.toString()}`, { scroll: false });
  };

  return (
    <>
      <h1 className="text-3xl font-extrabold tracking-tight text-center text-foreground">
        {lang === "bg" ? "Добре дошли!" : "Welcome!"}
      </h1>

      <div className="text-center text-muted">
        <p className="text-sm pb-2">
          {lang === "bg"
            ? "За да бъде престоят Ви напълно спокоен и приятен, Министерството на туризма на България изисква да регистрираме данните на всеки гост. Моля, отделете минутка да попълните информацията по-долу."
            : "To ensure a smooth and pleasant stay, the Bulgarian Ministry of Tourism requires us to register the details of every guest. Please take a quick moment to fill in the information below."}
        </p>

        <p className="text-sm pb-4">
          {lang === "bg"
            ? "Благодарим Ви, че ни помагате да направим Вашето посещение още по-приятно! 🌟"
            : "Thank you for helping us keep everything running perfectly during your visit! 🌟"}
        </p>
      </div>

      <div>
        <h2 className="text-xl font-semibold mb-2">
          {lang === "bg" ? "Вашият апартамент" : "Your Apartment"}
        </h2>
        <div className="relative w-full">
          <select
            value={apartment ?? ""}
            onChange={(e) => handleSelect(e.target.value as Apartment)}
            className="
            w-full
            border border-line
            rounded-xl p-3.5 pr-10
            bg-surface
            text-foreground
            focus:outline-none focus:border-foreground focus:ring-2 focus:ring-brand/30
            appearance-none
            cursor-pointer
            transition
          "
          >
            <option value={Apartment.Delux}>Dimanov 1 Delux</option>
            <option value={Apartment.Downtown}>Dimanov 2 Downtown</option>
          </select>

          {/* Custom Arrow */}
          <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center pr-3">
            <svg
              className="w-5 h-5 text-muted"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M19 9l-7 7-7-7"
              />
            </svg>
          </div>
        </div>
      </div>
    </>
  );
}
