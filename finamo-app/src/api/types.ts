export type EbiBucket = 'Expense' | 'Budget' | 'Invest';

export type RouteId =
  | 'landing'
  | 'login'
  | 'register'
  | 'dashboard'
  | 'expenses'
  | 'expense_add'
  | 'expense_edit'
  | 'budgets'
  | 'wealth'
  | 'profile'
  | 'terms'
  | 'privacy';

export type ActiveWorkspacePage = 'dashboard' | 'expenses' | 'budgets' | 'wealth' | 'profile';

export interface RouteLocation {
  id: RouteId;
  path: string;
  params: Record<string, string>;
  query: Record<string, string>;
}

export interface UserProfile {
  id: number;
  name: string;
  email: string;
  currency: string;
  monthly_income: number;
  ebi_focus: EbiBucket | string;
  oauth_provider: string | null;
  has_password: boolean;
}

export interface AppMeta {
  categories: string[];
  ebi_buckets: string[];
  payment_methods: string[];
  asset_categories: string[];
  liability_categories: string[];
  currencies: string[];
  current_month: string;
  oauth_enabled: {
    google: boolean;
    github: boolean;
  };
}

export interface ExpenseItem {
  id: number;
  title: string;
  amount: number;
  category: string;
  ebi_bucket: string;
  payment_method: string;
  expense_date: string;
  is_recurring: boolean;
  notes: string | null;
}

export interface ExpensePayload {
  title: string;
  amount: number;
  category: string;
  ebi_bucket: string;
  payment_method: string;
  expense_date: string;
  is_recurring: boolean;
  notes?: string | null;
}

export interface ExpenseStats {
  month: string;
  count: number;
  total_outflow: number;
  non_invest_spend: number;
  expense_bucket_total: number;
  budget_bucket_total: number;
  invest_bucket_total: number;
  recurring_total: number;
}

export interface BudgetStatusItem {
  id: number;
  category: string;
  month: string;
  limit_amount: number;
  spent_amount: number;
  remaining_amount: number;
  utilization_pct: number;
  bar_width_pct: number;
  alert_threshold_pct: number;
  status: 'on_track' | 'warning' | 'exceeded';
}

export interface BudgetsResponse {
  month: string;
  total_budgeted: number;
  total_spent_in_budgets: number;
  overall_utilization_pct: number;
  alerts_count: number;
  exceeded_count: number;
  items: BudgetStatusItem[];
}

export interface WealthItem {
  id: number;
  name: string;
  item_type: 'asset' | 'liability';
  category: string;
  amount: number;
  due_day: number | null;
  notes: string | null;
}

export interface WealthOverview {
  total_assets: number;
  total_liabilities: number;
  net_worth: number;
  asset_share_pct: number;
  beam_tilt_deg: number;
  verdict: string;
  verdict_tone: 'emerald' | 'danger' | 'gold';
  assets: WealthItem[];
  liabilities: WealthItem[];
}

export interface DashboardSummary {
  month: string;
  currency: string;
  monthly_income: number;
  monthly_surplus: number;
  health_score: number;
  trajectory_mode: string;
  is_pro_mode: boolean;
  ebi_split: {
    expense_pct: number;
    budget_pct: number;
    invest_pct: number;
  };
  recent_expenses: ExpenseItem[];
  expenses: {
    count: number;
    total_outflow: number;
    non_invest_spend: number;
    expense_bucket_total: number;
    budget_bucket_total: number;
    invest_bucket_total: number;
    recurring_total: number;
    by_category: Record<string, number>;
  };
  budgets: {
    total_budgeted: number;
    total_spent_in_budgets: number;
    overall_utilization_pct: number;
    alerts_count: number;
    exceeded_count: number;
    items: BudgetStatusItem[];
  };
  wealth: {
    total_assets: number;
    total_liabilities: number;
    net_worth: number;
    asset_share_pct: number;
    beam_tilt_deg: number;
    verdict: string;
    verdict_tone: 'emerald' | 'danger' | 'gold';
  };
}
