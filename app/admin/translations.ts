import { useLang } from "@/app/context/LangContext";

const bg = {
  // Sidebar
  navLabel: "Администрация",
  guests: "Гости",
  expenses: "Разходи",
  earnings: "Приходи",
  bookings: "Резервации",
  dashboard: "Табло",

  // Access code
  accessTitle: "Въведете код за достъп",
  accessMessage:
    "Страницата е защитена. Въведете 4-цифрения код, за да влезете в администрацията.",
  accessSubmit: "Потвърди",
  accessCancel: "Към началото",
  wrongCodeRedirect: "Грешен код. Пренасочване към началната страница...",
  wrongCode: (left: number) => `Грешен код. Оставащи опити: ${left}`,
  genericError: "Възникна грешка. Опитайте отново.",

  // Guests page
  guestsTitle: "Списък с гости",
  show: "Покажи:",
  all: "Всички",
  apartmentDelux: "Апартамент Диманов 1 Delux",
  apartmentDowntown: "Апартамент Диманов 2 Downtown",
  colName: "Име",
  colEgn: "ЕГН",
  colDocument: "Документ №",
  colBirthDate: "Роден на",
  colSex: "Пол",
  colCitizenship: "Гражданство",
  colApartment: "Апартамент",
  colAdded: "Добавен на",
  colActions: "Действия",
  loading: "Зареждане...",
  noGuests: "Не са открити гости",
  male: "Мъж",
  female: "Жена",
  deleteAria: (name: string) => `Изтрий ${name}`,
  deleteTitle: "Изтриване на гост",
  deleteConfirm: "Сигурни ли сте, че искате да изтриете",
  deleteWarning: "Това действие не може да бъде отменено.",
  deleteButton: "Изтрий",
  deleting: "Изтриване...",
  cancel: "Отказ",
  deleteFailed: "Неуспешно изтриване. Опитайте отново.",
};

const en: typeof bg = {
  // Sidebar
  navLabel: "Administration",
  guests: "Guests",
  expenses: "Expenses",
  earnings: "Earnings",
  bookings: "Bookings",
  dashboard: "Dashboard",

  // Access code
  accessTitle: "Enter access code",
  accessMessage:
    "This page is protected. Enter the 4-digit code to access the admin area.",
  accessSubmit: "Confirm",
  accessCancel: "Back to home",
  wrongCodeRedirect: "Wrong code. Redirecting to the home page...",
  wrongCode: (left: number) => `Wrong code. Attempts left: ${left}`,
  genericError: "Something went wrong. Please try again.",

  // Guests page
  guestsTitle: "Guest list",
  show: "Show:",
  all: "All",
  apartmentDelux: "Apartment Dimanov 1 Delux",
  apartmentDowntown: "Apartment Dimanov 2 Downtown",
  colName: "Name",
  colEgn: "Personal ID (EGN)",
  colDocument: "Document No.",
  colBirthDate: "Date of birth",
  colSex: "Sex",
  colCitizenship: "Citizenship",
  colApartment: "Apartment",
  colAdded: "Added on",
  colActions: "Actions",
  loading: "Loading...",
  noGuests: "No guests found",
  male: "Male",
  female: "Female",
  deleteAria: (name: string) => `Delete ${name}`,
  deleteTitle: "Delete guest",
  deleteConfirm: "Are you sure you want to delete",
  deleteWarning: "This action cannot be undone.",
  deleteButton: "Delete",
  deleting: "Deleting...",
  cancel: "Cancel",
  deleteFailed: "Failed to delete. Please try again.",
};

const translations = { bg, en };

export type AdminPage = "expenses" | "earnings" | "bookings" | "dashboard";

export function useAdminT() {
  const { lang } = useLang();
  return translations[lang];
}
