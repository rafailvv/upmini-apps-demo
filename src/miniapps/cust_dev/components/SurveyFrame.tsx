import { Pill } from "./Pill";
import { SURVEY_CONFIG } from "../utils/surveyConfig";
import type { ReactNode } from "react";
import "../styles.css";

export function SurveyFrame({
  theme,
  title,
  subtitle,
  currentStep,
  totalSteps,
  children,
}: {
  theme: string;
  title: string;
  subtitle: string;
  currentStep: number;
  totalSteps: number;
  children: ReactNode;
}) {
  const progress = Math.round(((currentStep + 1) / totalSteps) * 100);
  return (
    <div
      className={`custdev-survey min-h-screen p-4 sm:p-6 md:p-8 ${theme === "dark" ? "custdev-dark bg-gray-900 text-white" : "bg-gray-50 text-gray-900"} telegram-miniapp`}
    >
      {/* Header */}
      <header className="max-w-3xl mx-auto flex items-center gap-3 mb-6">
        <img
          src={SURVEY_CONFIG.brand.logoUrl}
          alt={SURVEY_CONFIG.brand.name}
          className="w-16 h-16 shrink-0 rounded-2xl shadow"
        />
        <div>
          <h1 className="text-xl sm:text-2xl font-bold leading-tight mb-1">
            {title}
          </h1>
          {currentStep < totalSteps && (
            <p className="text-sm opacity-80">{subtitle}</p>
          )}
        </div>
      </header>

      <div
        className={`max-w-3xl mx-auto rounded-2xl shadow-lg border ${theme === "dark" ? "bg-gray-800 border-gray-700" : "bg-white border-gray-200"}`}
      >
        <div className="p-4">
          {currentStep < totalSteps && (
            <>
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-lg font-semibold">
                  Шаг {Math.min(currentStep + 1, totalSteps)} из {totalSteps}
                </h2>
                <div className="flex items-center gap-2">
                  <Pill>~5 минут</Pill>
                </div>
              </div>
              <div className="w-full bg-gray-200 rounded-full h-2 mb-6">
                <div
                  className="custdev-progress-bar bg-black h-2 rounded-full"
                  style={{ width: `${Math.min(progress, 100)}%` }}
                ></div>
              </div>
            </>
          )}
          {children}
        </div>
      </div>

      {/* Footer */}
      <footer className="max-w-3xl mx-auto text-xs opacity-70 mt-8 mb-4">
        <p>
          По всем вопросам можно обращаться{" "}
          <a
            href="https://t.me/avotaangi"
            target="_blank"
            rel="noopener noreferrer"
            className="text-blue-600 hover:text-blue-800 underline"
          >
            сюда
          </a>{" "}
          или на почту info@upmini.app
        </p>
      </footer>
    </div>
  );
}
