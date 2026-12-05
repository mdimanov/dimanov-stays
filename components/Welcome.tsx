import Image from "next/image";
import { Apartment, Lang } from "@/app/types";
import { CheckCircleIcon } from "@heroicons/react/24/solid";
import { PinIcon } from "@/components/RuleIcons";
import { useRouter, useSearchParams } from "next/navigation";

const apartments = [
  {
    value: Apartment.Delux,
    title: "Dimanov 1",
    subtitle: "Delux",
    image: "/appartments/delux.jpg",
  },
  {
    value: Apartment.Downtown,
    title: "Dimanov 2",
    subtitle: "Downtown",
    image: "/appartments/downtown.jpg",
  },
];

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

      <div className="flex flex-col gap-3">
        <div className="flex items-center gap-4 rounded-xl bg-brand-soft p-4">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-surface text-brand">
            <PinIcon className="h-6 w-6" aria-hidden />
          </span>
          <div className="min-w-0">
            <span className="block text-base font-bold text-foreground">
              {lang === "bg"
                ? "Задължителни лични данни на госта"
                : "Mandatory personal guest information"}
            </span>
            <p className="text-sm font-medium">
              {lang === "bg"
                ? "За да бъде престоят Ви напълно спокоен и приятен, Министерството на туризма на България изисква да регистрираме данните на всеки гост."
                : "To ensure a smooth and pleasant stay, the Bulgarian Ministry of Tourism requires us to register the details of every guest."}
            </p>
          </div>
        </div>
        <p className="text-center text-sm text-muted">
          {lang === "bg"
            ? "Благодарим Ви, че ни помагате да направим Вашето посещение още по-приятно! 🌟"
            : "Thank you for helping us keep everything running perfectly during your visit! 🌟"}
        </p>
      </div>

      <div>
        <h2 className="text-xl font-semibold mb-2">
          {lang === "bg" ? "Вашият апартамент" : "Your Apartment"}
        </h2>
        <div
          role="radiogroup"
          aria-label={lang === "bg" ? "Вашият апартамент" : "Your Apartment"}
          className="grid grid-cols-2 gap-3"
        >
          {apartments.map(({ value, title, subtitle, image }) => {
            const selected = apartment === value;
            return (
              <label
                key={value}
                className={`group relative flex cursor-pointer flex-col overflow-hidden rounded-xl border bg-surface transition focus-within:ring-2 focus-within:ring-brand/40 ${
                  selected
                    ? "border-brand ring-1 ring-brand"
                    : "border-line hover:border-foreground"
                }`}
              >
                <input
                  type="radio"
                  name="apartment"
                  value={value}
                  checked={selected}
                  onChange={() => handleSelect(value)}
                  className="sr-only"
                />
                <div className="relative aspect-4/3 w-full overflow-hidden">
                  <Image
                    src={image}
                    alt={`${title} ${subtitle}`}
                    fill
                    sizes="(min-width: 512px) 224px, 45vw"
                    className="object-cover transition-transform duration-300 group-hover:scale-105"
                  />
                  {selected && (
                    <CheckCircleIcon
                      className="absolute right-2 top-2 h-7 w-7 rounded-full bg-surface text-brand"
                      aria-hidden
                    />
                  )}
                </div>
                <div
                  className={`flex flex-1 flex-col items-center justify-center px-3 py-2 text-center text-xs font-semibold leading-tight ${
                    selected ? "bg-brand-soft text-brand" : "text-foreground"
                  }`}
                >
                  <span>{title}</span>
                  <span className="font-bold">{subtitle}</span>
                </div>
              </label>
            );
          })}
        </div>
      </div>
    </>
  );
}
