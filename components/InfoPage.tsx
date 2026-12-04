import { ReactNode } from "react";
import BrandHeader from "./BrandHeader";

type InfoPageProps = {
  title: string;
  children: ReactNode;
};

export default function InfoPage({ title, children }: InfoPageProps) {
  return (
    <>
      <BrandHeader />
      <main className="min-h-[calc(100vh-4rem)] bg-background p-4 sm:py-10 flex justify-center">
        <div className="w-full max-w-lg h-fit rounded-2xl border border-line bg-surface px-6 py-8 shadow-card">
          <h1 className="text-3xl font-extrabold tracking-tight text-center mb-6">
            {title}
          </h1>
          {children}
        </div>
      </main>
    </>
  );
}
