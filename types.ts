export enum Category {
  FOOD = '美食',
  TRANSPORT = '交通',
  SHOPPING = '購物',
  ACCOMMODATION = '住宿',
  ENTERTAINMENT = '娛樂',
  OTHER = '其他',
}

export interface Expense {
  id: string;
  description: string;
  amountJPY: number;
  category: Category;
  date: string; // ISO string
}

export interface SummaryData {
  category: string;
  amount: number;
}