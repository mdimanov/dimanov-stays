import { TrashIcon } from "@heroicons/react/24/outline";

type DeleteButtonProps = {
  label: string;
  onClick: () => void;
};

// Red hover circle: stays visible on hovered rows (brand tint) and on green "accounted" rows
export default function DeleteButton({ label, onClick }: DeleteButtonProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      title={label}
      className="cursor-pointer rounded-full p-1 text-muted transition hover:bg-red-100 hover:text-red-600 focus-visible:bg-red-100 focus-visible:text-red-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500/40 dark:hover:bg-red-500/20 dark:hover:text-red-400 dark:focus-visible:bg-red-500/20 dark:focus-visible:text-red-400"
    >
      <TrashIcon className="h-5 w-5" aria-hidden />
    </button>
  );
}
