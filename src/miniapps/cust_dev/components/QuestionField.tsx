import { Controller } from 'react-hook-form';
import type { Control, FieldErrors } from 'react-hook-form';
import { QuestionType } from '../types/survey';
import type { Question } from '../types/survey';
import type { SurveyFormData } from '../utils/validation';
import { applyMultiSelection } from '../utils/multiSelection';
import { NpsPicker } from './NpsPicker';
import { RatingPicker } from './RatingPicker';

interface QuestionFieldProps {
  q: Question;
  control: Control<SurveyFormData>;
  errors: FieldErrors<SurveyFormData>;
  otherAnswer: string;
  onOtherAnswerChange: (answer: string) => void;
}

export const OTHER_OPTION = 'Другое';

export function QuestionField({ q, control, errors, otherAnswer, onOtherAnswerChange }: QuestionFieldProps) {
  const error = errors?.[q.id]?.message as string | undefined;
  const options = q.options ?? [];
  const otherInput = (
    <div className="-mt-2 mb-2 mx-2">
      <input
        aria-label="Укажите свой вариант"
        placeholder="Укажите свой вариант"
        className="w-full p-2 border rounded-lg"
        value={otherAnswer}
        onChange={(event) => onOtherAnswerChange(event.target.value)}
      />
    </div>
  );

  return (
    <div className="custdev-question-card p-3 border rounded-2xl">
      <label className="text-sm font-medium">
        {q.title}
        {q.required && <span className="ml-1 text-red-500">*</span>}
      </label>
      {q.description && <p className="text-xs opacity-70 mt-1">{q.description}</p>}
      <div className="mt-3">
        <Controller
          name={q.id}
          control={control}
          render={({ field }) => {
            const textValue = typeof field.value === 'string' ? field.value : '';
            const numericValue = typeof field.value === 'number' ? field.value : undefined;
            switch (q.type) {
              case QuestionType.SINGLE:
                return (
                  <div className="flex flex-col gap-2">
                    {options.map((opt) => (
                      <div key={opt} className="custdev-option rounded-xl border">
                        <div className="p-2">
                          <label className="flex items-center gap-2">
                            <input
                              type="radio"
                              name={q.id}
                              value={opt}
                              checked={field.value === opt}
                              onChange={() => {
                                if (opt !== OTHER_OPTION) onOtherAnswerChange('');
                                field.onChange(opt);
                              }}
                            />
                            {opt}
                          </label>
                        </div>
                        {opt === OTHER_OPTION && field.value === opt && otherInput}
                      </div>
                    ))}
                  </div>
                );
              case QuestionType.SELECT:
                return (
                  <select 
                    value={textValue}
                    onChange={(e) => field.onChange(e.target.value)}
                    className="w-full p-2 border rounded-lg"
                  >
                    <option value="">Выберите вариант</option>
                    {options.map((opt) => (
                      <option key={opt} value={opt}>
                        {opt}
                      </option>
                    ))}
                  </select>
                );
              case QuestionType.MULTI:
                return (
                  <div className="flex flex-col gap-2">
                    {options.map((opt) => (
                      <div key={opt} className="custdev-option rounded-xl border">
                        <div className="p-2">
                          <label className="flex items-center gap-2">
                            <input
                              type="checkbox"
                              checked={Array.isArray(field.value) ? field.value.includes(opt) : false}
                              onChange={(e) => {
                                const next = applyMultiSelection({
                                  current: Array.isArray(field.value) ? field.value : [],
                                  option: opt,
                                  checked: e.target.checked,
                                  maxSelect: q.maxSelect,
                                  exclusiveOptions: q.exclusiveOptions,
                                });
                                if (!next.includes(OTHER_OPTION)) onOtherAnswerChange('');
                                field.onChange(next);
                              }}
                            />
                            {opt}
                          </label>
                        </div>
                        {opt === OTHER_OPTION && Array.isArray(field.value) && field.value.includes(opt) && otherInput}
                      </div>
                    ))}
                  </div>
                );
              case QuestionType.TEXT:
                return (
                  <textarea
                    {...field}
                    value={textValue}
                    placeholder={q.placeholder}
                    rows={1}
                    className="w-full p-2 border rounded-lg"
                  />
                );
              case QuestionType.LONGTEXT:
                return (
                  <div className="space-y-2">
                    <textarea
                      {...field}
                      value={textValue}
                      placeholder={q.placeholder}
                      rows={6}
                      className="w-full p-2 border rounded-lg"
                    />
                    <div className="flex justify-between items-center">
                      <div>
                        {error && <p className="text-xs text-red-500">{error}</p>}
                      </div>
                      {q.maxLength && (
                        <div className="text-xs opacity-70">
                          {textValue.length}/{q.maxLength}
                        </div>
                      )}
                    </div>
                  </div>
                );
              case QuestionType.NPS:
                return <NpsPicker value={numericValue} onChange={field.onChange} />;
              case QuestionType.RATING:
                return <RatingPicker value={numericValue} onChange={field.onChange} />;
              case QuestionType.BOOLEAN:
                return (
                  <div className="flex items-center gap-3">
                    <input
                      type="checkbox"
                      checked={!!field.value}
                      onChange={(e) => field.onChange(e.target.checked)}
                    />
                    <span className="text-sm">{field.value ? "Да" : "Нет"}</span>
                  </div>
                );
              default:
                return <div>Неизвестный тип вопроса</div>;
            }
          }}
        />
      </div>
      {error && q.type !== QuestionType.LONGTEXT && <p className="text-xs text-red-500 mt-2">{error}</p>}
    </div>
  );
}
