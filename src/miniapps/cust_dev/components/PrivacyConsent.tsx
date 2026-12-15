import { useId } from "react";

type Props = {
  agreement?: "Согласен" | "Согласен(а)";
  checked: boolean;
  onChange: (value: boolean) => void;
};

export function PrivacyConsent({
  agreement = "Согласен",
  checked,
  onChange,
}: Props) {
  const id = useId();
  return (
    <div className="survey-consent">
      <input
        id={id}
        type="checkbox"
        required
        checked={checked}
        onChange={(event) => onChange(event.target.checked)}
      />
      <label htmlFor={id}>
        {agreement} с{" "}
        <a
          href="https://upmini.app/documents/2026-11-04/pdf/01-privacy.pdf"
          target="_blank"
          rel="noopener noreferrer"
        >
          политикой конфиденциальности
        </a>{" "}
        и даю{" "}
        <a
          href="https://upmini.app/documents/2026-10-22/pdf/02-lead-consent.pdf"
          target="_blank"
          rel="noopener noreferrer"
        >
          согласие на обработку персональных данных
        </a>
        <span className="ml-1 text-red-500">*</span>
      </label>
    </div>
  );
}
