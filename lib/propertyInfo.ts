// Placeholder content shown on the guest info pages. Replace with real details.
export const propertyInfo = {
  wifi: {
    password: "0888784584",
    networks: {
      delux: { apartment: "Dimanov 1 Delux", name: "Dimanov1" },
      downtown: { apartment: "Dimanov 2 Downtown", name: "Dimanov2" },
    },
  },
  contacts: {
    host: "Miroslav Dimanov",
    phone: "+359 888784584",
    email: "miroslav.dimanov86@gmail.com",
    emergency: "112",
    discount: {
      bg: "За бъдещи резервации свържете се директно с домакина и получете 10% отстъпка от изчислената цена в Booking/Airbnb.",
      en: "For future bookings, contact the host directly and receive a 10% discount from the price calculated on Booking/Airbnb.",
    },
  },
  rules: [
    {
      id: "checkIn",
      bg: "Настаняване от 14:00 до 00:00",
      en: "Check-in 2:00 PM – 12:00 AM",
    },
    { id: "checkOut", bg: "Напускане до 11:00", en: "Check-out by 11:00 AM" },
    {
      id: "guests",
      bg: "До 4 нощуващи гости",
      en: "Up to 4 overnight guests",
    },
    { id: "pets", bg: "Без домашни любимци", en: "No pets" },
    { id: "smoking", bg: "Пушенето е забранено", en: "No smoking" },
    {
      id: "quiet",
      bg: "Тих период 14:00 – 16:00",
      en: "Quiet hours 2:00 PM – 4:00 PM",
    },
    { id: "events", bg: "Без събития и партита", en: "No events" },
    {
      id: "appliances",
      bg: "Изключете телевизора и климатика, преди да напуснете апартамента",
      en: "Turn off the TV and air conditioner before leaving the apartment",
    },
    {
      id: "lockUp",
      bg: "Заключете при напускане и оставете ключовете в сейфа",
      en: "Lock up at checkout and leave the keys in the safe box",
    },
  ],
  city: {
    mapUrl: "https://www.google.com/maps/search/?api=1&query=Burgas+sights",
    sights: {
      bg: [
        "Морската градина",
        "Бургаско езеро",
        "Морската гара",
        "Старата част на града",
      ],
      en: ["Sea Garden", "Burgas Lake", "Sea Station", "Old Town"],
    },
  },
} as const;
