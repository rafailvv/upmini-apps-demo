import type { SurveyFormData } from './validation';

export function restoreFromStorage(): Partial<SurveyFormData> {
  try {
    const raw = localStorage.getItem("custdev_survey_values");
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

export function clearStorage() {
  localStorage.removeItem("custdev_survey_values");
}

export function downloadJSON(filename: string, data: unknown) {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = filename;
  link.click();
  URL.revokeObjectURL(link.href);
}

// Фиксированный form_id для анкеты CustDev
export const CUSTDEV_FORM_ID = "f7e8d9c0-b1a2-3456-7890-123456789abc";

// Получение данных пользователя из Telegram
export function getTelegramUserData() {
  const tg = window.Telegram?.WebApp;
  if (tg && tg.initDataUnsafe?.user) {
    return {
      user_id: tg.initDataUnsafe.user.id,
      username: tg.initDataUnsafe.user.username || `user_${tg.initDataUnsafe.user.id}`
    };
  }
  
  return { user_id: null, username: null };
}

// Отправка данных на API
export async function submitToAPI(formData: SurveyFormData, consent: boolean) {
  const userData = getTelegramUserData();
  
  const payload = {
    ...formData,
    consent,
    user_id: userData.user_id,
    username: userData.username,
    submitted_at: new Date().toISOString()
  };
  


  try {
    const response = await fetch(`/api/forms/${CUSTDEV_FORM_ID}/responses`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload)
    });

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    const result = await response.json();

    return result;
  } catch (error) {
    console.error('Ошибка при отправке данных:', error);
    throw error;
  }
}
