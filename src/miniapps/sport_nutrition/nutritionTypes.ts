export interface Macronutrients {
  proteins: number;
  fats: number;
  carbs: number;
}

export interface CompletedMeal {
  date: string;
  mealType: 'завтрак' | 'обед' | 'ужин' | 'перекусы';
  mealTime: string;
  satietyLevel: 'недоедание' | 'сытость' | 'переедание';
  mealDescription: string;
  stateRating: number;
  image?: string | null;
  selectedImage?: string;
  macronutrients?: Macronutrients;
}
